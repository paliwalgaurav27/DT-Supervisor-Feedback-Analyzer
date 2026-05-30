# DT Supervisor Feedback Analyzer — Trinethra Module

This tool takes a supervisor feedback transcript as input, runs it through a local LLM via Ollama, and produces a structured draft analysis for a psychology intern to review, edit, and finalize. The AI suggests, the human decides — the tool does not replace intern judgment. It extracts evidence, maps to business KPIs, identifies gaps, and suggests a rubric score based on the DT CultureTech fellowship evaluation framework.

## Setup Instructions

Assuming you have Node.js and Python installed, follow these steps:

1. Clone the repository:
```bash
git clone <repository-url>
cd fd
```

2. Install frontend dependencies:
```bash
npm install
```

3. Install backend dependencies:
```bash
cd server
npm install
cd ..
```

4. Download and install Ollama from [ollama.com](https://ollama.com)

5. Pull the phi3 model:
```bash
ollama pull phi3
```

6. Start Ollama:
```bash
ollama serve
```

7. Start the backend server (in a new terminal):
```bash
cd server
npm start
```

8. Start the frontend (in another new terminal):
```bash
npm run dev
```

9. Open your browser to: `http://localhost:5173`

## Ollama Model

This project uses the phi3 model. Phi3 was chosen because it is small enough to run on most laptops with 8GB RAM, provides fast inference suitable for interactive use, and delivers good structured output quality for this specific use case of extracting structured analysis from unstructured transcripts.

## Architecture Overview

The application uses React 19 + Vite on the frontend and Express.js on the backend. The frontend provides a dark mode UI where interns paste supervisor transcripts into a textarea. When the "Analyze Transcript" button is clicked, the frontend sends the transcript to the backend via POST /api/analyze. The backend generates a calibrated analysis prompt using the helper function in `server/helpers/promptGenerator.js`, which includes the DT CultureTech rubric, fellow model guidelines, KPI definitions, and supervisor bias awareness. This prompt is sent to the local Ollama service at http://localhost:11434 via `server/services/ollama.service.js`. Ollama returns structured JSON analysis including score, evidence, KPI mapping, gaps, and follow-up questions. The backend cleans any markdown-wrapped JSON, parses it safely, and returns it to the frontend. The frontend renders the analysis in sections for the intern to review, with evidence quotes, signal badges, dimension tags, and confidence scores displayed clearly.

## Design Challenges Tackled

**Challenge 1 — Structured Output Reliability:** LLMs don't always return clean JSON. This was handled by enabling Ollama's JSON mode (setting `format: 'json'` in the request body), which constrains the model to return valid JSON. Additionally, the backend includes a markdown cleanup regex to strip any code block wrappers that might still appear, and safe JSON parsing with try-catch blocks that return user-friendly error messages if parsing fails. Diagnostic logging captures the exact malformed JSON when errors occur for debugging.

**Challenge 2 — Showing Uncertainty:** The intern must treat output as a draft, not a verdict. The UI is designed to prevent automation bias by clearly presenting the AI output as a suggestion to be reviewed. The score card includes a "Confidence" field (low/medium/high) to indicate model uncertainty. Evidence items include interpretation text that explains the AI's reasoning, not just the raw quote. The prompt explicitly instructs the model to justify why adjacent scores were rejected, forcing it to show its work. The overall design presents analysis as structured information for human consideration, not as an automated decision that replaces judgment.

## What Would Be Improved With More Time

- Side by side view so intern can see transcript and analysis together for easier cross-referencing
- Evidence linking — clicking a quote highlights the exact line in the transcript for verification
- Confidence scores on each rubric suggestion, not just the overall score
- Multi transcript batch processing to analyze multiple fellows at once
- Intern edit history so changes are tracked over time for audit trails
- Export functionality to save analysis as PDF or formatted document
- Ability for interns to edit the AI-generated analysis directly in the UI with change tracking
- Comparison view to see how different transcripts score on the same dimensions
- Integration with actual fellow data from the database instead of manual transcript pasting


## Development Approach — How AI Was Used

AI was used extensively in this project but with a structured verification loop to prevent hallucination and ensure accuracy.

**The two-stage AI workflow:**

1. Full project context was given to a chatbot AI to generate well-structured prompts
2. Every prompt was reviewed and edited manually before use
3. Refined prompt was given to agentic AI (Windsurf) to execute
4. Windsurf reported back exactly what it executed and what it created
5. That output was pasted back to chatbot AI to verify accuracy and catch inconsistencies
6. Every API endpoint was manually tested in the terminal using curl/command prompt
7. Necessary corrections were made based on actual test results

**Why this matters:** The AI suggested, I decided. Every file in this project was reviewed by me. Every API was tested by me. The agentic AI was a tool, not the author.

This two-stage verification loop — agentic AI for execution, chatbot AI for verification, manual testing for confirmation — was the primary guardrail against AI hallucination throughout development.