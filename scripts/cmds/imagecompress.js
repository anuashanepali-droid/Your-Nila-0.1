const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

module.exports = {
	config: {
		name: "imagecompress",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Compress a photo to a smaller size" },
		category: "media",
		guide: { en: "   ছবিতে রিপ্লাই দিয়ে: {pn} [কোয়ালিটি ১০-৯৫]\n   উদাহরণ: {pn} 50" }
	},

	onStart: async function ({ args, message, event }) {
		const pools = [];
		if (event.messageReply && event.messageReply.attachments) pools.push(event.messageReply.attachments);
		if (event.attachments) pools.push(event.attachments);
		let url = null;
		for (const pool of pools) {
			const att = pool.find(a => a && (a.type === "photo" || a.type === "image") && (a.url || a.largePreviewUrl));
			if (att) { url = att.url || att.largePreviewUrl; break; }
		}
		if (!url)
			return message.reply("╭─『 🗜️ ছবি কমপ্রেস 』\n│ ⚠️ একটা ছবিতে রিপ্লাই দিয়ে\n│ .imagecompress লেখো\n│ 📝 কোয়ালিটি চাইলে: .imagecompress 50\n╰───────────────");
		let quality = parseInt(args[0], 10);
		if (isNaN(quality)) quality = 70;
		quality = Math.min(95, Math.max(10, quality));
		const cacheDir = path.join(__dirname, "cache");
		const filePath = path.join(cacheDir, "compress_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8) + ".jpg");
		try {
			const sharp = require("sharp");
			const res = await axios.get(url, { responseType: "arraybuffer", timeout: 30000, maxContentLength: 25 * 1024 * 1024 });
			const input = Buffer.from(res.data);
			const meta = await sharp(input).metadata();
			const output = await sharp(input).rotate()
				.resize({ width: 1280, height: 1280, fit: "inside", withoutEnlargement: true })
				.jpeg({ quality, mozjpeg: true }).toBuffer();
			await fs.ensureDir(cacheDir);
			await fs.writeFile(filePath, output);
			const beforeKB = (input.length / 1024).toFixed(1);
			const afterKB = (output.length / 1024).toFixed(1);
			const saved = input.length > 0 ? Math.max(0, Math.round((1 - output.length / input.length) * 100)) : 0;
			await message.reply({
				body: "╭─『 🗜️ ছবি কমপ্রেস সম্পন্ন 』\n│ 📐 আসল সাইজ: " + (meta.width || "?") + "×" + (meta.height || "?") + "\n│ 📦 আগে: " + beforeKB + " KB\n│ 📦 পরে: " + afterKB + " KB\n│ 💾 সাশ্রয়: " + saved + "% (কোয়ালিটি " + quality + ")\n╰───────────────",
				attachment: fs.createReadStream(filePath)
			});
		} catch (e) {
			return message.reply("❌ ছবি কমপ্রেস করা যায়নি: " + e.message);
		} finally {
			setTimeout(() => fs.remove(filePath).catch(() => {}), 10000);
		}
	}
};
