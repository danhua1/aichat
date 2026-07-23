# LangChain pnpm Workspace Monorepo

这是一个基于 `pnpm workspace` 的 TypeScript Monorepo，用来演示 LangChain + OpenAI-compatible API 的多种运行形态：React 前端、Node API、CLI demo，以及前后端共享契约与服务端 AI 核心封装。

## 项目结构

```text
langchain/
├─ apps/
│  ├─ web/                 # React + Vite + Ant Design 前端
│  ├─ api/                 # Node HTTP API
│  └─ demo/                # CLI 示例
├─ packages/
│  ├─ shared/              # 共享类型、DTO、路由常量
│  └─ ai-core/             # 服务端 AI / LangChain / OpenAI-compatible 封装
├─ docs/
│  └─ pnpm-workspace-migration.md
├─ pnpm-workspace.yaml
├─ tsconfig.base.json
├─ tsconfig.json
└─ README.md
```

## 包职责

### `apps/web`

负责浏览器端 UI：

- React 页面
- 多轮消息展示
- 调用 `/api/chat`
- 不直接接触密钥和 LangChain SDK

### `apps/api`

负责本地 API：

- `GET /health`
- `POST /api/chat`
- 请求解析与基础校验
- 调用 `@langchain-demo/ai-core`

### `apps/demo`

负责命令行示例：

- Prompt chain
- System + human message 模式
- Two-step runnable sequence

### `packages/shared`

负责前后端共享契约：

- `ChatMessage`
- `ChatRequest`
- `ChatResponse`
- `ErrorResponse`
- `API_ROUTES`

### `packages/ai-core`

负责服务端 AI 核心能力：

- `getModelName()`
- `createModel()`
- `toLangChainMessages()`
- `chat()`

## 运行要求

根目录 `.env`：

```env
DEEPSEEK_API_KEY=your_api_key
DEEPSEEK_MODEL=deepseek-v4-pro
DEEPSEEK_BASE_URL=https://api.unsnow.org/v1
```

- `DEEPSEEK_API_KEY`：必填，从配置文件读取
- `DEEPSEEK_MODEL`：可选，默认 `deepseek-v4-pro`
- `DEEPSEEK_BASE_URL`：可选，默认 `https://api.unsnow.org/v1`（客户端会再拼 `/chat/completions`）

## 安装依赖

```bash
pnpm install
```

## 常用命令

### 启动前端

```bash
pnpm dev
```

默认地址：`http://localhost:5173`

### 启动 API

```bash
pnpm api
```

默认以 `PORT=3000` 运行，便于配合前端 Vite 代理。

### 同时启动前端和 API

```bash
pnpm dev:all
```

### 运行 CLI demo

```bash
pnpm demo
```

### 构建前端

```bash
pnpm build
```

### 本地预览前端构建产物

```bash
pnpm preview
```

### 类型检查

```bash
pnpm typecheck
```

## 调用链

1. 浏览器页面在 `apps/web` 收集用户输入
2. 前端把历史消息发送到 `/api/chat`
3. `apps/api` 解析请求并补充 system 提示词
4. `apps/api` 调用 `packages/ai-core`
5. `packages/ai-core` 使用 LangChain + OpenAI-compatible 接口获取回复
6. API 返回 `{ reply }`
7. 前端将回复追加到消息列表

## Legacy 页面

旧版静态页面已保留为 legacy demo：

- `http://localhost:5173/legacy/index.html`

## 相关文档

- [迁移说明](./docs/pnpm-workspace-migration.md)
- [页面逻辑说明](./LOGIC_STEPS.md)
