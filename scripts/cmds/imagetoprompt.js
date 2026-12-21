const axios = require("axios");

const box = (title, body) =>
	`╭─ ${title} ─╮\n${String(body).split("\n").map(line => "│ " + line).join("\n")}\n╰──────────────╯`;

async function visionPrompt(imageUrl, style) {
	const styleLine = style ? ` Target style: ${style}.` : "";
	const prompt = `Analyze this image in detail and write ONE ready-to-use English prompt for an AI image generator (like Midjourney / DALL-E / Flux) that would recreate a very similar image.${styleLine} Include: main subject, appearance, clothing, pose, background, lighting, colors, mood, camera angle, art style and quality tags. Output ONLY the prompt text, no explanation, no quotes.`;
	const res = await axios.post("https://text.pollinations.ai/", {
		messages: [{ role: "user", content: [{ type: "text", text: prompt }, { type: "image_url", image_url: { url: imageUrl } }] }],
		model: "openai"
	}, { timeout: 30000 });
	const text = (res.data?.choices?.[0]?.message?.content || "").trim();
	if (!text) throw new Error("empty");
	return text;
}

async function fallbackPrompt(imageUrl, style) {
	const prompt = `Write one detailed English AI image generation prompt that would recreate the image at this URL: ${imageUrl}${style ? ` Target style: ${style}.` : ""} Include subject, background, lighting, colors, mood, art style and quality tags. Output only the prompt.`;
	const res = await axios.get(`https://text.pollinations.ai/${encodeURIComponent(prompt)}`, { timeout: 30000 });
	const text = String(res.data || "").trim();
	if (!text) throw new Error("empty");
	return text;
}

module.exports = {
	config: {
		name: "imagetoprompt",
		version: "1.0",
		author: "JABED",
		countDown: 15,
		role: 0,
		description: { en: "Turn an image into an AI image-generation prompt" },
		category: "ai",
		guide: { en: "   {pn} [style] (reply to an image): get a ready prompt. Example: {pn} anime" }
	},

	onStart: async function ({ args, message, event }) {
		const attachment = event.messageReply?.attachments?.[0];
		const imageUrl = attachment?.url || (args.find(a => a.startsWith("http")) || null);
		const style = args.filter(a => !a.startsWith("http")).join(" ").trim();
		if (!imageUrl)
			return message.reply(box("🖼️ Image to Prompt", "একটা ছবির মেসেজে রিপ্লাই দিয়ে কমান্ডটা দাও,\nআমি সেই ছবির জন্য AI প্রম্পট বানিয়ে দেবো।\nস্টাইল চাইলে: .imagetoprompt anime"));
		if (attachment && attachment.type && attachment.type !== "photo")
			return message.reply(box("🖼️ Image to Prompt", "এটা ছবি না। একটা ছবিতে রিপ্লাই দিয়ে আবার চেষ্টা করো।"));

		try {
			let prompt;
			try {
				prompt = await visionPrompt(imageUrl, style);
			} catch (e) {
				prompt = await fallbackPrompt(imageUrl, style);
			}
			return message.reply(box("🖼️ তোমার প্রম্পট", prompt.slice(0, 3000)));
		} catch (e) {
			return message.reply(box("❌ ব্যর্থ হয়েছে", "ছবি থেকে প্রম্পট বানানো গেলো না।\nফ্রি AI সার্ভিসটা এখন ব্যস্ত হতে পারে, একটু পরে আবার চেষ্টা করো।"));
		}
	}
};
