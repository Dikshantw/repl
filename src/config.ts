//Model, instruction,maxiteration,OpenRouter client

import { OpenRouter } from "@openrouter/sdk";

const MODEL = "openrouter/free";

const openRouter = new OpenRouter({
  apiKey: process.env.API_KEY,
});

const instructions =
  "You are a helpful AI agent specialised in computer science and programming.";
const maxIteration = 10;

export { MODEL, openRouter, instructions, maxIteration };
