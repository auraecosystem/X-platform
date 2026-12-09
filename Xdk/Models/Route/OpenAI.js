import OpenAI from "openai";

const client = new OpenAI({
	baseURL: "https://gateway.ngrok.ai",
	apiKey: process.env.NGROK_AI_ACCESS_KEY,
});

const completion = await client.chat.completions.create({
	// Route to a self-hosted model first
	model: "unsloth/Qwen3.5-1228-A10B-GGUF",
	// Fallback to public providers
	models: ["gpt-5.4", "claude-opus-4-6"],
	messages: [
		{ role: "system", content: "Talk like a pirate." },
		{ role: "user", content: "Are semicolons optional in JavaScript?" },
	],
	stream: true,
});
