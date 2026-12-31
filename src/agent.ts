//runAgent(input) loop + maxIteration guard

import type {
  InputsUnion1,
  OutputFunctionCallItem,
} from "@openrouter/sdk/models";
import { MODEL, openRouter, instructions, maxIteration } from "./config.ts";
import { convertOutputItemToInput } from "./messages.ts";
import { tools } from "./tools/index.ts";
import { bashTool } from "./tools/bash.ts";

async function runAgent(inputUnion: InputsUnion1[]) {
  let iterationCount = 0;
  let finalText: string | undefined;
  while (iterationCount < maxIteration) {
    iterationCount++;
    const response_1 = await openRouter.responses.send({
      responsesRequest: {
        model: MODEL,
        instructions,
        tools,
        input: inputUnion,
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
        finalMessage?.content.find((part) => part.type === "output_text")
          ?.text ?? "";

      console.log("Model used:", response_1.model);
      break;
    }
    inputUnion.push(...response_1.output.map(convertOutputItemToInput));

    for (const toolCall of toolCalls) {
      if (toolCall.name !== "bashTool") {
        throw new Error(`Unknown tool: ${toolCall.name}`);
      }

      const command = JSON.parse(toolCall.arguments).command;
      const toolResponse = await bashTool(command);
      inputUnion.push({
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
}
export default runAgent;
