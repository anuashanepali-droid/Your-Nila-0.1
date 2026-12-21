const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

function imageUrls(event) {
	const pools = [];
	if (event.attachments) pools.push(event.attachments);
	if (event.messageReply && event.messageReply.attachments) pools.push(event.messageReply.attachments);
	const urls = [];
	for (const pool of pools)
		for (const att of pool)
			if (att && (att.type === "photo" || att.type === "image") && (att.url || att.largePreviewUrl || att.previewUrl))
				urls.push(att.url || att.largePreviewUrl || att.previewUrl);
	return [...new Set(urls)];
}

module.exports = {
	config: {
		name: "collage",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Combine multiple photos into one collage" },
		category: "media",
		guide: { en: "   একসাথে ২-৯টা ছবি পাঠিয়ে ক্যাপশনে: {pn}\n   অথবা ছবিগুলোতে রিপ্লাই দিয়ে: {pn}" }
	},

	onStart: async function ({ message, event }) {
		const urls = imageUrls(event).slice(0, 9);
		if (urls.length < 2)
			return message.reply("╭─『 🖼️ কোলাজ 』\n│ ⚠️ অন্তত ২টা ছবি লাগবে\n│ 📝 একসাথে কয়েকটা ছবি পাঠিয়ে\n│ ক্যাপশনে .collage লেখো, অথবা\n│ ছবির মেসেজে রিপ্লাই দাও\n╰───────────────");
		const cacheDir = path.join(__dirname, "cache");
		const filePath = path.join(cacheDir, "collage_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8) + ".png");
		try {
			const sharp = require("sharp");
			const buffers = [];
			for (const url of urls) {
				const res = await axios.get(url, { responseType: "arraybuffer", timeout: 20000 });
				buffers.push(Buffer.from(res.data));
			}
			const cols = Math.ceil(Math.sqrt(buffers.length));
			const rows = Math.ceil(buffers.length / cols);
			const cell = 480;
			const gap = 12;
			const width = cols * cell + (cols + 1) * gap;
			const height = rows * cell + (rows + 1) * gap;
			const tiles = [];
			for (let i = 0; i < buffers.length; i++) {
				const tile = await sharp(buffers[i]).rotate().resize(cell, cell, { fit: "cover" }).png().toBuffer();
				tiles.push({
					input: tile,
					left: gap + (i % cols) * (cell + gap),
					top: gap + Math.floor(i / cols) * (cell + gap)
				});
			}
			await fs.ensureDir(cacheDir);
			await sharp({ create: { width, height, channels: 3, background: { r: 24, g: 16, b: 43 } } })
				.composite(tiles).png().toFile(filePath);
			await message.reply({
				body: "╭─『 🖼️ কোলাজ তৈরি 』\n│ ✅ " + buffers.length + "টা ছবি এক ফ্রেমে!\n╰───────────────",
				attachment: fs.createReadStream(filePath)
			});
		} catch (e) {
			return message.reply("❌ কোলাজ বানানো যায়নি: " + e.message);
		} finally {
			setTimeout(() => fs.remove(filePath).catch(() => {}), 10000);
		}
	}
};
