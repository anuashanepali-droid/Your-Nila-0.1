const axios = require("axios");

function extractGold(data) {
	if (typeof data === "number") return data;
	if (Array.isArray(data)) {
		for (const item of data) {
			const v = extractGold(item);
			if (v) return v;
		}
		return null;
	}
	if (data && typeof data === "object") {
		for (const key of ["gold", "price", "XAU", "xau", "spot"]) {
			if (typeof data[key] === "number") return data[key];
			if (typeof data[key] === "string" && !isNaN(Number(data[key]))) return Number(data[key]);
		}
	}
	return null;
}

function fmt(n, digits) {
	return n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

module.exports = {
	config: {
		name: "goldprice",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Live international gold price per gram and vori in BDT" },
		category: "live",
		guide: { en: "   {pn}" }
	},
	onStart: async function ({ message }) {
		let goldUsdOz = null;
		let usdBdt = null;
		try {
			const res = await axios.get("https://api.metals.live/v1/spot/gold", { timeout: 15000 });
			goldUsdOz = extractGold(res.data);
		} catch (e) {}
		try {
			const res = await axios.get("https://open.er-api.com/v6/latest/USD", { timeout: 15000 });
			if (res.data && res.data.rates && res.data.rates.BDT) usdBdt = res.data.rates.BDT;
		} catch (e) {}
		if (!goldUsdOz) {
			return message.reply("❌ সোনার লাইভ দাম এখন আনতে পারলাম না। একটু পরে আবার চেষ্টা করো।");
		}
		const perGramUsd = goldUsdOz / 31.1035;
		const perVoriUsd = perGramUsd * 11.664;
		const lines = [
			"╭━━━〔 🥇 সোনার লাইভ দাম 〕━━━╮",
			`┃ 🌍 আন্তর্জাতিক: $${fmt(goldUsdOz, 2)} / oz`,
			`┃ ⚖️ প্রতি গ্রাম: $${fmt(perGramUsd, 2)}`,
			`┃ ⚖️ প্রতি ভরি: $${fmt(perVoriUsd, 2)}`
		];
		if (usdBdt) {
			lines.push(`┃ 💱 1 USD = ৳${fmt(usdBdt, 2)}`);
			lines.push(`┃ ৳ প্রতি গ্রাম: ৳${fmt(perGramUsd * usdBdt, 0)}`);
			lines.push(`┃ ৳ প্রতি ভরি: ৳${fmt(perVoriUsd * usdBdt, 0)}`);
		} else {
			lines.push("┃ ⚠️ টাকার রেট এখন পাওয়া যাচ্ছে না");
		}
		lines.push("┃ 📌 এটা আন্তর্জাতিক স্পট দাম,");
		lines.push("┃    বাংলাদেশের বাজারের দাম আলাদা হতে পারে");
		lines.push("╰━━━━━━━━━━━━━━━━━━╯");
		return message.reply(lines.join("\n"));
	}
};
