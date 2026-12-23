import { GoogleGenAI, ThinkingLevel } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Google retires models regularly: https://ai.google.dev/gemini-api/docs/deprecations
// Set GEMINI_MODEL to move to another one without changing code.
const MODEL = process.env.GEMINI_MODEL || "gemini-3.6-flash";

// Writing a post and checking a comment need little reasoning, and the default
// thinking level made a post take about a minute.
const config = {
  thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
  httpOptions: { timeout: 90_000 },
};

async function main(prompt) {
  const response = await ai.models.generateContent({ model: MODEL, contents: prompt, config });
  if (!response.text?.trim()) throw new Error(`${MODEL} returned an empty answer`);
  return response.text;
}

export default main;
