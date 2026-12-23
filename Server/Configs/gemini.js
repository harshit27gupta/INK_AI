import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Google retires models regularly: https://ai.google.dev/gemini-api/docs/deprecations
// Set GEMINI_MODEL to move to another one without changing code.
const MODEL = process.env.GEMINI_MODEL || "gemini-3.6-flash";

async function main(prompt) {
  const response = await ai.models.generateContent({ model: MODEL, contents: prompt });
  if (!response.text?.trim()) throw new Error(`${MODEL} returned an empty answer`);
  return response.text;
}

export default main;
