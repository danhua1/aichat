# LangChain TypeScript DeepSeek Demo

## What it shows

- PromptTemplate + model chaining
- System + human multi-message prompts
- A two-step runnable sequence
- A React + Vite + Ant Design chat UI with multi-turn conversation

## Run the CLI demo

```bash
npm install
npm run demo
```

## Run the React chat UI

Start the API server:

```bash
npm run api
```

In another terminal, start Vite:

```bash
npm run dev
```

Then open `http://localhost:5173` in your browser.

## Required env

```env
DEEPSEEK_API_KEY=your_api_key
DEEPSEEK_MODEL=deepseek-v4-pro
```

`DEEPSEEK_MODEL` is optional and defaults to `deepseek-v4-pro`.

## Notes

- This project uses LangChain's documented OpenAI-compatible DeepSeek pattern via `@langchain/openai`
- DeepSeek base URL is `https://api.deepseek.com`
- The React page keeps conversation history in client state and sends it to the local `/api/chat` endpoint on each turn

## Additional docs

- [Logic steps](./LOGIC_STEPS.md)
