const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const box = (title, body) =>
	`╭─ ${title} ─╮\n${String(body).split("\n").map(line => "│ " + line).join("\n")}\n╰──────────────╯`;

let ffmpeg = null;
try {
	ffmpeg = require("fluent-ffmpeg");
	const staticPath = require("ffmpeg-static");
	if (staticPath) ffmpeg.setFfmpegPath(staticPath);
} catch (e) {
	ffmpeg = null;
}

function convertToFlac(inputPath, outputPath) {
	return new Promise((resolve, reject) => {
		ffmpeg(inputPath)
			.audioChannels(1)
			.audioFrequency(16000)
			.format("flac")
			.on("end", resolve)
			.on("error", reject)
			.save(outputPath);
	});
}

async function recognize(flacPath, lang) {
	const audio = await fs.readFile(flacPath);
	const res = await axios.post(
		`https://www.google.com/speech-api/v1/recognize?xjerr=1&client=chromium&lang=${lang}`,
		audio,
		{ headers: { "Content-Type": "audio/x-flac; rate=16000" }, timeout: 30000 }
	);
	const data = typeof res.data === "string" ? JSON.parse(res.data.trim().split("\n").pop()) : res.data;
	return data?.hypotheses?.[0]?.utterance?.trim() || "";
}

module.exports = {
	config: {
		name: "voicetotext",
		version: "1.0",
		author: "JABED",
		countDown: 20,
		role: 0,
		description: { en: "Convert a voice message to text" },
		category: "ai",
		guide: { en: "   {pn} [bn|en] (reply to a voice message): voice to text, default Bengali" }
	},

	onStart: async function ({ args, message, event }) {
		const attachment = event.messageReply?.attachments?.[0];
		if (!attachment?.url || (attachment.type && attachment.type !== "audio"))
			return message.reply(box("🎙️ Voice to Text", "একটা ভয়েস মেসেজে রিপ্লাই দিয়ে কমান্ডটা দাও,\nআমি সেটা লেখায় বদলে দেওয়ার চেষ্টা করবো।\nইংরেজি ভয়েস হলে: .voicetotext en"));
		if (!ffmpeg)
			return message.reply(box("🎙️ Voice to Text", "দুঃখিত, সার্ভারে অডিও প্রসেসিং (ffmpeg) পাওয়া যাচ্ছে না,\nতাই এখন ভয়েসকে লেখায় বদলানো সম্ভব হচ্ছে না।"));

		const cacheDir = path.join(__dirname, "cache");
		await fs.ensureDir(cacheDir);
		const stamp = `${Date.now()}_${Math.floor(Math.random() * 100000)}`;
		const inputPath = path.join(cacheDir, `vtt_${stamp}.audio`);
		const flacPath = path.join(cacheDir, `vtt_${stamp}.flac`);
		const cleanup = async () => {
			await fs.remove(inputPath).catch(() => {});
			await fs.remove(flacPath).catch(() => {});
		};

		try {
			const res = await axios.get(attachment.url, { responseType: "arraybuffer", timeout: 30000 });
			if (res.data.byteLength > 8 * 1024 * 1024) {
				await cleanup();
				return message.reply(box("🎙️ Voice to Text", "ভয়েসটা অনেক বড়/লম্বা। ছোট ভয়েস (১ মিনিটের কম) দিয়ে চেষ্টা করো।"));
			}
			await fs.writeFile(inputPath, Buffer.from(res.data));
			await convertToFlac(inputPath, flacPath);

			const primary = (args[0] || "").toLowerCase() === "en" ? "en-US" : "bn-BD";
			const secondary = primary === "bn-BD" ? "en-US" : "bn-BD";
			let text = await recognize(flacPath, primary).catch(() => "");
			if (!text) text = await recognize(flacPath, secondary).catch(() => "");
			await cleanup();

			if (!text)
				return message.reply(box("🎙️ Voice to Text",
					"দুঃখিত, এই ভয়েসটা লেখায় বদলাতে পারলাম না। 😔\nফ্রি ভয়েস-চেনার সার্ভিসটা সবসময় কাজ করে না,\nআর এই সার্ভারের মেমোরি কম বলে বড় AI মডেলও চালানো যায় না।\n\nপরিষ্কার শব্দে ছোট ভয়েস দিয়ে আবার চেষ্টা করো।\nউল্টোটা (লেখা থেকে ভয়েস) চাইলে .voicegen ব্যবহার করো।"));
			return message.reply(box("🎙️ ভয়েসের লেখা", text.slice(0, 3500)));
		} catch (e) {
			await cleanup();
			return message.reply(box("🎙️ Voice to Text",
				"দুঃখিত, ভয়েসটা প্রসেস করা গেলো না। 😔\nফ্রি সার্ভিসটা এখন কাজ করছে না হতে পারে।\nএকটু পরে ছোট, পরিষ্কার ভয়েস দিয়ে আবার চেষ্টা করো।"));
		}
	}
};
