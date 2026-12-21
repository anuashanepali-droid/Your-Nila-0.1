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

async function translate(text, target) {
	const chunks = [];
	for (let i = 0; i < text.length; i += 900) chunks.push(text.slice(i, i + 900));
	let detected = "auto";
	const parts = [];
	for (const chunk of chunks) {
		const res = await axios.get("https://translate.googleapis.com/translate_a/single", {
			params: { client: "gtx", sl: "auto", tl: target, dt: "t", q: chunk },
			timeout: 20000
		});
		if (res.data?.[2]) detected = res.data[2];
		parts.push((res.data?.[0] || []).map(seg => seg?.[0] || "").join(""));
	}
	return { translated: parts.join("").trim(), detected };
}

module.exports = {
	config: {
		name: "ocrtranslate",
		version: "1.0",
		author: "JABED",
		countDown: 15,
		role: 0,
		description: { en: "Extract text from an image and translate it" },
		category: "ai",
		guide: { en: "   {pn} [lang] (reply to an image): OCR + translate, default Bengali (bn). Example: {pn} en" }
	},

	onStart: async function ({ args, message, event }) {
		const target = /^[a-z]{2,3}(-[A-Za-z]{2,4})?$/.test(args[0] || "") ? args[0] : "bn";
		const attachment = event.messageReply?.attachments?.[0];
		const imageUrl = attachment?.url || (args.find(a => a.startsWith("http")) || null);
		if (!imageUrl)
			return message.reply(box("🌐 OCR Translate", "একটা ছবির মেসেজে রিপ্লাই দিয়ে কমান্ডটা দাও,\nছবির লেখা বের করে অনুবাদ করে দেবো।\nভাষা বদলাতে: .ocrtranslate en"));
		if (attachment && attachment.type && attachment.type !== "photo")
			return message.reply(box("🌐 OCR Translate", "এটা ছবি না। একটা ছবিতে রিপ্লাই দিয়ে আবার চেষ্টা করো।"));

		try {
			let original;
			try {
				original = await ocrSpace(imageUrl);
			} catch (e) {
				original = await ocrVision(imageUrl);
			}
			const { translated, detected } = await translate(original, target);
			if (!translated) throw new Error("empty translation");
			return message.reply(box("🌐 OCR + অনুবাদ",
				`📝 মূল লেখা (${detected}):\n${original.slice(0, 1500)}\n\n🔤 অনুবাদ (${target}):\n${translated.slice(0, 1500)}`));
		} catch (e) {
			return message.reply(box("❌ ব্যর্থ হয়েছে", "ছবি থেকে লেখা বের করে অনুবাদ করা গেলো না।\nছবিটা ঝাপসা হতে পারে, বা ফ্রি সার্ভিসটা এখন ব্যস্ত।\nপরিষ্কার ছবি দিয়ে একটু পরে আবার চেষ্টা করো।"));
		}
	}
};
