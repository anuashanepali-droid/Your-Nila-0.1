const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const box = (title, body) =>
	`╭─ ${title} ─╮\n${String(body).split("\n").map(line => "│ " + line).join("\n")}\n╰──────────────╯`;

const LANGS = ["bn", "en", "hi", "ur", "ar", "es", "fr", "de", "it", "pt", "ru", "ja", "ko", "zh-CN", "tr", "id", "ms", "th", "vi"];

function chunkText(text, max) {
	const chunks = [];
	let rest = text.trim();
	while (rest.length > max) {
		let cut = rest.lastIndexOf(" ", max);
		if (cut < max * 0.5) cut = max;
		chunks.push(rest.slice(0, cut).trim());
		rest = rest.slice(cut).trim();
	}
	if (rest) chunks.push(rest);
	return chunks.filter(Boolean);
}

module.exports = {
	config: {
		name: "voicegen",
		version: "1.0",
		author: "JABED",
		countDown: 10,
		role: 0,
		description: { en: "Convert text to a voice message (TTS)" },
		category: "ai",
		guide: { en: "   {pn} [lang] <text>: text to voice. Example: {pn} bn আমি তোমাকে ভালোবাসি | {pn} en Hello friend" }
	},

	onStart: async function ({ args, message }) {
		let lang = null;
		let words = [...args];
		if (words.length > 1 && LANGS.includes(words[0])) {
			lang = words[0];
			words = words.slice(1);
		}
		const text = words.join(" ").trim();
		if (!text)
			return message.reply(box("🔊 VoiceGen", "যে লেখাটা ভয়েস বানাতে চাও সেটা দাও।\nউদাহরণ: .voicegen bn আমি তোমাকে ভালোবাসি\n.voicegen en Hello my friend"));
		if (text.length > 1000)
			return message.reply(box("🔊 VoiceGen", "লেখাটা অনেক বড়। সর্বোচ্চ ১০০০ অক্ষর দাও।"));
		if (!lang) lang = /[\u0980-\u09FF]/.test(text) ? "bn" : "en";

		const cacheDir = path.join(__dirname, "cache");
		await fs.ensureDir(cacheDir);
		const filePath = path.join(cacheDir, `voicegen_${Date.now()}_${Math.floor(Math.random() * 100000)}.mp3`);

		try {
			const buffers = [];
			for (const chunk of chunkText(text, 180)) {
				const res = await axios.get("https://translate.google.com/translate_tts", {
					params: { ie: "UTF-8", client: "tw-ob", tl: lang, q: chunk },
					responseType: "arraybuffer",
					timeout: 20000,
					headers: { "User-Agent": "Mozilla/5.0" }
				});
				buffers.push(Buffer.from(res.data));
			}
			await fs.writeFile(filePath, Buffer.concat(buffers));
			return message.reply(
				{ body: box("🔊 VoiceGen", `ভাষা: ${lang}\n“${text.slice(0, 200)}”`), attachment: fs.createReadStream(filePath) },
				() => fs.remove(filePath).catch(() => {})
			);
		} catch (e) {
			await fs.remove(filePath).catch(() => {});
			return message.reply(box("❌ VoiceGen ব্যর্থ", "ভয়েস বানানো গেলো না। ফ্রি TTS সার্ভিসটা এখন ব্যস্ত হতে পারে।\nএকটু পরে আবার চেষ্টা করো, বা ভাষা বদলে দেখো (bn/en)।"));
		}
	}
};
