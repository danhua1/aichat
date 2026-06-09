import { Alert, App as AntdApp, Button, Card, Flex, Input, Layout, Space, Spin, Typography } from "antd";
import { useRef, useState } from "react";
import { API_ROUTES, type ChatMessage, type ChatRequest, type ChatRequestMessage, type ChatResponse, type ErrorResponse } from "@langchain-demo/shared";

const introMessage: ChatMessage = {
  role: "assistant",
  content: "你好，我已经连接到 LangChain + DeepSeek。请输入你的问题，我们可以进行多轮对话。",
};

export function App() {
  const [messages, setMessages] = useState<ChatRequestMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const displayedMessages: ChatMessage[] = [introMessage, ...messages];

  async function sendMessage() {
    const content = input.trim();
    if (!content || loading) return;

    const nextMessages = [...messages, { role: "user" as const, content }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);
    setError("");

    try {
      const response = await fetch(API_ROUTES.chat, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages } satisfies ChatRequest),
      });

      const data = (await response.json()) as ChatResponse | ErrorResponse;

      if (!response.ok) {
        throw new Error("error" in data ? data.error : "请求失败");
      }

      const { reply } = data as ChatResponse;
      setMessages([...nextMessages, { role: "assistant", content: reply }]);
      requestAnimationFrame(() => {
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "请求失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AntdApp>
      <Layout className="page-layout">
        <Layout.Content className="page-content">
          <Card className="chat-card" bordered={false}>
            <Space direction="vertical" size={20} style={{ width: "100%" }}>
              <div>
                <Typography.Title level={2} style={{ marginBottom: 8 }}>
                  LangChain 问询页面
                </Typography.Title>
                <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
                  React + Vite + Ant Design 前端，多轮上下文由后端 LangChain 接口处理。
                </Typography.Paragraph>
              </div>

              {error ? <Alert type="error" showIcon message={error} /> : null}

              <div ref={listRef} className="message-list">
                <Space direction="vertical" size={12} style={{ width: "100%" }}>
                  {displayedMessages.map((message, index) => (
                    <Flex
                      key={`${message.role}-${index}`}
                      justify={message.role === "user" ? "flex-end" : "flex-start"}
                    >
                      <Card
                        className={message.role === "user" ? "message-card user" : "message-card assistant"}
                        size="small"
                      >
                        <Typography.Text strong>
                          {message.role === "user" ? "你" : "LangChain"}
                        </Typography.Text>
                        <Typography.Paragraph style={{ whiteSpace: "pre-wrap", margin: "8px 0 0" }}>
                          {message.content}
                        </Typography.Paragraph>
                      </Card>
                    </Flex>
                  ))}
                </Space>
              </div>

              <Space direction="vertical" size={12} style={{ width: "100%" }}>
                <Input.TextArea
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="请输入你的问题，按 Enter 发送，Shift + Enter 换行"
                  autoSize={{ minRows: 4, maxRows: 8 }}
                  onPressEnter={(event) => {
                    if (!event.shiftKey) {
                      event.preventDefault();
                      void sendMessage();
                    }
                  }}
                />
                <Flex justify="space-between" align="center">
                  <Typography.Text type="secondary">
                    {loading ? "正在生成回复..." : "准备就绪"}
                  </Typography.Text>
                  <Button type="primary" onClick={() => void sendMessage()} loading={loading}>
                    发送
                  </Button>
                </Flex>
              </Space>

              {loading ? (
                <Flex justify="center" style={{ paddingBottom: 8 }}>
                  <Spin />
                </Flex>
              ) : null}
            </Space>
          </Card>
        </Layout.Content>
      </Layout>
    </AntdApp>
  );
}
