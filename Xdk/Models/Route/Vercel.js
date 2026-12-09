import { createOpenAI } from "@ai-sdk/openai";
import { generateText } from "ai";

const provider = createOpenAI({
	baseURL: "https://gateway.ngrok.ai",
	apiKey: process.env.NGROK_AI_ACCESS_KEY,
});

const { text } = await generateText({
	model: provider("openai/gpt-4o-mini"),
	prompt: "Hello",
});
