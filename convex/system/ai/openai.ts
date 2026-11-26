import { createOpenAI } from "@ai-sdk/openai";

export const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";

const openai = createOpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export function getOpenAIModelName(): string {
  const configured = process.env.OPENAI_MODEL?.trim();
  return configured || DEFAULT_OPENAI_MODEL;
}

export const openaiChatModel = openai.chat(getOpenAIModelName());
