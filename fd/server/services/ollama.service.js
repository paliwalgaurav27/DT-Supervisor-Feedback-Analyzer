/**
 * Service to manage interactions with the local Ollama service.
 */
class OllamaService {
  constructor() {
    this.apiUrl = process.env.OLLAMA_API_URL || 'http://127.0.0.1:11434/api/generate';
    this.modelName = process.env.OLLAMA_MODEL || 'phi3';
  }
  /**
   * Generates a completion from the local Ollama model.
   * @param {string} prompt The complete calibrated text prompt.
   * @param {boolean} formatJson Whether to request structured JSON output from Ollama.
   * @returns {Promise<string>} The raw text response from the model.
   */
  async generateCompletion(prompt, formatJson = false) {
    try {
      console.log(`[OllamaService] Sending request to local Ollama (${this.modelName})...`);
      
      const body = {
        model: this.modelName,
        prompt: prompt,
        stream: false,
        options: {
          temperature: 0.1 // Low temperature for highly consistent, deterministic extraction
        }
      };
      console.log("JSON mode:", formatJson);

      if (formatJson) {
        body.format = 'json';
      }

      const response = await fetch(this.apiUrl, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(body),

  signal: AbortSignal.timeout(900000)
});

      if (!response.ok) {
        throw new Error(`Ollama HTTP Error! Status: ${response.status}`);
      }

      const data = await response.json();
      console.log(`[OllamaService] Successful response received.`);
      return data.response;
    } catch (error) {
      console.error('[OllamaService] Full error:', error);
      throw new Error(`Failed to connect to local Ollama model (${this.modelName}). Ensure Ollama is running and has the model pulled: ${error.message}`);
    }
  }
}

export default new OllamaService();
