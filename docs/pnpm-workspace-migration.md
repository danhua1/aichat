# 从单包项目迁移到 pnpm workspace monorepo

## 迁移目标

本次修改的目标是把原来所有代码都堆在根目录 `src/` 下的单包项目，重构为 `pnpm workspace` monorepo，同时尽量不改已有业务逻辑、接口路径和页面行为。

## 原始结构

迁移前，仓库主要由以下部分组成：

- `src/App.tsx`：React 聊天页面
- `src/main.tsx`：前端入口
- `src/styles.css`：页面样式
- `src/server.ts`：Node HTTP API
- `src/demo.ts`：CLI 示例
- `src/chat.ts`：LangChain + DeepSeek 封装
- `index.html`：Vite 页面入口
- `public/index.html`：旧版静态聊天页
- 根 `package.json`：同时承载前端、后端和 demo 的依赖与脚本

这个结构在项目规模较小时能工作，但随着前后端、CLI 和共享逻辑同时存在，会逐渐暴露几个问题：

- 不同运行时代码混在同一个 `src/`
- 前后端共享边界不清晰
- 根包依赖同时混合 React、Node、LangChain
- TS 配置很难继续扩展

## 新结构

迁移后结构如下：

```text
langchain/
├─ apps/
│  ├─ web/
│  │  ├─ src/
│  │  ├─ public/
│  │  ├─ package.json
│  │  ├─ tsconfig.json
│  │  └─ vite.config.ts
│  ├─ api/
│  │  ├─ src/
│  │  ├─ package.json
│  │  └─ tsconfig.json
│  └─ demo/
│     ├─ src/
│     ├─ package.json
│     └─ tsconfig.json
├─ packages/
│  ├─ shared/
│  │  ├─ src/
│  │  ├─ package.json
│  │  └─ tsconfig.json
│  └─ ai-core/
│     ├─ src/
│     ├─ package.json
│     └─ tsconfig.json
├─ docs/
│  └─ pnpm-workspace-migration.md
├─ pnpm-workspace.yaml
├─ tsconfig.base.json
├─ tsconfig.json
└─ README.md
```

## 迁移映射

### 前端

- `index.html` → `apps/web/index.html`
- `src/main.tsx` → `apps/web/src/main.tsx`
- `src/App.tsx` → `apps/web/src/App.tsx`
- `src/styles.css` → `apps/web/src/styles.css`
- `vite.config.ts` → `apps/web/vite.config.ts`

### 后端

- `src/server.ts` → `apps/api/src/server.ts`

### CLI demo

- `src/demo.ts` → `apps/demo/src/demo.ts`

### 共享逻辑

- `src/chat.ts` → `packages/ai-core/src/index.ts`

### 新增共享契约

- `packages/shared/src/index.ts`

这里抽出了前后端共用的：

- `ChatMessage`
- `ChatRequest`
- `ChatResponse`
- `ErrorResponse`
- `API_ROUTES`

## 我是如何修改原项目的

### 1. 根目录改成 workspace 编排层

根目录不再保存业务源码，只保留：

- `package.json`
- `pnpm-workspace.yaml`
- `tsconfig.base.json`
- `tsconfig.json`
- 文档

同时把常用命令保留为根脚本：

- `pnpm dev`
- `pnpm api`
- `pnpm demo`
- `pnpm build`
- `pnpm preview`
- `pnpm dev:all`
- `pnpm typecheck`

### 2. 拆出 `apps/*`

把前端、后端、CLI 分别放到独立 app：

- `apps/web`
- `apps/api`
- `apps/demo`

这样每个入口都能拥有自己明确的依赖、脚本与 tsconfig。

### 3. 拆出 `packages/*`

把共享内容拆成两层：

- `packages/shared`：纯类型、DTO、常量
- `packages/ai-core`：只给服务端和 CLI 使用的 AI 核心封装

这样前端不会误依赖 Node / LangChain / 密钥相关逻辑。

### 4. 保留既有行为

为了尽量不改逻辑，这次保留了：

- `/api/chat` 路由
- `/health` 路由
- 前端请求结构
- 后端响应结构
- `chat()` / `createModel()` 的实现方式
- 根 `.env` 作为唯一密钥来源

### 5. 把 env 加载下放到应用入口

原来 `src/chat.ts` 直接 `import "dotenv/config"`。

迁移后，不再让 `packages/ai-core` 自己加载 `.env`，而是由：

- `apps/api/src/server.ts`
- `apps/demo/src/demo.ts`

在入口层加载 `dotenv/config`。

这样共享包的职责更清晰，也避免共享包隐式依赖工作目录。

### 6. 处理 Vite 代理与 API 端口

原项目里前端代理目标是 `http://localhost:3000`，而服务端代码默认端口是 `3010`。

为了不改 `server.ts` 的默认逻辑，本次通过 `apps/api` 脚本显式设置 `PORT=3000` 来兼容前端代理。

### 7. 保留旧静态页面为 legacy demo

原来的 `public/index.html` 并没有删除，而是迁到：

- `apps/web/public/legacy/index.html`

这样既保留历史 demo，又不影响 React 主页面。

## 迁移后的收益

- 前后端边界清晰
- 共享契约正式化
- AI 核心逻辑不再混在页面目录里
- 后续新增 app / package 更自然
- pnpm workspace 依赖管理更适合 monorepo

## 迁移时特别注意的点

### 不要把服务端 AI 代码直接暴露给前端

`packages/ai-core` 包含：

- `process.env`
- LangChain/OpenAI 兼容调用
- DeepSeek 模型配置

它应该只被 `apps/api` 和 `apps/demo` 依赖。

### 共享不等于所有 TS 文件都共享

能放进 `packages/shared` 的应该是：

- 类型
- DTO
- schema
- 常量
- 纯函数

不能直接放进去的包括：

- Node 专属逻辑
- 浏览器专属逻辑
- 密钥与环境变量逻辑
- 强依赖 LangChain 模型实例的实现

## 验证建议

迁移完成后，建议依次执行：

```bash
pnpm install
pnpm typecheck
pnpm api
pnpm dev
pnpm demo
```

然后验证：

- `http://localhost:3000/health`
- `http://localhost:5173`
- `http://localhost:5173/legacy/index.html`

## 结论

这次改造的重点不是重写业务，而是把原本已经存在的多入口项目，整理成一套边界清晰、后续可扩展的 `pnpm workspace monorepo`。现有功能仍然保持原有行为，但结构已经从“单包混放”升级为“按职责分层”。
