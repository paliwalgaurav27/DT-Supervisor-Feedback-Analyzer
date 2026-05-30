import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import ollamaService from './services/ollama.service.js';
import { generateAnalysisPrompt } from './helpers/promptGenerator.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for all incoming requests (Vite runs on port 5173 by default)
app.use(cors());

// Parse incoming JSON body payloads
app.use(express.json());

// Log HTTP requests
app.use(morgan('dev'));

// POST /api/analyze route
app.post('/api/analyze', async (req, res) => {
  const { transcript } = req.body;

  if (!transcript || typeof transcript !== 'string' || transcript.trim() === '') {
    return res.status(400).json({
      success: false,
      error: 'Invalid request: A non-empty text transcript must be provided in the request body.'
    });
  }

  try {
    console.log(`[Server] Received analyze request for transcript length: ${transcript.length}`);

    // Generate the analysis prompt using the helper function
    const prompt = generateAnalysisPrompt(transcript);
    console.log(`[Server] Generated prompt length: ${prompt.length}`);

    // Send prompt to Ollama service with timing diagnostics
    console.time('analysis');
    const rawResult = await ollamaService.generateCompletion(prompt, true);
    console.timeEnd('analysis');

    console.log('[Server] Raw Ollama response received');

    // Clean markdown-wrapped JSON if present
    let cleanResult = rawResult.trim();
    const codeBlockRegex = /```(?:json)?\s*([\s\S]*?)\s*```/i;
    const match = cleanResult.match(codeBlockRegex);
    if (match) {
      cleanResult = match[1].trim();
      console.log('[Server] Cleaned markdown-wrapped JSON');
    }

    // Parse JSON safely
    let parsedAnalysis;
    try {
      console.log('========== CLEAN RESULT ==========');
      console.log(cleanResult);
      console.log('==================================');
      parsedAnalysis = JSON.parse(cleanResult);
      console.log('[Server] Successfully parsed analysis JSON');
      console.log(`[Server] Suggested Score: ${parsedAnalysis.score?.value}`);
    } catch (parseError) {
      console.error('[Server] Failed to parse response as JSON:', parseError);
      return res.status(500).json({
        success: false,
        error: 'Failed to parse analysis response as JSON. The model may have returned invalid JSON.'
      });
    }

    // Return successful response with parsed analysis
    return res.status(200).json({
      success: true,
      data: parsedAnalysis
    });
  } catch (error) {
    console.error('[Server] Analyze route error:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Internal server error while analyzing transcript.'
    });
  }
});

// Temporary test route to verify local Ollama connectivity
app.post('/api/test-ollama', async (req, res) => {
  try {
    console.log('[Server] Testing local Ollama connectivity...');
    const prompt = 'What is 2+2? Reply with only the answer.';
    const response = await ollamaService.generateCompletion(prompt);
    
    return res.status(200).json({
      success: true,
      prompt: prompt,
      rawOllamaResponse: response
    });
  } catch (error) {
    console.error('[Server] Ollama connection test failed:', error);
    return res.status(500).json({
      success: false,
      error: `Failed to connect to local Ollama service: ${error.message}`
    });
  }
});

// Start the server
app.listen(PORT, () => {
  console.log(`==================================================`);
  console.log(`  DT Supervisor Feedback Analyzer Backend Server`);
  console.log(`  Running locally on http://localhost:${PORT}`);
  console.log(`==================================================`);
});
