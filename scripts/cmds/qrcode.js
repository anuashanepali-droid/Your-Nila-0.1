const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

module.exports = {
	config: {
		name: "qrcode",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Generate a QR code from text or a link" },
		category: "media",
		guide: { en: "   {pn} <টেক্সট বা লিংক>\n   উদাহরণ: {pn} https://example.com" }
	},

	onStart: async function ({ args, message }) {
		const text = args.join(" ").trim();
		if (!text)
			return message.reply("╭─『 📷 QR কোড 』\n│ ⚠️ টেক্সট বা লিংক দাও\n│ 📝 উদাহরণ: .qrcode https://example.com\n╰───────────────");
		if (text.length > 1000)
			return message.reply("❌ টেক্সট বেশি লম্বা (সর্বোচ্চ ১০০০ অক্ষর)। ছোট করে দাও।");
		const url = "https://api.qrserver.com/v1/create-qr-code/?size=600x600&margin=20&data=" + encodeURIComponent(text);
		const cacheDir = path.join(__dirname, "cache");
		const filePath = path.join(cacheDir, "qrcode_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8) + ".png");
		try {
			await fs.ensureDir(cacheDir);
			const res = await axios.get(url, { responseType: "arraybuffer", timeout: 15000 });
			await fs.writeFile(filePath, Buffer.from(res.data));
			await message.reply({
				body: "╭─『 📷 QR কোড তৈরি 』\n│ ✅ স্ক্যান করলেই পেয়ে যাবে\n│ 📝 কনটেন্ট: " + (text.length > 80 ? text.slice(0, 80) + "…" : text) + "\n╰───────────────",
				attachment: fs.createReadStream(filePath)
			});
		} catch (e) {
			return message.reply("╭─『 📷 QR কোড 』\n│ ⚠️ ছবি বানানো যায়নি, সরাসরি লিংক থেকে নাও:\n│ 🔗 " + url + "\n╰───────────────");
		} finally {
			setTimeout(() => fs.remove(filePath).catch(() => {}), 10000);
		}
	}
};
