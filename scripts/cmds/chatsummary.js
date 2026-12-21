const axios = require("axios");

const box = (title, body) =>
	`╭─ ${title} ─╮\n${String(body).split("\n").map(line => "│ " + line).join("\n")}\n╰──────────────╯`;

module.exports = {
	config: {
		name: "chatsummary",
		version: "1.0",
		author: "JABED",
		countDown: 20,
		role: 0,
		description: { en: "AI summary of recent messages in this chat" },
		category: "ai",
		guide: { en: "   {pn} [amount]: summarize recent messages (default 50, max 100)" }
	},

	onStart: async function ({ args, message, event, api, usersData }) {
		if (typeof api.getThreadHistory !== "function")
			return message.reply(box("🧾 Chat Summary", "দুঃখিত, এই বটে চ্যাটের আগের মেসেজ পড়ার সুবিধা (getThreadHistory) পাওয়া যাচ্ছে না,\nতাই সারাংশ বানানো সম্ভব হচ্ছে না।"));

		let amount = parseInt(args[0], 10);
		if (!Number.isFinite(amount) || amount < 5) amount = 50;
		if (amount > 100) amount = 100;

		let history;
		try {
			history = await api.getThreadHistory(event.threadID, amount, undefined);
		} catch (e) {
			try {
				history = await api.getThreadHistory(event.threadID, amount, null);
			} catch (e2) {
				return message.reply(box("🧾 Chat Summary", "চ্যাটের আগের মেসেজ পড়া গেলো না। 😔\nএকটু পরে আবার চেষ্টা করো।"));
			}
		}

		const list = Array.isArray(history) ? history : [];
		const lines = [];
		for (const msg of list) {
			const body = String(msg.body || msg.snippet || "").trim();
			if (!body || body.startsWith(".chatsummary")) continue;
			let name = "কেউ একজন";
			try {
				name = (await usersData.getName(msg.senderID)) || name;
			} catch (e) {}
			lines.push(`${name}: ${body.slice(0, 200)}`);
		}
		if (lines.length < 3)
			return message.reply(box("🧾 Chat Summary", "সারাংশ বানানোর মতো যথেষ্ট মেসেজ পাওয়া যায়নি।\nআরো কিছু কথা হওয়ার পর আবার চেষ্টা করো।"));

		const transcript = lines.join("\n").slice(-3000);
		const prompt = `Summarize this group chat conversation. Reply in the SAME language as most of the messages (Bengali if Bengali/Banglish, English if English). Use this structure with emoji headings:\n📌 মূল বিষয়: 2-4 bullet points of the main topics.\n✅ সিদ্ধান্ত/গুরুত্বপূর্ণ: decisions or important info, or "নেই" if none.\n📝 করণীয়: action items with who should do them, or "নেই" if none.\nKeep it short and clear, under 250 words. Do not invent anything not in the chat.\n\nChat:\n${transcript}`;

		try {
			const res = await axios.get(`https://text.pollinations.ai/${encodeURIComponent(prompt)}`, { timeout: 30000 });
			const answer = String(res.data || "").trim();
			if (!answer) throw new Error("empty");
			return message.reply(box(`🧾 চ্যাটের সারাংশ (শেষ ${lines.length} মেসেজ)`, answer.slice(0, 3500)));
		} catch (e) {
			return message.reply(box("❌ Chat Summary ব্যর্থ", "মেসেজ পড়া গেছে, কিন্তু AI সারাংশ বানাতে পারলো না।\nফ্রি AI সার্ভিসটা এখন ব্যস্ত হতে পারে, একটু পরে আবার চেষ্টা করো।"));
		}
	}
};
