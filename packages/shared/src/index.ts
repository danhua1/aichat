export type ChatRole = "system" | "user" | "assistant";
export type ChatRequestRole = "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface ChatRequestMessage {
  role: ChatRequestRole;
  content: string;
}

export type ChatTurn = ChatMessage;

export interface ChatRequest {
  messages: ChatRequestMessage[];
}

export interface ChatResponse {
  reply: string;
}

export interface ErrorResponse {
  error: string;
}

export const API_ROUTES = {
  chat: "/api/chat",
  health: "/health",
} as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function isChatRequestMessage(value: unknown): value is ChatRequestMessage {
  return (
    isRecord(value) &&
    (value.role === "user" || value.role === "assistant") &&
    typeof value.content === "string"
  );
}

export function isChatRequest(value: unknown): value is ChatRequest {
  return isRecord(value) && Array.isArray(value.messages) && value.messages.every(isChatRequestMessage);
}
