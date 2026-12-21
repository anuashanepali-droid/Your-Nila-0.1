const fs = require("fs-extra");
const path = require("path");

const W = 1000;
const H = 620;

function roundRect(ctx, x, y, w, h, r) {
	ctx.beginPath();
	ctx.moveTo(x + r, y);
	ctx.arcTo(x + w, y, x + w, y + h, r);
	ctx.arcTo(x + w, y + h, x, y + h, r);
	ctx.arcTo(x, y + h, x, y, r);
	ctx.arcTo(x, y, x + w, y, r);
	ctx.closePath();
}

function base(ctx, title, subtitle) {
	const bg = ctx.createLinearGradient(0, 0, W, H);
	bg.addColorStop(0, "#1b0533");
	bg.addColorStop(0.5, "#3b0a6d");
	bg.addColorStop(1, "#120826");
	ctx.fillStyle = bg;
	ctx.fillRect(0, 0, W, H);
	for (let i = 0; i < 70; i++) {
		ctx.globalAlpha = 0.25 + Math.random() * 0.6;
		ctx.fillStyle = i % 3 ? "#ffffff" : "#e9b8ff";
		ctx.beginPath();
		ctx.arc(Math.random() * W, Math.random() * H, 1 + Math.random() * 2.4, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.globalAlpha = 1;
	for (const [x, y, r, c] of [[120, 110, 190, "rgba(34,211,238,0.20)"], [900, 90, 220, "rgba(219,39,119,0.22)"], [850, 520, 240, "rgba(124,58,237,0.25)"]]) {
		const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
		glow.addColorStop(0, c);
		glow.addColorStop(1, "rgba(0,0,0,0)");
		ctx.fillStyle = glow;
		ctx.fillRect(x - r, y - r, r * 2, r * 2);
	}
	const wave = ctx.createLinearGradient(0, H - 130, W, H);
	wave.addColorStop(0, "rgba(124,58,237,0.55)");
	wave.addColorStop(1, "rgba(219,39,119,0.55)");
	ctx.fillStyle = wave;
	ctx.beginPath();
	ctx.moveTo(0, H - 70);
	ctx.bezierCurveTo(W * 0.3, H - 150, W * 0.6, H - 10, W, H - 90);
	ctx.lineTo(W, H);
	ctx.lineTo(0, H);
	ctx.closePath();
	ctx.fill();
	ctx.strokeStyle = "rgba(233,184,255,0.65)";
	ctx.lineWidth = 3;
	roundRect(ctx, 18, 18, W - 36, H - 36, 34);
	ctx.stroke();
	ctx.textAlign = "center";
	ctx.fillStyle = "#ffffff";
	ctx.font = "bold 54px BanglaFont, Sans";
	ctx.shadowColor = "rgba(219,39,119,0.9)";
	ctx.shadowBlur = 22;
	ctx.fillText(title, W / 2, 88);
	ctx.shadowBlur = 0;
	if (subtitle) {
		ctx.font = "27px BanglaFont, Sans";
		ctx.fillStyle = "#e9d5ff";
		ctx.fillText(subtitle, W / 2, 130);
	}
	ctx.font = "bold 23px Sans";
	ctx.fillStyle = "rgba(255,255,255,0.85)";
	ctx.fillText("YOUR NILA  •  by JABED", W / 2, H - 34);
	ctx.textAlign = "left";
}

function panel(ctx, x, y, w, h) {
	ctx.fillStyle = "rgba(10,4,28,0.55)";
	roundRect(ctx, x, y, w, h, 24);
	ctx.fill();
	ctx.strokeStyle = "rgba(233,184,255,0.4)";
	ctx.lineWidth = 2;
	ctx.stroke();
}

async function sendWithBanner(message, body, name, draw, callback, options) {
	let filePath = null;
	let scheduled = false;
	let called = false;
	const wrapped = (err, info) => {
		if (!scheduled && options && options.unsend && options.api && info && info.messageID) {
			scheduled = true;
			setTimeout(() => {
				try {
					const p = options.api.unsendMessage(info.messageID);
					if (p && p.catch) p.catch(() => {});
				} catch (e) {}
			}, 40000);
		}
		if (callback && !called) { called = true; callback(err, info); }
	};
	try {
		const { createCanvas } = require("canvas");
		const canvas = createCanvas(W, H);
		const ctx = canvas.getContext("2d");
		draw(ctx, { W, H, base, panel, roundRect });
		const cacheDir = path.join(__dirname, "..", "cache");
		await fs.ensureDir(cacheDir);
		filePath = path.join(cacheDir, `${name}_${Date.now()}_${Math.floor(Math.random() * 1e6)}.png`);
		await fs.writeFile(filePath, canvas.toBuffer("image/png"));
		const result = await message.reply({ body, attachment: fs.createReadStream(filePath) }, wrapped);
		if (result && result.messageID) wrapped(null, result);
		setTimeout(() => fs.remove(filePath).catch(() => {}), 20000);
		return result;
	} catch (e) {
		if (filePath) fs.remove(filePath).catch(() => {});
		const result = await message.reply(body, wrapped);
		if (result && result.messageID) wrapped(null, result);
		return result;
	}
}

module.exports = { sendWithBanner, base, panel, roundRect, W, H };
