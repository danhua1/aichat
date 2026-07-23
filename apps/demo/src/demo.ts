import "dotenv/config";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { RunnableSequence } from "@langchain/core/runnables";
import { createModel, getBaseUrl, getModelName } from "@langchain-demo/ai-core";

function printSection(title: string) {
  console.log(`\n=== ${title} ===`);
}

async function runPromptChain() {
  printSection("Example 1: Prompt chain");

  const prompt = ChatPromptTemplate.fromTemplate(
    [
      "你是一位面向初学者的 AI 助手。",
      "请用中文介绍 {topic}。",
      "输出要求：",
      "1. 先用一句话定义它；",
      "2. 再给出 3 个关键点；",
      "3. 最后补一条适合动手实践的建议。",
    ].join("\n")
  );

  const chain = prompt.pipe(createModel()).pipe(new StringOutputParser());
  const result = await chain.invoke({ topic: "LangChain" });

  console.log(result);
}

async function runChatTemplateExample() {
  printSection("Example 2: System + human messages");

  const prompt = ChatPromptTemplate.fromMessages([
    [
      "system",
      "你是一个擅长改写技术文案的助手。保持简洁、专业、中文输出。",
    ],
    [
      "human",
      "请把这段话改写成适合放在产品首页的三句话介绍：\n\n{draft}",
    ],
  ]);

  const chain = prompt.pipe(createModel(0.4)).pipe(new StringOutputParser());
  const result = await chain.invoke({
    draft:
      "LangChain 可以把提示词、模型和数据连接起来，帮助开发者更快构建 LLM 应用。",
  });

  console.log(result);
}

async function runTwoStepSequence() {
  printSection("Example 3: Two-step runnable sequence");

  const outlinePrompt = ChatPromptTemplate.fromTemplate(
    "为主题 {topic} 生成 4 条演讲提纲，每条不超过 12 个字。"
  );

  const articlePrompt = ChatPromptTemplate.fromTemplate(
    [
      "根据下面的提纲，写一段 150 字以内的中文分享稿。",
      "语气要自然，适合在团队例会上口头表达。",
      "提纲：",
      "{outline}",
    ].join("\n")
  );

  const sequence = RunnableSequence.from([
    outlinePrompt,
    createModel(),
    new StringOutputParser(),
    async (outline: string) => ({ outline }),
    articlePrompt,
    createModel(0.5),
    new StringOutputParser(),
  ]);

  const result = await sequence.invoke({ topic: "为什么要学习 LangChain" });
  console.log(result);
}

async function main() {
  console.log(`Using model: ${getModelName()}`);
  console.log(`Base URL: ${getBaseUrl()}`);

  await runPromptChain();
  await runChatTemplateExample();
  await runTwoStepSequence();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
