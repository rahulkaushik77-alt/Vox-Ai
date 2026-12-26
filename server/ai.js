import { GoogleGenAI } from '@google/genai';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const BUSY = [429, 500, 503]; // worth trying the same model again

// Tries your model first, then backup models if Google is overloaded.
export async function generate(params) {
  if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is missing in server/.env');
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const models = [
    ...new Set([process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.8-flash']),
  ];
  let lastError;
  for (const model of models) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        return await ai.models.generateContent({ ...params, model });
      } catch (err) {
        lastError = err;
        console.warn(`${model} failed (${err.status || err.message})`);
        if (err.status === 404) break; // model not available: try the next one
        if (!BUSY.includes(err.status)) throw err;
        if (attempt === 1) await wait(4000);
      }
    }
  }
  throw lastError;
}
