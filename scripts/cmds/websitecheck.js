const axios = require("axios");

function parseUrl(raw) {
	let input = String(raw || "").trim();
	if (!input) return null;
	if (!/^https?:\/\//i.test(input)) input = "https://" + input;
	try {
		const u = new URL(input);
		if (!u.hostname.includes(".")) return null;
		return u.href;
	} catch (e) { return null; }
}

module.exports = {
	config: {
		name: "websitecheck",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Check if a website is up and how fast it responds" },
		category: "media",
		guide: { en: "   {pn} <ওয়েবসাইট>\n   উদাহরণ: {pn} example.com" }
	},

	onStart: async function ({ args, message }) {
		const url = parseUrl(args[0]);
		if (!url)
			return message.reply("╭─『 🌐 ওয়েবসাইট চেক 』\n│ ⚠️ সঠিক ওয়েবসাইট দাও\n│ 📝 উদাহরণ: .websitecheck example.com\n╰───────────────");
		const started = Date.now();
		try {
			const res = await axios.get(url, {
				timeout: 15000,
				maxRedirects: 5,
				responseType: "text",
				maxContentLength: 2 * 1024 * 1024,
				validateStatus: () => true,
				headers: { "User-Agent": "Mozilla/5.0 (compatible; YourNila-WebsiteCheck/1.0)" }
			});
			const ms = Date.now() - started;
			const html = typeof res.data === "string" ? res.data : "";
			const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
			const title = titleMatch ? titleMatch[1].replace(/\s+/g, " ").trim().slice(0, 100) : "—";
			const server = res.headers.server || "—";
			const up = res.status >= 200 && res.status < 400;
			const speed = ms < 800 ? "দ্রুত ⚡" : ms < 2500 ? "মোটামুটি 🐢" : "ধীর 🐌";
			return message.reply([
				"╭─『 🌐 ওয়েবসাইট রিপোর্ট 』",
				"│ 🔗 ঠিকানা: " + url,
				"│ " + (up ? "🟢 অবস্থা: চালু আছে (UP)" : "🟡 অবস্থা: সাড়া দিচ্ছে, কিন্তু ত্রুটি আছে"),
				"│ 📡 স্ট্যাটাস কোড: " + res.status,
				"│ ⏱️ রেসপন্স টাইম: " + ms + " ms (" + speed + ")",
				"│ 🏷️ টাইটেল: " + title,
				"│ 🖥️ সার্ভার: " + server,
				"╰───────────────"
			].join("\n"));
		} catch (e) {
			const ms = Date.now() - started;
			const reason = e.code === "ECONNABORTED" ? "সময় শেষ (টাইমআউট)" :
				e.code === "ENOTFOUND" ? "ডোমেইন খুঁজে পাওয়া যায়নি" :
				e.code === "ECONNREFUSED" ? "সংযোগ প্রত্যাখ্যান করেছে" : e.message;
			return message.reply([
				"╭─『 🌐 ওয়েবসাইট রিপোর্ট 』",
				"│ 🔗 ঠিকানা: " + url,
				"│ 🔴 অবস্থা: ডাউন মনে হচ্ছে (DOWN)",
				"│ ⏱️ চেষ্টার সময়: " + ms + " ms",
				"│ ❌ কারণ: " + reason,
				"╰───────────────"
			].join("\n"));
		}
	}
};
