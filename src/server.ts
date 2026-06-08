import "dotenv/config";
import { createServer } from "node:http";
import { chat, type ChatTurn, getModelName } from "./chat";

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
      const response = json({ ok: true }, 204);
      res.writeHead(response.status, response.headers);
      res.end();
      return;
    }

    if (req.method === "GET" && req.url === "/health") {
      const response = json({ ok: true, model: getModelName() });
      res.writeHead(response.status, response.headers);
      res.end(response.body);
      return;
    }

    if (req.method === "POST" && req.url === "/api/chat") {
      const rawBody = await readBody(req);
      const body = JSON.parse(rawBody || "{}");
      const messages = Array.isArray(body.messages) ? (body.messages as ChatTurn[]) : [];

      if (messages.length === 0) {
        const response = json({ error: "messages is required" }, 400);
        res.writeHead(response.status, response.headers);
        res.end(response.body);
        return;
      }

      const reply = await chat([
        {
          role: "system",
          content: "你是一个简洁、友好的中文助手。回答要清楚直接。",
        },
        ...messages,
      ]);

      const response = json({ reply });
      res.writeHead(response.status, response.headers);
      res.end(response.body);
      return;
    }

    const response = json({ error: "Not found" }, 404);
    res.writeHead(response.status, response.headers);
    res.end(response.body);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    const response = json({ error: message }, 500);
    res.writeHead(response.status, response.headers);
    res.end(response.body);
  }
});

server.listen(port, () => {
  console.log(`Chat API running at http://localhost:${port}`);
  console.log(`Using model: ${getModelName()}`);
});
