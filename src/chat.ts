import "dotenv/config";
import { AIMessage, HumanMessage, SystemMessage } from "@langchain/core/messages";
import { ChatOpenAI } from "@langchain/openai";

export type ChatTurn = {
  role: "user" | "assistant" | "system";
  content: string;
};

export function getModelName() {
  return process.env.DEEPSEEK_MODEL?.trim() || "deepseek-v4-pro";
}

export function createModel(temperature = 0.2) {
  const apiKey = process.env.DEEPSEEK_API_KEY?.trim();

  if (!apiKey) {
    throw new Error("DEEPSEEK_API_KEY is not set");
  }

  return new ChatOpenAI({
    model: getModelName(),
    temperature,
    apiKey,
    configuration: {
      baseURL: "https://api.deepseek.com",
    },
  });
}

export function toLangChainMessages(messages: ChatTurn[]) {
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

export async function chat(messages: ChatTurn[]) {
  const model = createModel(0.4);
  const response = await model.invoke(toLangChainMessages(messages));
  return typeof response.content === "string"
    ? response.content
    : JSON.stringify(response.content);
}
