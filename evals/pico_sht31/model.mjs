import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createInterface } from 'node:readline';

const path = join(process.env.HH_MODEL_LIB, 'node_modules/node-llama-cpp/dist/index.js');
const { getLlama, LlamaChatSession, LlamaLogLevel } = await import(pathToFileURL(path).href);
const llama = await getLlama({ gpu: false, logLevel: LlamaLogLevel.error });
const model = await llama.loadModel({ modelPath: process.env.HH_GGUF });
const context = await model.createContext({ contextSize: 8192, threads: 4 });
const sequence = context.getSequence();

for await (const line of createInterface({ input: process.stdin })) {
  const { system, prompt, choices } = JSON.parse(line);
  await sequence.clearHistory();
  const session = new LlamaChatSession({ contextSequence: sequence, systemPrompt: system });
  const options = { temperature: 0, seed: 42, maxTokens: choices ? 64 : 140 };
  if (choices) {
    options.grammar = await llama.createGrammarForJsonSchema({
      type: 'object', properties: { action: { enum: choices } },
      required: ['action'], additionalProperties: false
    });
  }
  const text = await session.prompt(prompt, options);
  process.stdout.write(JSON.stringify({ text }) + '\n');
  session.dispose({ disposeSequence: false });
}
await context.dispose();
await model.dispose();
await llama.dispose();
