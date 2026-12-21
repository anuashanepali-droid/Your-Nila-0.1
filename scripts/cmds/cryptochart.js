const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { createCanvas } = require("canvas");

const MAP = {
	btc: "bitcoin", bitcoin: "bitcoin",
	eth: "ethereum", ethereum: "ethereum",
	bnb: "binancecoin", sol: "solana", solana: "solana",
	xrp: "ripple", ripple: "ripple",
	doge: "dogecoin", dogecoin: "dogecoin",
	ada: "cardano", cardano: "cardano",
	ltc: "litecoin", litecoin: "litecoin",
	dot: "polkadot", polkadot: "polkadot",
	matic: "matic-network", polygon: "matic-network",
	shib: "shiba-inu", avax: "avalanche-2", avalanche: "avalanche-2",
	link: "chainlink", chainlink: "chainlink",
	usdt: "tether", tether: "tether", usdc: "usd-coin",
	ton: "the-open-network", trx: "tron", tron: "tron",
	pepe: "pepe", sui: "sui", apt: "aptos", aptos: "aptos"
};

function fmt(n) {
	if (Math.abs(n) >= 1) return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 8 });
}

module.exports = {
	config: {
		name: "cryptochart",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Cryptocurrency price chart image" },
		category: "live",
		guide: { en: "   {pn} <coin> <1|7|30>\n   Example: {pn} btc 7" }
	},
	onStart: async function ({ args, message }) {
		const query = (args[0] || "btc").toLowerCase().trim();
		let days = parseInt(args[1], 10);
		if (![1, 7, 30].includes(days)) days = 7;
		let filePath = null;
		try {
			let id = MAP[query];
			let name = query.toUpperCase();
			if (!id) {
				const search = await axios.get("https://api.coingecko.com/api/v3/search", {
					params: { query }, timeout: 15000
				});
				const coin = search.data && search.data.coins && search.data.coins[0];
				if (!coin) return message.reply("❌ এই কয়েনটা খুঁজে পেলাম না। যেমন: .cryptochart btc 7");
				id = coin.id;
				name = coin.name;
			}
			const res = await axios.get(`https://api.coingecko.com/api/v3/coins/${encodeURIComponent(id)}/market_chart`, {
				params: { vs_currency: "usd", days }, timeout: 15000
			});
			const prices = (res.data && res.data.prices) || [];
			if (prices.length < 2) return message.reply("❌ চার্টের ডেটা এখন পাওয়া যাচ্ছে না। একটু পরে আবার চেষ্টা করো।");
			const values = prices.map(p => p[1]);
			const min = Math.min(...values);
			const max = Math.max(...values);
			const current = values[values.length - 1];
			const first = values[0];
			const change = first ? ((current - first) / first) * 100 : 0;
			const up = change >= 0;

			const W = 1000, H = 600;
			const canvas = createCanvas(W, H);
			const ctx = canvas.getContext("2d");
			const bg = ctx.createLinearGradient(0, 0, W, H);
			bg.addColorStop(0, "#120826");
			bg.addColorStop(0.55, "#24104d");
			bg.addColorStop(1, "#071a33");
			ctx.fillStyle = bg;
			ctx.fillRect(0, 0, W, H);

			ctx.fillStyle = "#ffffff";
			ctx.font = "bold 42px Sans";
			ctx.fillText(`${name} Price Chart`, 50, 65);
			ctx.font = "26px Sans";
			ctx.fillStyle = "#c9b8ff";
			ctx.fillText(`Last ${days} day${days > 1 ? "s" : ""}  •  USD`, 50, 105);
			ctx.font = "bold 40px Sans";
			ctx.fillStyle = up ? "#2ee59d" : "#ff5c7a";
			ctx.textAlign = "right";
			ctx.fillText(`$${fmt(current)}`, W - 50, 65);
			ctx.font = "26px Sans";
			ctx.fillText(`${up ? "+" : ""}${change.toFixed(2)}%`, W - 50, 105);
			ctx.textAlign = "left";

			const left = 70, right = W - 50, top = 150, bottom = H - 90;
			const range = (max - min) || max * 0.01 || 1;
			const pad = range * 0.08;
			const lo = min - pad, hi = max + pad;
			const x = i => left + (i / (values.length - 1)) * (right - left);
			const y = v => bottom - ((v - lo) / (hi - lo)) * (bottom - top);

			ctx.strokeStyle = "rgba(255,255,255,0.14)";
			ctx.lineWidth = 1;
			ctx.font = "20px Sans";
			for (let i = 0; i <= 4; i++) {
				const v = lo + ((hi - lo) * i) / 4;
				const yy = y(v);
				ctx.beginPath();
				ctx.moveTo(left, yy);
				ctx.lineTo(right, yy);
				ctx.stroke();
				ctx.fillStyle = "rgba(255,255,255,0.65)";
				ctx.fillText(`$${fmt(v)}`, left, yy - 6);
			}

			const fill = ctx.createLinearGradient(0, top, 0, bottom);
			fill.addColorStop(0, up ? "rgba(46,229,157,0.45)" : "rgba(255,92,122,0.45)");
			fill.addColorStop(1, "rgba(46,229,157,0)");
			ctx.beginPath();
			values.forEach((v, i) => i === 0 ? ctx.moveTo(x(i), y(v)) : ctx.lineTo(x(i), y(v)));
			ctx.lineTo(right, bottom);
			ctx.lineTo(left, bottom);
			ctx.closePath();
			ctx.fillStyle = fill;
			ctx.fill();

			ctx.beginPath();
			values.forEach((v, i) => i === 0 ? ctx.moveTo(x(i), y(v)) : ctx.lineTo(x(i), y(v)));
			ctx.strokeStyle = up ? "#2ee59d" : "#ff5c7a";
			ctx.lineWidth = 4;
			ctx.lineJoin = "round";
			ctx.stroke();

			ctx.beginPath();
			ctx.arc(x(values.length - 1), y(current), 8, 0, Math.PI * 2);
			ctx.fillStyle = "#ffffff";
			ctx.fill();

			ctx.font = "bold 24px Sans";
			ctx.fillStyle = "#ffffff";
			ctx.fillText(`▲ Max: $${fmt(max)}`, 50, H - 35);
			ctx.textAlign = "center";
			ctx.fillText(`● Current: $${fmt(current)}`, W / 2, H - 35);
			ctx.textAlign = "right";
			ctx.fillText(`▼ Min: $${fmt(min)}`, W - 50, H - 35);
			ctx.textAlign = "left";

			const cacheDir = path.join(__dirname, "cache");
			await fs.ensureDir(cacheDir);
			filePath = path.join(cacheDir, `cryptochart_${Date.now()}.png`);
			await fs.writeFile(filePath, canvas.toBuffer("image/png"));
			const body =
				"╭━━━〔 📊 ক্রিপ্টো চার্ট 〕━━━╮\n" +
				`┃ 💎 কয়েন: ${name}\n` +
				`┃ 🗓️ সময়: শেষ ${days} দিন\n` +
				`┃ 💵 এখন: $${fmt(current)} (${up ? "+" : ""}${change.toFixed(2)}%)\n` +
				`┃ ▲ সর্বোচ্চ: $${fmt(max)}\n` +
				`┃ ▼ সর্বনিম্ন: $${fmt(min)}\n` +
				"╰━━━━━━━━━━━━━━━━━━╯";
			await message.reply({ body, attachment: fs.createReadStream(filePath) });
			setTimeout(() => fs.remove(filePath).catch(() => {}), 15000);
		} catch (e) {
			if (filePath) fs.remove(filePath).catch(() => {});
			return message.reply("❌ চার্ট বানাতে পারলাম না। একটু পরে আবার চেষ্টা করো।");
		}
	}
};
