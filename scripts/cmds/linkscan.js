const axios = require("axios");

const SHORTENERS = ["bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly", "cutt.ly", "rb.gy", "shorturl.at", "rebrand.ly", "bl.ink", "tiny.cc", "s.id"];

function parseUrl(raw) {
	let input = String(raw || "").trim();
	if (!input) return null;
	if (!/^https?:\/\//i.test(input)) input = "https://" + input;
	try {
		const u = new URL(input);
		if (!u.hostname.includes(".")) return null;
		return u;
	} catch (e) { return null; }
}

module.exports = {
	config: {
		name: "linkscan",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Scan a link for redirects and suspicious signs" },
		category: "media",
		guide: { en: "   {pn} <লিংক>\n   উদাহরণ: {pn} https://bit.ly/example" }
	},

	onStart: async function ({ args, message }) {
		const start = parseUrl(args[0]);
		if (!start)
			return message.reply("╭─『 🔍 লিংক স্ক্যান 』\n│ ⚠️ সঠিক লিংক দাও\n│ 📝 উদাহরণ: .linkscan https://example.com\n╰───────────────");
		const warnings = [];
		const host = start.hostname.toLowerCase();
		if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":")) warnings.push("হোস্ট সরাসরি IP ঠিকানা — সন্দেহজনক");
		if (host.startsWith("xn--") || host.includes(".xn--")) warnings.push("Punycode ডোমেইন — দেখতে আসল সাইটের মতো ভুয়া হতে পারে");
		if (SHORTENERS.includes(host)) warnings.push("শর্ট লিংক — আসল গন্তব্য লুকানো");
		if (args[0].includes("@")) warnings.push("লিংকে @ আছে — আসল ঠিকানা আড়াল করা হতে পারে");
		if (start.protocol !== "https:") warnings.push("HTTPS নেই — সংযোগ নিরাপদ নয়");
		if ((host.match(/-/g) || []).length >= 3) warnings.push("ডোমেইনে অনেক হাইফেন — ভুয়া সাইটে এমন দেখা যায়");
		const chain = [start.href];
		let current = start.href;
		let status = null;
		let errorNote = null;
		for (let hop = 0; hop < 8; hop++) {
			try {
				const res = await axios.get(current, {
					maxRedirects: 0,
					timeout: 10000,
					responseType: "stream",
					validateStatus: () => true,
					headers: { "User-Agent": "Mozilla/5.0 (compatible; YourNila-LinkScan/1.0)" }
				});
				status = res.status;
				if (res.data && res.data.destroy) res.data.destroy();
				if (status >= 300 && status < 400 && res.headers.location) {
					current = new URL(res.headers.location, current).href;
					chain.push(current);
					continue;
				}
				break;
			} catch (e) {
				errorNote = e.code === "ECONNABORTED" ? "সময় শেষ (টাইমআউট)" : (e.message || "সংযোগ ব্যর্থ");
				break;
			}
		}
		const finalUrl = chain[chain.length - 1];
		let finalHost = "";
		try { finalHost = new URL(finalUrl).hostname.toLowerCase(); } catch (e) {}
		if (finalHost && finalHost !== host && SHORTENERS.includes(host) === false && chain.length > 2)
			warnings.push("অনেকবার রিডাইরেক্ট হয়েছে (" + (chain.length - 1) + " বার)");
		let verdict, emoji;
		if (errorNote && !status) { verdict = "যাচাই করা যায়নি — লিংকটি খুলছে না, সাবধানে থেকো"; emoji = "⚠️"; }
		else if (warnings.length >= 2) { verdict = "ঝুঁকিপূর্ণ মনে হচ্ছে — ক্লিক না করাই ভালো"; emoji = "🚨"; }
		else if (warnings.length === 1) { verdict = "কিছুটা সন্দেহজনক — যাচাই করে ক্লিক করো"; emoji = "⚠️"; }
		else { verdict = "আপাতদৃষ্টিতে নিরাপদ"; emoji = "✅"; }
		const lines = [
			"╭─『 🔍 লিংক স্ক্যান রিপোর্ট 』",
			"│ 🔗 দেওয়া লিংক: " + start.href,
			"│ 🎯 চূড়ান্ত ঠিকানা: " + finalUrl,
			"│ 📡 স্ট্যাটাস: " + (status || "পাওয়া যায়নি") + (errorNote ? " (" + errorNote + ")" : ""),
			"│ 🔒 HTTPS: " + (finalUrl.startsWith("https:") ? "হ্যাঁ" : "না"),
			"│ ↪️ রিডাইরেক্ট: " + (chain.length - 1) + " বার"
		];
		if (warnings.length) {
			lines.push("│ ⚠️ সতর্কতা:");
			for (const w of warnings) lines.push("│   • " + w);
		}
		lines.push("│ " + emoji + " রায়: " + verdict);
		lines.push("╰───────────────");
		return message.reply(lines.join("\n"));
	}
};
