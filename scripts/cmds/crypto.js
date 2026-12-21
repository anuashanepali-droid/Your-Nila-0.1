const axios = require("axios");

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
	uni: "uniswap", uniswap: "uniswap",
	atom: "cosmos", cosmos: "cosmos",
	xlm: "stellar", stellar: "stellar",
	near: "near", algo: "algorand", algorand: "algorand",
	vet: "vechain", fil: "filecoin", filecoin: "filecoin",
	usdt: "tether", tether: "tether", usdc: "usd-coin",
	ton: "the-open-network", trx: "tron", tron: "tron",
	pepe: "pepe", sui: "sui", apt: "aptos", aptos: "aptos",
	arb: "arbitrum", arbitrum: "arbitrum", op: "optimism", optimism: "optimism"
};

function fmt(n) {
	if (n === undefined || n === null || isNaN(n)) return "N/A";
	if (Math.abs(n) >= 1) return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 8 });
}

module.exports = {
	config: {
		name: "crypto",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Live cryptocurrency price in USD and BDT" },
		category: "live",
		guide: { en: "   {pn} <coin>\n   Example: {pn} btc" }
	},
	onStart: async function ({ args, message }) {
		const query = (args[0] || "btc").toLowerCase().trim();
		try {
			let id = MAP[query];
			let name = query.toUpperCase();
			let symbol = query.toUpperCase();
			if (!id) {
				const search = await axios.get("https://api.coingecko.com/api/v3/search", {
					params: { query }, timeout: 15000
				});
				const coin = search.data && search.data.coins && search.data.coins[0];
				if (!coin) return message.reply("❌ এই কয়েনটা খুঁজে পেলাম না। যেমন: .crypto btc");
				id = coin.id;
				name = coin.name;
				symbol = (coin.symbol || query).toUpperCase();
			}
			const res = await axios.get("https://api.coingecko.com/api/v3/simple/price", {
				params: { ids: id, vs_currencies: "usd,bdt", include_24hr_change: true },
				timeout: 15000
			});
			const data = res.data && res.data[id];
			if (!data) return message.reply("❌ এই কয়েনের দাম এখন পাওয়া যাচ্ছে না। একটু পরে আবার চেষ্টা করো।");
			const change = data.usd_24h_change;
			const arrow = change === undefined || change === null ? "➖" : change >= 0 ? "📈" : "📉";
			const sign = change !== undefined && change !== null && change >= 0 ? "+" : "";
			const body =
				"╭━━━〔 🪙 ক্রিপ্টো দাম 〕━━━╮\n" +
				`┃ 💎 কয়েন: ${name} (${symbol})\n` +
				`┃ 💵 USD: $${fmt(data.usd)}\n` +
				`┃ ৳ BDT: ৳${fmt(data.bdt)}\n` +
				`┃ ${arrow} ২৪ ঘণ্টা: ${change === undefined || change === null ? "N/A" : sign + change.toFixed(2) + "%"}\n` +
				"╰━━━━━━━━━━━━━━━━━━╯";
			return message.reply(body);
		} catch (e) {
			return message.reply("❌ এখন দাম আনতে পারলাম না। একটু পরে আবার চেষ্টা করো।");
		}
	}
};
