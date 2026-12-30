import { OpenRouter } from "@openrouter/sdk";
import type {
  InputsUnion1,
  OpenAIResponsesRefusalContent,
  OpenResponsesResult,
  OutputFunctionCallItem,
  OutputMessageItem,
  OutputReasoningItem,
  ResponseOutputText,
  ResponsesRequestToolFunction,
} from "@openrouter/sdk/models";

const MODEL = "openrouter/free";
const openRouter = new OpenRouter({
  apiKey: process.env.API_KEY,
});
const instructions = "You are a helpful assistant.";
console.log("Hi!, How can i help you?");
const task = prompt(">");

const input: InputsUnion1[] = [
  {
    role: "user",
    content: task,
  },
];

function convertOutputItemToInput(
  item: OpenResponsesResult["output"][number],
): InputsUnion1 {
  if (isOutputMessageItem(item)) {
    const content = item.content.filter(isKnownMessageContent);
    if (content.length !== item.content.length) {
      throw new Error("Received an unsupported message content type");
    }
    return { ...item, content };
  }

  if (isFunctionCallOrReasoningItem(item)) {
    return item;
  }

  throw new Error(`Received an unexpected output item: ${item.type}`);
}

function isOutputMessageItem(
  item: OpenResponsesResult["output"][number],
): item is OutputMessageItem {
  return item.type === "message";
}

function isKnownMessageContent(
  content: OutputMessageItem["content"][number],
): content is OpenAIResponsesRefusalContent | ResponseOutputText {
  return content.type === "output_text" || content.type === "refusal";
}

function isFunctionCallOrReasoningItem(
  item: OpenResponsesResult["output"][number],
): item is OutputFunctionCallItem | OutputReasoningItem {
  return item.type === "function_call" || item.type === "reasoning";
}

interface BashToolResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}
async function bashTool(command: string): Promise<BashToolResult> {
  const proc = Bun.spawn(["sh", "-c", command], {
    cwd: "./",
    stderr: "pipe",
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    proc.stdout.text(),
    proc.stderr.text(),
    proc.exited,
  ]);
  return { stdout, stderr, exitCode };
}

const tools: ResponsesRequestToolFunction[] = [
  {
    type: "function",
    name: "bashTool",
    description: "Run provided bash commands",
    parameters: {
      type: "object",
      properties: {
        command: {
          type: "string",
          description: "Execute the required bash commands",
        },
      },
      required: ["command"],
    },
  },
];

const maxIteration = 10;
let iterationCount = 0;
let finalText: string | undefined;
while (iterationCount < maxIteration) {
  iterationCount++;
  const response_1 = await openRouter.responses.send({
    responsesRequest: {
      model: MODEL,
      instructions,
      tools,
      input,
      stream: false,
    },
  });

  const toolCalls = response_1.output.filter(
    (item): item is OutputFunctionCallItem => item.type === "function_call",
  );

  if (toolCalls.length === 0) {
    if (!("output" in response_1)) {
      throw new Error("Expected a non-streaming response");
    }
    const finalMessage = [...response_1.output]
      .reverse()
      .find((item) => item.type === "message");
    finalText =
      finalMessage?.content.find((part) => part.type === "output_text")?.text ??
      "";

    console.log("Model used:", response_1.model);
    break;
  }
  input.push(...response_1.output.map(convertOutputItemToInput));

  for (const toolCall of toolCalls) {
    if (toolCall.name !== "bashTool") {
      throw new Error(`Unknown tool: ${toolCall.name}`);
    }

    const command = JSON.parse(toolCall.arguments).command;
    const toolResponse = await bashTool(command);
    input.push({
      type: "function_call_output",
      callId: toolCall.callId,
      output: JSON.stringify(toolResponse),
    });
  }
}
if (finalText === undefined) {
  console.warn("Warning: Maximum iterations reached");
}
console.log(finalText);
