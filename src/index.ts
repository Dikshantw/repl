//CLI entry+propmt wiring

import type { InputsUnion1 } from "@openrouter/sdk/models";
import runAgent from "./agent";

console.log("Hi!, How can i help you?");
const task = prompt(">");

const input: InputsUnion1[] = [
  {
    role: "user",
    content: task,
  },
];

runAgent(input);
export { input };
