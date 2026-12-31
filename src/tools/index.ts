//tool registry + safe argument dispatch

import type { ResponsesRequestToolFunction } from "@openrouter/sdk/models";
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

export { tools };
