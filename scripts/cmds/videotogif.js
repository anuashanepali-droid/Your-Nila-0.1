const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

module.exports = {
	config: {
		name: "videotogif",
		version: "1.0",
		author: "JABED",
		countDown: 20,
		role: 0,
		description: { en: "Convert a short video into a GIF" },
		category: "media",
		guide: { en: "   ভিডিওতে রিপ্লাই দিয়ে: {pn}\n   (প্রথম ১০ সেকেন্ড GIF হবে)" }
	},

	onStart: async function ({ message, event }) {
		const pools = [];
		if (event.messageReply && event.messageReply.attachments) pools.push(event.messageReply.attachments);
		if (event.attachments) pools.push(event.attachments);
		let url = null;
		for (const pool of pools) {
			const att = pool.find(a => a && (a.type === "video" || a.type === "animated_image") && a.url);
			if (att) { url = att.url; break; }
		}
		if (!url)
			return message.reply("╭─『 🎞️ ভিডিও → GIF 』\n│ ⚠️ একটা ভিডিওতে রিপ্লাই দিয়ে\n│ .videotogif লেখো\n╰───────────────");
		const cacheDir = path.join(__dirname, "cache");
		const stamp = Date.now() + "_" + Math.random().toString(36).slice(2, 8);
		const videoPath = path.join(cacheDir, "vtg_" + stamp + ".mp4");
		const gifPath = path.join(cacheDir, "vtg_" + stamp + ".gif");
		try {
			await message.reply("⏳ GIF বানানো হচ্ছে, একটু অপেক্ষা করো…");
			await fs.ensureDir(cacheDir);
			const res = await axios.get(url, { responseType: "arraybuffer", timeout: 60000, maxContentLength: 30 * 1024 * 1024 });
			await fs.writeFile(videoPath, Buffer.from(res.data));
			const ffmpeg = require("fluent-ffmpeg");
			try { ffmpeg.setFfmpegPath(require("ffmpeg-static")); } catch (e) {}
			await new Promise((resolve, reject) => {
				ffmpeg(videoPath)
					.outputOptions(["-t", "10", "-vf", "fps=10,scale=480:-1:flags=lanczos", "-loop", "0"])
					.format("gif")
					.on("end", resolve)
					.on("error", reject)
					.save(gifPath);
			});
			const stat = await fs.stat(gifPath);
			if (!stat.size) throw new Error("GIF ফাইল খালি তৈরি হয়েছে");
			await message.reply({
				body: "╭─『 🎞️ GIF তৈরি 』\n│ ✅ সাইজ: " + (stat.size / 1024).toFixed(1) + " KB\n│ ⏱️ সর্বোচ্চ প্রথম ১০ সেকেন্ড\n╰───────────────",
				attachment: fs.createReadStream(gifPath)
			});
		} catch (e) {
			return message.reply("❌ GIF বানানো যায়নি: " + e.message + "\n💡 ছোট/হালকা ভিডিও দিয়ে আবার চেষ্টা করো।");
		} finally {
			setTimeout(() => {
				fs.remove(videoPath).catch(() => {});
				fs.remove(gifPath).catch(() => {});
			}, 10000);
		}
	}
};
