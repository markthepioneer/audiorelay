/**
 * Quick test of AI coaching on key moments from the transcript
 */

import fs from 'fs';

async function testKeyMoments() {
  console.log('\n🎯 AI SALES COACHING - KEY MOMENTS ANALYSIS');
  console.log('==========================================\n');
  
  const conversationState = {
    callStage: "intro" as const,
    bant: { budget: false, authority: false, need: false, timeline: false },
    agendaSet: false,
    competitorsMentioned: [],
    personalCues: [],
    objections: [],
    repWordCount: 0,
    prospectWordCount: 0,
    startTime: Date.now(),
    topicsCovered: [],
  };

  // Test key moments from the transcript
  const keyMoments = [
    {
      time: 10,
      speaker: "Sales",
      text: "Good afternoon—thanks for calling the Ranches at Belt Creek. This is Jake in sales speaking. How can I help you today?",
      note: "Opening - should detect missing agenda"
    },
    {
      time: 60,
      speaker: "Buyer",
      text: "I appreciate that, but acreage is really my first concern. We'd like at least ten usable acres so the kids can roam.",
      note: "Buyer stated need - should detect personal cue (kids)"
    },
    {
      time: 80,
      speaker: "Buyer",
      text: "That does sound nice, but budget-wise we're hoping to stay below one point five million all-in. Is that realistic?",
      note: "Budget revealed - should update BANT"
    },
    {
      time: 100,
      speaker: "Sales",
      text: "Sure, the lifestyle is priceless, you know? Anyway, another cool perk: a helicopter pad for quick trips to Big Sky skiing.",
      note: "Ignored budget question - should generate critical nudge"
    },
    {
      time: 120,
      speaker: "Buyer",
      text: "Jake, could we circle back to those numbers? We need the hard costs to narrow things down.",
      note: "Buyer frustrated - objection/urgency detected"
    },
  ];

  for (const moment of keyMoments) {
    console.log(`\n⏱️  ${moment.time}s | ${moment.speaker}: "${moment.text}"`);
    console.log(`📝 Test: ${moment.note}`);
    console.log('-'.repeat(80));
    
    try {
      const response = await fetch('http://localhost:5000/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sentence: moment.text,
          conversationState,
          elapsedTime: moment.time,
        }),
      });

      const result = await response.json();
      
      if (result.nudges?.length > 0) {
        console.log(`\n💡 NUDGES GENERATED:`);
        for (const nudge of result.nudges) {
          const icon = nudge.priority === 'critical' ? '🔴' : nudge.priority === 'important' ? '🟡' : '🔵';
          console.log(`   ${icon} [${nudge.priority.toUpperCase()}] ${nudge.message}`);
        }
      } else {
        console.log('\n💡 No nudges generated for this moment');
      }
      
      // Show BANT updates
      if (result.updatedState) {
        const bantScore = Object.values(result.updatedState.bant).filter(Boolean).length;
        console.log(`\n📊 BANT: ${bantScore}/4 | Agenda: ${result.updatedState.agendaSet ? 'Set' : 'Missing'}`);
        
        // Update state for next iteration
        Object.assign(conversationState, result.updatedState);
      }
      
    } catch (error: any) {
      console.error(`❌ Error: ${error.message}`);
    }
    
    console.log();
  }
  
  console.log('\n✅ Key moments analysis complete!\n');
}

testKeyMoments().catch(console.error);
