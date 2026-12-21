const axios = require("axios");

const box = (title, body) =>
	`╭─ ${title} ─╮\n${String(body).split("\n").map(line => "│ " + line).join("\n")}\n╰──────────────╯`;

async function ocrSpace(imageUrl) {
	const res = await axios.get("https://api.ocr.space/parse/imageurl", {
		params: { apikey: "helloworld", url: imageUrl, OCREngine: 2, scale: true, isOverlayRequired: false },
		timeout: 30000
	});
	const text = res.data?.ParsedResults?.[0]?.ParsedText?.trim();
	if (!text) throw new Error("empty");
	return text;
}

async function ocrVision(imageUrl) {
	const prompt = "Extract ALL text visible in this image exactly as written, preserving line breaks and the original language. Output only the extracted text, nothing else. If there is no text, output exactly: NO_TEXT";
	const res = await axios.post("https://text.pollinations.ai/", {
		messages: [{ role: "user", content: [{ type: "text", text: prompt }, { type: "image_url", image_url: { url: imageUrl } }] }],
		model: "openai"
	}, { timeout: 30000 });
	const text = (res.data?.choices?.[0]?.message?.content || "").trim();
	if (!text || text === "NO_TEXT") throw new Error("empty");
	return text;
}

module.exports = {
	config: {
		name: "ocrtext",
		version: "1.0",
		author: "JABED",
		countDown: 15,
		role: 0,
		description: { en: "Extract text from an image (OCR)" },
		category: "ai",
		guide: { en: "   {pn} (reply to an image): extract all text from that image" }
	},

	onStart: async function ({ args, message, event }) {
		const attachment = event.messageReply?.attachments?.[0];
		const imageUrl = attachment?.url || (args[0]?.startsWith("http") ? args[0] : null);
		if (!imageUrl)
			return message.reply(box("📷 OCR Text", "একটা ছবির মেসেজে রিপ্লাই দিয়ে কমান্ডটা দাও,\nআমি ছবির ভেতরের লেখা বের করে দেবো।"));
		if (attachment && attachment.type && attachment.type !== "photo")
			return message.reply(box("📷 OCR Text", "এটা ছবি না। একটা ছবিতে রিপ্লাই দিয়ে আবার চেষ্টা করো।"));

		try {
			let text;
			try {
				text = await ocrSpace(imageUrl);
			} catch (e) {
				text = await ocrVision(imageUrl);
			}
			return message.reply(box("📷 ছবির লেখা", text.slice(0, 3500)));
		} catch (e) {
			return message.reply(box("❌ OCR ব্যর্থ", "ছবি থেকে লেখা বের করা গেলো না।\nছবিটা ঝাপসা হতে পারে, বা ফ্রি সার্ভিসটা এখন ব্যস্ত।\nপরিষ্কার ছবি দিয়ে একটু পরে আবার চেষ্টা করো।"));
		}
	}
};
