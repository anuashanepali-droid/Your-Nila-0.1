const fs = require("fs-extra");
const path = require("path");

function wrapText(ctx, text, maxWidth) {
	const words = String(text).split(/\s+/).filter(Boolean);
	const lines = [];
	let line = "";
	for (const word of words) {
		const test = line ? line + " " + word : word;
		if (ctx.measureText(test).width > maxWidth && line) {
			lines.push(line);
			line = word;
		} else line = test;
	}
	if (line) lines.push(line);
	return lines;
}

module.exports = {
	config: {
		name: "quotecard",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Turn a message into a beautiful quote card" },
		category: "media",
		guide: { en: "   {pn} <টেক্সট>\n   অথবা কোনো মেসেজে রিপ্লাই দিয়ে: {pn}" }
	},

	onStart: async function ({ args, message, event, api, usersData }) {
		const reply = event.messageReply;
		let text = args.join(" ").trim();
		let authorID = event.senderID;
		if (!text && reply && reply.body) {
			text = String(reply.body).trim();
			authorID = reply.senderID || authorID;
		}
		if (!text)
			return message.reply("╭─『 💬 কোট কার্ড 』\n│ ⚠️ টেক্সট দাও, অথবা কোনো মেসেজে\n│ রিপ্লাই দিয়ে .quotecard লেখো\n╰───────────────");
		if (text.length > 500) text = text.slice(0, 500) + "…";
		let authorName = "Unknown";
		try {
			if (usersData && usersData.getName) authorName = await usersData.getName(authorID);
		} catch (e) {}
		if (!authorName || authorName === authorID) {
			try {
				const info = await api.getUserInfo(authorID);
				const u = info && (info[authorID] || info);
				if (u && u.name) authorName = u.name;
			} catch (e) {}
		}
		const cacheDir = path.join(__dirname, "cache");
		const filePath = path.join(cacheDir, "quotecard_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8) + ".png");
		try {
			const { createCanvas, registerFont } = require("canvas");
			let fontFamily = "sans-serif";
			try {
				if (!global.__nilaQuoteFont) {
					const bold = path.join(__dirname, "assets", "font", "NotoSans-Bold.ttf");
					const regular = path.join(__dirname, "assets", "font", "NotoSans-Regular.ttf");
					if (await fs.pathExists(bold)) registerFont(bold, { family: "NotoQuote", weight: "bold" });
					if (await fs.pathExists(regular)) registerFont(regular, { family: "NotoQuote" });
					global.__nilaQuoteFont = true;
				}
				fontFamily = "NotoQuote, sans-serif";
			} catch (e) {}
			const width = 1080;
			const measure = createCanvas(width, 100).getContext("2d");
			measure.font = "bold 52px " + fontFamily;
			const lines = wrapText(measure, text, width - 220).slice(0, 10);
			const lineHeight = 74;
			const height = Math.max(560, 340 + lines.length * lineHeight);
			const canvas = createCanvas(width, height);
			const ctx = canvas.getContext("2d");
			const grad = ctx.createLinearGradient(0, 0, width, height);
			grad.addColorStop(0, "#2b1055");
			grad.addColorStop(0.55, "#5b2a86");
			grad.addColorStop(1, "#0f3460");
			ctx.fillStyle = grad;
			ctx.fillRect(0, 0, width, height);
			ctx.fillStyle = "rgba(255,255,255,0.08)";
			for (let i = 0; i < 40; i++) {
				ctx.beginPath();
				ctx.arc(Math.random() * width, Math.random() * height, Math.random() * 3 + 1, 0, Math.PI * 2);
				ctx.fill();
			}
			ctx.strokeStyle = "rgba(255,255,255,0.35)";
			ctx.lineWidth = 3;
			ctx.strokeRect(36, 36, width - 72, height - 72);
			ctx.fillStyle = "rgba(255,215,130,0.9)";
			ctx.font = "bold 150px " + fontFamily;
			ctx.textAlign = "left";
			ctx.fillText("“", 80, 190);
			ctx.fillStyle = "#ffffff";
			ctx.font = "bold 52px " + fontFamily;
			ctx.textAlign = "center";
			let y = 240;
			for (const line of lines) {
				ctx.fillText(line, width / 2, y);
				y += lineHeight;
			}
			ctx.fillStyle = "#ffd782";
			ctx.fillRect(width / 2 - 60, y + 6, 120, 4);
			ctx.font = "bold 42px " + fontFamily;
			ctx.fillText("— " + authorName, width / 2, y + 78);
			ctx.fillStyle = "rgba(255,255,255,0.75)";
			ctx.font = "30px " + fontFamily;
			const date = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });
			ctx.fillText(date + "  •  Your Nila", width / 2, y + 128);
			await fs.ensureDir(cacheDir);
			await fs.writeFile(filePath, canvas.toBuffer("image/png"));
			await message.reply({
				body: "╭─『 💬 কোট কার্ড 』\n│ ✨ " + authorName + "-এর উক্তি কার্ড তৈরি!\n╰───────────────",
				attachment: fs.createReadStream(filePath)
			});
		} catch (e) {
			return message.reply("❌ কোট কার্ড বানানো যায়নি: " + e.message);
		} finally {
			setTimeout(() => fs.remove(filePath).catch(() => {}), 10000);
		}
	}
};
