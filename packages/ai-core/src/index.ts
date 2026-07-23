import { AIMessage, HumanMessage, SystemMessage } from "@langchain/core/messages";
import { ChatOpenAI } from "@langchain/openai";
import type { ChatMessage } from "@langchain-demo/shared";

const DEFAULT_BASE_URL = "https://api.unsnow.org/v1";
const DEFAULT_MODEL = "deepseek-v4-pro";

export function getModelName() {
  return process.env.DEEPSEEK_MODEL?.trim() || DEFAULT_MODEL;
}

export function getBaseUrl() {
  // OpenAI-compatible client 会在 baseURL 后拼接 /chat/completions
  // 完整端点: https://api.unsnow.org/v1/chat/completions
  return process.env.DEEPSEEK_BASE_URL?.trim() || DEFAULT_BASE_URL;
}

const modelCache = new Map<string, ChatOpenAI>();

export function createModel(temperature = 0.2) {
  const apiKey = process.env.DEEPSEEK_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("DEEPSEEK_API_KEY is not set");
  }

  const baseURL = getBaseUrl();
  const modelName = getModelName();
  const cacheKey = `${baseURL}|${modelName}|${temperature}`;
  const cached = modelCache.get(cacheKey);
  if (cached) return cached;

  const model = new ChatOpenAI({
    model: modelName,
    temperature,
    apiKey,
    configuration: {
      baseURL,
    },
  });
  modelCache.set(cacheKey, model);
  return model;
}

export function toLangChainMessages(messages: ChatMessage[]) {
  return messages
    .filter((message) => message.content?.trim())
    .map((message) => {
      if (message.role === "assistant") {
        return new AIMessage(message.content);
      }
      if (message.role === "system") {
        return new SystemMessage(message.content);
      }
      return new HumanMessage(message.content);
    });
}

export async function chat(messages: ChatMessage[]) {
  const model = createModel(0.4);
  const response = await model.invoke(toLangChainMessages(messages));
  return typeof response.content === "string"
    ? response.content
    : JSON.stringify(response.content);
}
