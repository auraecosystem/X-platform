import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({
	baseURL: "https://gateway.ngrok.ai",
	apiKey: process.env.NGROK_AI_ACCESS_KEY,
});

const message = await client.messages.create({
	model: "anthropic/claude-3-5-sonnet-latest",
	max_tokens: 10246,
	messages: [{ role: "user", content: "Hello" }],
});
