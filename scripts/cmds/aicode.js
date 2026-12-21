const axios = require("axios");

const box = (title, body) =>
	`╭─ ${title} ─╮\n${String(body).split("\n").map(line => "│ " + line).join("\n")}\n╰──────────────╯`;

module.exports = {
	config: {
		name: "aicode",
		version: "1.0",
		author: "JABED",
		countDown: 10,
		role: 0,
		description: { en: "AI writes, fixes or explains code" },
		category: "ai",
		guide: { en: "   {pn} <request>: write/fix/explain code. Example: {pn} javascript diye calculator banao" }
	},

	onStart: async function ({ args, message, event }) {
		const request = args.join(" ").trim() || event.messageReply?.body?.trim() || "";
		if (!request)
			return message.reply(box("💻 AI Code", "কী কোড চাও সেটা লেখো।\nউদাহরণ: .aicode python diye password generator banao\nকোড ঠিক করতে চাইলে কোডের মেসেজে রিপ্লাই দিয়ে লেখো: .aicode eta fix koro"));
		if (request.length > 3000)
			return message.reply(box("💻 AI Code", "লেখাটা অনেক বড়। ছোট করে দাও (সর্বোচ্চ ৩০০০ অক্ষর)।"));

		const prompt = `You are an expert senior programmer and a friendly coding teacher. The user request is below. Write clean, working, complete code for it (or fix/explain the code if that is what they ask). Reply in the SAME language as the user request (Bengali if they wrote Bengali/Banglish, English if English). Format: one short intro line, then the code in a code block with the language name, then 2-4 short bullet points explaining how it works / how to run it. Keep it practical, no long lectures, no placeholder TODOs.\n\nUser request: ${request}`;

		try {
			const res = await axios.get(`https://text.pollinations.ai/${encodeURIComponent(prompt)}`, { timeout: 30000 });
			const answer = String(res.data || "").trim();
			if (!answer) throw new Error("empty");
			return message.reply(box("💻 AI Code", answer.slice(0, 3800)));
		} catch (e) {
			return message.reply(box("❌ AI Code ব্যর্থ", "কোড বানানো গেলো না। ফ্রি AI সার্ভিসটা এখন ব্যস্ত হতে পারে।\nএকটু পরে আবার চেষ্টা করো।"));
		}
	}
};
