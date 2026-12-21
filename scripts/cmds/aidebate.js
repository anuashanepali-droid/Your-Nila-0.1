const axios = require("axios");

const box = (title, body) =>
	`╭─ ${title} ─╮\n${String(body).split("\n").map(line => "│ " + line).join("\n")}\n╰──────────────╯`;

module.exports = {
	config: {
		name: "aidebate",
		version: "1.0",
		author: "JABED",
		countDown: 15,
		role: 0,
		description: { en: "AI debates both sides of a topic and gives a verdict" },
		category: "ai",
		guide: { en: "   {pn} <topic>: AI argues for and against. Example: {pn} অনলাইন ক্লাস ভালো নাকি অফলাইন" }
	},

	onStart: async function ({ args, message }) {
		const topic = args.join(" ").trim();
		if (!topic)
			return message.reply(box("⚖️ AI Debate", "কোন বিষয়ে বিতর্ক চাও সেটা লেখো।\nউদাহরণ: .aidebate অনলাইন ক্লাস ভালো নাকি অফলাইন ক্লাস"));
		if (topic.length > 500)
			return message.reply(box("⚖️ AI Debate", "বিষয়টা অনেক বড়। ছোট করে এক লাইনে দাও।"));

		const prompt = `You are a sharp, fair debate judge. Debate this topic: "${topic}". Reply in the SAME language as the topic (Bengali if Bengali/Banglish, English if English). Use exactly this structure with these emoji headings:\n✅ পক্ষে যুক্তি (or "For" in English): 3 strong numbered points, each 1-2 lines.\n❌ বিপক্ষে যুক্তি (or "Against"): 3 strong numbered points, each 1-2 lines.\n🏆 রায় (or "Verdict"): 2-3 lines saying which side is stronger overall and why, honestly and without bias.\nBe specific and interesting, not generic. Total under 350 words.`;

		try {
			const res = await axios.get(`https://text.pollinations.ai/${encodeURIComponent(prompt)}`, { timeout: 30000 });
			const answer = String(res.data || "").trim();
			if (!answer) throw new Error("empty");
			return message.reply(box(`⚖️ বিতর্ক: ${topic.slice(0, 80)}`, answer.slice(0, 3800)));
		} catch (e) {
			return message.reply(box("❌ AI Debate ব্যর্থ", "বিতর্ক তৈরি করা গেলো না। ফ্রি AI সার্ভিসটা এখন ব্যস্ত হতে পারে।\nএকটু পরে আবার চেষ্টা করো।"));
		}
	}
};
