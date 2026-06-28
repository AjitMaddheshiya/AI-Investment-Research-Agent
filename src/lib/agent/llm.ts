import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ChatOpenAI } from "@langchain/openai";
import { BaseChatModel } from "@langchain/core/language_models/chat_models";

export function getLLM(provider: string, apiKey: string, modelName?: string): BaseChatModel {
  if (!apiKey) {
    throw new Error(`API key is required for ${provider}`);
  }

  const cleanProvider = provider.toLowerCase();

  if (cleanProvider === "gemini" || cleanProvider === "google") {
    return new ChatGoogleGenerativeAI({
      apiKey: apiKey,
      model: modelName || "gemini-2.0-flash",
      temperature: 0.1,
    });
  } else if (cleanProvider === "openai") {
    return new ChatOpenAI({
      openAIApiKey: apiKey,
      model: modelName || "gpt-4o-mini",
      temperature: 0.1,
    });
  } else {
    throw new Error(`Unsupported LLM provider: ${provider}`);
  }
}
