import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import ollamaService from './services/ollama.service.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function run() {
  try {
    const rubricPath = path.join(__dirname, '..', 'cntx', 'rubric.json');
    const transcriptsPath = path.join(__dirname, '..', 'cntx', 'sample-transcripts.json');

    const rubric = JSON.parse(fs.readFileSync(rubricPath, 'utf8'));
    const data = JSON.parse(fs.readFileSync(transcriptsPath, 'utf8'));

    const karthikTranscript = data.transcripts.find(t => t.id === 'transcript-001');

    console.log(`Analyzing: ${karthikTranscript.fellow.name}`);

    const prompt = `
You are a senior organizational psychologist and DT performance evaluator analyzing supervisor feedback transcripts of DT Fellows (early career professionals doing 3-6 month internships at client MSMEs).

Assess the Fellow using the provided rubric and guidelines.

---
FELLOW MODEL GUIDELINES:
1. Layer 1 (Execution/Visible work): Meeting coordination, daily tasks, presence, responsiveness. Necessary but not primary.
2. Layer 2 (Systems Building/Primary mandate): Process documentation, creating trackers/SOPs/dashboards/frameworks that run independently after the Fellow leaves.
3. Survivability Test: "If the Fellow left tomorrow, would any system they built continue running?" If yes -> systems building. If no -> task execution only.

KPI DEFINITIONS:
- Lead Generation: New customers identified/contacted
- Lead Conversion: Leads that become paying customers
- Upselling: Selling more to existing customers
- Cross-selling: Selling additional products to existing customers
- NPS: Customer satisfaction, fewer complaints
- PAT: Profitability, reduced waste, costs came down
- TAT: Turnaround time, dispatch speed, deadlines met
- Quality: Defect/rejection/complaint rates reduced

RUBRIC (1-10):
- 1: Not Interested (Disengaged, no visible effort)
- 2: Lacks Discipline (Works only when told, no self-direction)
- 3: Motivated but Directionless (Enthusiastic but unfocused)
- 4: Careless and Inconsistent (Inconsistent quality, unreliable)
- 5: Consistent Performer (Meets required standards, doesn't exceed scope)
- 6: Reliable and Productive (High trust, reliable execution within assigned scope. Ceils here if there's no independent push-back or scope expansion)
- 7: Problem Identifier (Proactively spots patterns, flags issues/gaps the supervisor didn't ask about, expands scope)
- 8: Problem Solver (Identifies AND builds/implements solutions, trackers, tools)
- 9: Innovative and Experimental (Tests multiple approaches, builds MVPs, iterates)
- 10: Exceptional Performer (Flawless execution, others learn from them, organizational impact)

CRITICAL BOUNDARY (6 vs 7):
- This is the most important scoring decision.
- Score 6: Executes assigned tasks efficiently. High trust. But lacks independent pushback or identifying problems beyond assigned scope.
- Score 7: Actively identifies problems and flags them proactively, expanding scope.
- If the fellow does exactly what they're told without pushing back or identifying unassigned problems, they MUST NOT score above 6.

SUPERVISOR BIASES TO ACCOUNT FOR:
- Helpfulness Bias: Supervisor praise for task absorption ("he takes my calls, does my scheduling") should NOT inflate the score to 7 or 8. It represents Layer 1 task execution.
- Presence Bias: "He is always on the floor" does not mean he is performing better than someone building Excel trackers.
- Halo/Horn Effect: Do not let a single heroic act or mistake override general patterns.
- Recency Bias: Focus on the entire tenure, not just recent weeks.

---
INPUT TRANSCRIPT AND CONTEXT:

Candidate: ${karthikTranscript.fellow.name}
Tenure: ${karthikTranscript.fellow.tenure}
Placement Mandate: ${karthikTranscript.fellow.placement}
Target KPIs: ${karthikTranscript.fellow.targetKpis.join(', ')}

Company: ${karthikTranscript.company.name}
Industry: ${karthikTranscript.company.industry}

Supervisor: ${karthikTranscript.supervisor.name} (${karthikTranscript.supervisor.role})
Call Context: ${karthikTranscript.supervisor.callContext}

Transcript:
"""
${karthikTranscript.transcript}
"""

---
DIAGNOSTIC INSTRUCTIONS:
- Analyze the transcript for evidence of the four dimensions (execution, systems_building, kpi_impact, change_management).
- Identify up to 5 key quotes (maximum 5 evidence items). Tag signal, dimension, and provide objective interpretation.
- Map quotes/outcomes to the 8 business KPIs. Classify each mapping as 'system' or 'personal'.
- Identify gaps (dimensions not discussed or lacking evidence).
- Generate maximum 3 follow-up questions targeting these gaps.
- Suggest a Rubric Score (1-10) based strictly on rubric guidelines and critical boundary (6 vs 7). Justify the score in maximum 4 sentences, explaining why adjacent scores were rejected.
- Return only a valid JSON response matching the schema.

JSON SCHEMA:
{
  "score": {
    "value": "<number 1-10>",
    "label": "<rubric label>",
    "band": "<rubric band>",
    "justification": "<score reasoning, maximum 4 sentences>",
    "confidence": "<low|medium|high>"
  },
  "evidence": [
    {
      "quote": "Exact quote from transcript (maximum 5 evidence items)",
      "signal": "positive or negative or neutral",
      "dimension": "execution or systems_building or kpi_impact or change_management",
      "interpretation": "Analysis of the quote's weight and relevance"
    }
  ],
  "kpiMapping": [
    {
      "kpi": "Lead Generation or Lead Conversion or Upselling or Cross-selling or NPS or PAT or TAT or Quality",
      "evidence": "How this KPI is impacted (quote or summary)",
      "systemOrPersonal": "system or personal"
    }
  ],
  "gaps": [
    {
      "dimension": "execution or systems_building or kpi_impact or change_management",
      "detail": "What was missing and why it is a gap"
    }
  ],
  "followUpQuestions": [
    {
      "question": "Question text to ask supervisor (maximum 3 questions)",
      "targetGap": "execution or systems_building or kpi_impact or change_management",
      "lookingFor": "What behavior or setup we want to discover"
    }
  ]
}
`;

   console.log("Prompt length:", prompt.length);

console.time('analysis');
const result = await ollamaService.generateCompletion(prompt, false);
console.timeEnd('analysis');
    console.log('\n--- RAW OLLAMA RESPONSE ---');
    console.log(result);
    console.log('---------------------------\n');

    try {
      let cleanResult = result.trim();
      const codeBlockRegex = /```(?:json)?\s*([\s\S]*?)\s*```/i;
      const match = cleanResult.match(codeBlockRegex);
      if (match) {
        cleanResult = match[1].trim();
      }
      const parsed = JSON.parse(cleanResult);
      console.log('Parsed successfully!');
      console.log('Suggested Score:', parsed.score.value);
      console.log('Label:', parsed.score.label);
      console.log('Band:', parsed.score.band);
      console.log('Justification:', parsed.score.justification);
      console.log('Confidence:', parsed.score.confidence);
    } catch (parseError) {
      console.error('Failed to parse response as JSON:', parseError);
    }
  } catch (err) {
    console.error('Error running test script:', err);
  }
}

run();
