# LangChain Chat 页面逻辑步骤说明

## 1. 整体结构

当前项目由四部分组成：

- 前端页面：`apps/web/src/App.tsx`
- API 服务：`apps/api/src/server.ts`
- 共享契约：`packages/shared/src/index.ts`
- LangChain 模型封装：`packages/ai-core/src/index.ts`

它们之间的调用关系是：

1. 用户在 React 页面输入问题
2. 前端把当前问题和历史消息一起发送到 `/api/chat`
3. Node 服务端接收请求并做基础校验
4. 服务端调用 `chat()` 执行 LangChain 推理
5. 服务端把回复结果返回给前端
6. 前端将回复追加到消息列表，形成多轮对话

---

## 2. 前端页面逻辑

文件：`apps/web/src/App.tsx`

### 2.1 初始化消息
页面启动时会先放入一条 assistant 欢迎语，作为默认首屏展示。

### 2.2 本地维护聊天状态
前端通过 React state 维护：

- `messages`：当前会话的消息列表
- `input`：输入框内容
- `loading`：是否正在请求中
- `error`：接口报错信息

### 2.3 用户发送消息
当用户点击“发送”按钮，或按下 `Enter` 时：

1. 读取输入框内容
2. 去掉首尾空格
3. 如果内容为空，直接返回
4. 将用户输入先追加到本地 `messages`
5. 清空输入框
6. 将 `loading` 设置为 `true`

### 2.4 组装请求数据
前端请求 `/api/chat` 时，会把当前对话历史一起发送给后端。

发送的数据结构为：

```json
{
  "messages": [
    { "role": "user", "content": "..." },
    { "role": "assistant", "content": "..." },
    { "role": "user", "content": "..." }
  ]
}
```

这样后端就能拿到完整上下文，实现多轮对话。

### 2.5 接收回复并渲染
接口返回后：

1. 如果请求成功，从返回值中取出 `reply`
2. 将 assistant 回复追加到 `messages`
3. 自动滚动到底部
4. 将 `loading` 重置为 `false`

如果请求失败：

1. 捕获异常
2. 将错误信息写入 `error`
3. 在页面上通过 `Alert` 展示出来

---

## 3. 服务端逻辑

文件：`apps/api/src/server.ts`

### 3.1 服务启动
服务端通过 Node 原生 `http` 模块启动一个本地 HTTP 服务。

当前端口逻辑为：

```ts
const port = Number(process.env.PORT || 3010);
```

优先读取环境变量 `PORT`，否则默认使用 `3010`。

### 3.2 通用 JSON 响应封装
`json()` 方法负责统一输出：

- HTTP 状态码
- JSON 字符串内容
- CORS 相关响应头

### 3.3 读取请求体
`readBody()` 会把 POST 请求体内容拼接成字符串，供后续 `JSON.parse()` 使用。

### 3.4 路由处理流程
服务端主逻辑在 `createServer()` 中。

#### 3.4.1 处理 OPTIONS
如果是 `OPTIONS` 请求：

- 直接返回 204
- 用于处理浏览器跨域预检请求

#### 3.4.2 处理健康检查
如果请求是：

- `GET /health`

则返回：

```json
{
  "ok": true,
  "model": "当前模型名"
}
```

#### 3.4.3 处理聊天请求
如果请求是：

- `POST /api/chat`

处理步骤如下：

1. 读取请求体原始字符串
2. 使用 `JSON.parse()` 转换成对象
3. 从 `body.messages` 中取出消息数组
4. 检查消息数组是否为空
5. 若为空，返回 400 错误
6. 若不为空，则在最前面补上一条 system 消息
7. 调用 `chat()` 获取模型回复
8. 返回：

```json
{
  "reply": "模型返回内容"
}
```

#### 3.4.4 未命中路由
如果不是已支持的路由，则返回 404。

#### 3.4.5 异常处理
如果执行过程中报错：

1. 捕获异常
2. 提取错误信息
3. 返回 500

---

## 4. LangChain 调用逻辑

文件：`packages/ai-core/src/index.ts`

### 4.1 读取模型配置
通过环境变量读取：

- `DEEPSEEK_API_KEY`（必填）
- `DEEPSEEK_MODEL`（可选，默认 `deepseek-v4-pro`）
- `DEEPSEEK_BASE_URL`（可选，默认 `https://api.unsnow.org/v1`）

### 4.2 创建模型实例
`createModel()` 会创建一个 `ChatOpenAI` 实例，调用 OpenAI-compatible 接口（完整路径为 `{baseURL}/chat/completions`）。

关键配置包括：

- `model`
- `temperature`
- `apiKey`
- `baseURL: https://api.unsnow.org/v1`

### 4.3 转换消息格式
`toLangChainMessages()` 会把前端传来的消息结构转换成 LangChain 需要的消息对象：

- `user` → `HumanMessage`
- `assistant` → `AIMessage`
- `system` → `SystemMessage`

### 4.4 执行聊天请求
`chat(messages)` 的执行步骤：

1. 创建模型实例
2. 把消息数组转换成 LangChain 消息格式
3. 调用 `model.invoke(...)`
4. 读取返回结果
5. 如果结果是字符串，直接返回
6. 如果不是字符串，则转成 JSON 字符串返回

---

## 5. 当前多轮对话为什么能成立

多轮聊天成立的关键，不是后端自动记忆，而是：

- 前端每次都会把完整历史消息重新发给后端
- 后端再把这份历史消息全部交给 LangChain 模型

也就是说，当前“记忆”是由前端维护的，不是服务端持久化保存的。
