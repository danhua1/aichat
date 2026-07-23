import "dotenv/config";
import { createServer } from "node:http";
import { API_ROUTES, isChatRequest, type ChatResponse, type ErrorResponse, type ChatMessage } from "@langchain-demo/shared";
import { chat, getModelName } from "@langchain-demo/ai-core";

const port = Number(process.env.PORT || 3010);

function json(data: unknown, status = 200) {
  return {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    },
    body: JSON.stringify(data),
  };
}

function sendJson(res: import("node:http").ServerResponse, data: unknown, status = 200) {
  const response = json(data, status);
  res.writeHead(response.status, response.headers);
  res.end(response.body);
}

async function readBody(req: import("node:http").IncomingMessage) {
  const chunks: Buffer[] = [];

  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }

  return Buffer.concat(chunks).toString("utf8");
}

const server = createServer(async (req, res) => {
  try {
    if (req.method === "OPTIONS") {
      sendJson(res, { ok: true }, 204);
      return;
    }

    if (req.method === "GET" && req.url === API_ROUTES.health) {
      sendJson(res, { ok: true, model: getModelName() });
      return;
    }

    if (req.method === "POST" && req.url === API_ROUTES.chat) {
      const rawBody = await readBody(req);
      const body = JSON.parse(rawBody || "{}");

      if (!isChatRequest(body) || body.messages.length === 0) {
        sendJson(res, { error: "messages is required" } satisfies ErrorResponse, 400);
        return;
      }

      const messages: ChatMessage[] = body.messages;
      const reply = await chat([
        {
          role: "system",
          content: "你是一个简洁、友好的中文助手。回答要清楚直接。",
        },
        ...messages,
      ]);

      sendJson(res, { reply } satisfies ChatResponse);
      return;
    }

    sendJson(res, { error: "Not found" } satisfies ErrorResponse, 404);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    sendJson(res, { error: message } satisfies ErrorResponse, 500);
  }
});

server.listen(port, () => {
  console.log(`Chat API running at http://localhost:${port}`);
  console.log(`Using model: ${getModelName()}`);
});
