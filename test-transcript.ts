/**
 * Test script to run a sales transcript through the AI coaching system
 * This simulates a real sales call and shows what nudges would be generated
 */

import fs from 'fs';

interface ConversationState {
  callStage: "intro" | "discovery" | "demo" | "close";
  bant: {
    budget: boolean;
    authority: boolean;
    need: boolean;
    timeline: boolean;
  };
  agendaSet: boolean;
  competitorsMentioned: string[];
  personalCues: string[];
  objections: string[];
  repWordCount: number;
  prospectWordCount: number;
  startTime: number;
  topicsCovered: string[];
}

interface Nudge {
  id: string;
  priority: "critical" | "important" | "suggestion";
  category: string;
  message: string;
  timestamp: number;
  dismissed: boolean;
  autoExpireAt?: number;
}

interface AnalysisResponse {
  nudges: Nudge[];
  updatedState: ConversationState;
}

async function analyzeTranscript() {
  const transcriptPath = 'attached_assets/Pasted--Sales-Good-afternoon-thanks-for-calling-the-Ranches-at-Belt-Creek-This-is-Jake-in-sales-speaking--1760878322276_1760878322277.txt';
  const transcript = fs.readFileSync(transcriptPath, 'utf-8');
  
  // Parse transcript into lines
  const lines = transcript.split('\n').filter(line => line.trim());
  
  // Initialize conversation state
  let conversationState: ConversationState = {
    callStage: "intro",
    bant: {
      budget: false,
      authority: false,
      need: false,
      timeline: false,
    },
    agendaSet: false,
    competitorsMentioned: [],
    personalCues: [],
    objections: [],
    repWordCount: 0,
    prospectWordCount: 0,
    startTime: Date.now(),
    topicsCovered: [],
  };

  const startTime = Date.now();
  let elapsedTime = 0;
  
  console.log('\n🎯 AI SALES COACHING - TRANSCRIPT ANALYSIS');
  console.log('==========================================\n');
  
  let allNudges: Nudge[] = [];
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // Skip empty lines
    if (!line) continue;
    
    // Parse speaker and message
    const match = line.match(/^\[(Sales|Buyer)\]\s*(.+)$/);
    if (!match) continue;
    
    const [, speaker, message] = match;
    const isSalesRep = speaker === 'Sales';
    
    // Simulate elapsed time (roughly 10 seconds per exchange)
    elapsedTime += 10;
    
    console.log(`\n⏱️  ${Math.floor(elapsedTime)}s | ${speaker}: "${message}"`);
    console.log('-'.repeat(80));
    
    try {
      // Call the analysis API
      const response = await fetch('http://localhost:5000/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sentence: message,
          conversationState,
          elapsedTime,
        }),
      });

      if (!response.ok) {
        console.error(`❌ API Error: ${response.status}`);
        continue;
      }

      const result: AnalysisResponse = await response.json();
      
      // Update conversation state
      conversationState = result.updatedState;
      
      // Display any new nudges
      if (result.nudges.length > 0) {
        console.log(`\n💡 ${result.nudges.length} NUDGE(S) GENERATED:`);
        for (const nudge of result.nudges) {
          const icon = nudge.priority === 'critical' ? '🔴' : nudge.priority === 'important' ? '🟡' : '🔵';
          console.log(`   ${icon} [${nudge.priority.toUpperCase()}] ${nudge.category}: ${nudge.message}`);
          allNudges.push(nudge);
        }
      }
      
      // Show BANT progress
      const bantScore = Object.values(conversationState.bant).filter(Boolean).length;
      const talkTimeRatio = conversationState.repWordCount + conversationState.prospectWordCount > 0
        ? Math.round((conversationState.repWordCount / (conversationState.repWordCount + conversationState.prospectWordCount)) * 100)
        : 0;
      
      console.log(`\n📊 State: BANT ${bantScore}/4 | Talk: ${talkTimeRatio}% | Stage: ${conversationState.callStage}`);
      
    } catch (error: any) {
      console.error(`❌ Error processing sentence: ${error.message}`);
    }
  }
  
  // Final summary
  console.log('\n\n📈 FINAL COACHING SUMMARY');
  console.log('==========================================');
  console.log(`Total conversation time: ${Math.floor(elapsedTime)}s`);
  console.log(`Total nudges generated: ${allNudges.length}`);
  
  const criticalNudges = allNudges.filter(n => n.priority === 'critical');
  const importantNudges = allNudges.filter(n => n.priority === 'important');
  const suggestions = allNudges.filter(n => n.priority === 'suggestion');
  
  console.log(`  🔴 Critical: ${criticalNudges.length}`);
  console.log(`  🟡 Important: ${importantNudges.length}`);
  console.log(`  🔵 Suggestions: ${suggestions.length}`);
  
  const bantScore = Object.values(conversationState.bant).filter(Boolean).length;
  const talkTimeRatio = conversationState.repWordCount + conversationState.prospectWordCount > 0
    ? Math.round((conversationState.repWordCount / (conversationState.repWordCount + conversationState.prospectWordCount)) * 100)
    : 0;
    
  console.log(`\nFinal BANT Score: ${bantScore}/4`);
  console.log(`Final Talk Time Ratio: ${talkTimeRatio}% (rep)`);
  console.log(`Agenda Set: ${conversationState.agendaSet ? 'Yes' : 'No'}`);
  console.log(`Call Stage: ${conversationState.callStage}`);
  
  console.log('\n🎓 KEY COACHING INSIGHTS:');
  if (criticalNudges.length > 0) {
    console.log('\n🔴 CRITICAL ISSUES:');
    criticalNudges.slice(0, 5).forEach(n => {
      console.log(`   • ${n.message}`);
    });
  }
  
  if (importantNudges.length > 0) {
    console.log('\n🟡 IMPORTANT AREAS FOR IMPROVEMENT:');
    importantNudges.slice(0, 5).forEach(n => {
      console.log(`   • ${n.message}`);
    });
  }
  
  console.log('\n');
}

// Run the analysis
analyzeTranscript().catch(console.error);
