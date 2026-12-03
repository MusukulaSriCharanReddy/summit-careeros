import { GoogleGenAI, type Schema } from '@google/genai';
import { generateWithModelFallback } from './aiHelpers.ts';
import { GEMINI_USER_AGENT, getGeminiApiKey } from './config.ts';
import { logger } from './logger.ts';
import { SYSTEM_RULES } from './prompts.ts';

/** Creates a server-only Gemini SDK client using GEMINI_API_KEY from process.env. */
export function getAIClient(): GoogleGenAI {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': GEMINI_USER_AGENT,
      },
    },
  });
}

/** Runs a structured-JSON Gemini call with retry and sequential model fallback. */
export async function generateStructuredJson<T>(
  label: string,
  contents: string,
  responseSchema: Schema
): Promise<T> {
  const ai = getAIClient();
  const { data } = await generateWithModelFallback<T>({
    label,
    logger,
    callModel: async (model) => {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: SYSTEM_RULES,
          responseMimeType: 'application/json',
          responseSchema,
        },
      });
      return response.text ?? '';
    },
  });
  return data;
}
