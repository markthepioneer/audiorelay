import { openai, GPT_MODEL } from "./openai";
import type { ConversationState, AIAnalysisResponse, Nudge } from "@shared/schema";

/**
 * Sales coaching AI that analyzes conversation transcripts and generates real-time nudges
 * Based on BANT/MEDDIC methodologies and sales best practices
 */

const SALES_COACH_PROMPT = `You are an expert sales coach analyzing a live sales call in real-time. Your job is to identify coaching opportunities and generate actionable nudges for the sales rep.

ANALYZE FOR:

1. AGENDA SETTING (First 90 seconds)
   - Check if rep outlined today's agenda
   - Nudge: "Outline today's agenda so they know what to expect."

2. BANT QUALIFICATION
   - Budget: Has pricing/budget been discussed?
   - Authority: Are decision-makers identified?
   - Need: Is the problem/pain point clear?
   - Timeline: Has implementation timeline been discussed?
   - Nudge when missing: "Haven't asked about [element] yet."

3. TALK TIME RATIO
   - Track word count for rep vs prospect
   - Ideal ratio: 45-55%
   - Nudge if >65%: "You're at [X]% talk time—open the floor."

4. PERSONAL CONNECTION
   - Detect personal cues: hobbies, kids, location, interests
   - Nudge: "They mentioned [topic]—ask about [follow-up]."

5. EMOTIONAL LANGUAGE
   - Spot frustration, urgency, excitement
   - Nudge: "Drill into cost of current delay" or "They sound excited—ask for commitment."

6. OBJECTIONS
   - Classify: price, priority, competitor, timing
   - Nudge: "Acknowledge concern → value recap" or suggest specific rebuttal

7. COMPETITOR MENTIONS
   - Detect competitor names or "current tool"
   - Nudge: "They use [X]—highlight our [differentiator]."

8. DISCOVERY GAPS
   - Check for: current solution, pain points, impact
   - Nudge: "Ask about existing tools" or "Quantify the business impact."

9. CALL TO ACTION
   - Detect if call is ending without next steps
   - Nudge: "Schedule pilot/demo date before hanging up."

10. STORYTELLING OPPORTUNITIES
    - Long technical monologues
    - Nudge: "Share a similar client win here."

RESPONSE FORMAT (JSON):
{
  "nudges": [
    {
      "priority": "critical" | "important" | "suggestion",
      "category": "BANT" | "Talk Time" | "Objection" | "Personal" | "CTA" | "Competitor" | "Discovery" | "Story",
      "message": "Clear, actionable nudge for the rep"
    }
  ],
  "stateUpdates": {
    "bantUpdates": { "budget": true/false, "authority": true/false, ... },
    "agendaSet": true/false,
    "competitorsMentioned": ["name1", "name2"],
    "personalCues": ["skiing", "kids"],
    "objections": ["price too high"],
    "topicsCovered": ["pricing", "timeline"],
    "repWordCount": 150,
    "prospectWordCount": 80
  }
}

PRIORITY LEVELS:
- critical: Missing agenda (first 90s), talk time >70%, no CTA at end of call
- important: BANT gaps, competitor mention, objection detected
- suggestion: Personal cues, storytelling opportunities, emotional language

Return ONLY valid JSON. Be concise—nudges should be 1-2 sentences max.`;

export async function analyzeSentence(
  sentence: string,
  conversationState: ConversationState,
  elapsedTime: number
): Promise<AIAnalysisResponse> {
  try {
    const wordCount = sentence.split(/\s+/).length;
    
    // Build context for the AI
    const context = {
      elapsedTime,
      currentStage: conversationState.callStage,
      bant: conversationState.bant,
      agendaSet: conversationState.agendaSet,
      repWordCount: conversationState.repWordCount,
      prospectWordCount: conversationState.prospectWordCount,
      talkTimeRatio: conversationState.repWordCount + conversationState.prospectWordCount > 0
        ? Math.round((conversationState.repWordCount / (conversationState.repWordCount + conversationState.prospectWordCount)) * 100)
        : 0,
      topicsCovered: conversationState.topicsCovered,
      competitorsMentioned: conversationState.competitorsMentioned,
      personalCues: conversationState.personalCues,
      objections: conversationState.objections,
    };

    const userMessage = `
CONTEXT:
${JSON.stringify(context, null, 2)}

NEW SENTENCE:
"${sentence}"

Analyze this sentence and provide coaching nudges if needed. Consider:
- Is this the rep or prospect speaking? (Use context clues)
- What stage of the call are we in?
- What's missing from BANT?
- Are there any red flags or opportunities?

Return your analysis as JSON.`;

    const completion = await openai.chat.completions.create({
      model: GPT_MODEL,
      messages: [
        { role: "system", content: SALES_COACH_PROMPT },
        { role: "user", content: userMessage }
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 8192, // GPT-5 uses reasoning tokens, need higher limit
    });

    const responseText = completion.choices[0]?.message?.content;
    
    if (!responseText) {
      console.error("[Sales Coach] No content in AI response. Finish reason:", completion.choices[0]?.finish_reason);
      throw new Error("No response from AI");
    }

    const aiResponse = JSON.parse(responseText);
    
    // Process the AI response and update state
    const nudges: Nudge[] = (aiResponse.nudges || []).map((nudge: any, index: number) => ({
      id: `${Date.now()}-${index}`,
      priority: nudge.priority || "suggestion",
      category: nudge.category || "General",
      message: nudge.message,
      timestamp: Date.now(),
      dismissed: false,
      autoExpireAt: nudge.priority === "critical" ? undefined : Date.now() + 60000, // Auto-expire suggestions after 60s
    }));

    // Update conversation state
    const updates = aiResponse.stateUpdates || {};
    const updatedState: ConversationState = {
      ...conversationState,
      bant: {
        budget: updates.bantUpdates?.budget ?? conversationState.bant.budget,
        authority: updates.bantUpdates?.authority ?? conversationState.bant.authority,
        need: updates.bantUpdates?.need ?? conversationState.bant.need,
        timeline: updates.bantUpdates?.timeline ?? conversationState.bant.timeline,
      },
      agendaSet: updates.agendaSet ?? conversationState.agendaSet,
      competitorsMentioned: updates.competitorsMentioned || conversationState.competitorsMentioned,
      personalCues: updates.personalCues || conversationState.personalCues,
      objections: updates.objections || conversationState.objections,
      topicsCovered: updates.topicsCovered || conversationState.topicsCovered,
      // Use absolute values from AI, not additive - AI returns total counts
      repWordCount: updates.repWordCount ?? conversationState.repWordCount,
      prospectWordCount: updates.prospectWordCount ?? conversationState.prospectWordCount,
      callStage: determineCallStage(conversationState, elapsedTime, updates),
    };

    return {
      nudges,
      updatedState,
    };
  } catch (error) {
    console.error("[Sales Coach] Analysis error:", error);
    // Return empty nudges on error
    return {
      nudges: [],
      updatedState: conversationState,
    };
  }
}

/**
 * Determine call stage based on time and topics covered
 */
function determineCallStage(
  state: ConversationState,
  elapsedTime: number,
  updates: any
): ConversationState["callStage"] {
  // First 90 seconds = intro
  if (elapsedTime < 90) {
    return "intro";
  }

  // If showing demo or discussing features = demo stage
  const demoKeywords = ["demo", "show you", "feature", "how it works"];
  const topicsCovered = updates.topicsCovered || state.topicsCovered;
  if (topicsCovered.some((topic: string) => 
    demoKeywords.some(keyword => topic.toLowerCase().includes(keyword))
  )) {
    return "demo";
  }

  // If discussing pricing, timeline, or next steps = close stage
  const closeKeywords = ["pricing", "timeline", "next steps", "contract", "pilot"];
  if (topicsCovered.some((topic: string) => 
    closeKeywords.some(keyword => topic.toLowerCase().includes(keyword))
  )) {
    return "close";
  }

  // Default to discovery
  return "discovery";
}
