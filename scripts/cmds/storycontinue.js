const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const box = (title, body) =>
	`╭─ ${title} ─╮\n${String(body).split("\n").map(line => "│ " + line).join("\n")}\n╰──────────────╯`;

const localFile = path.join(__dirname, "cache", "storycontinue.json");

async function loadStory(threadsData, threadID) {
	try {
		const saved = await threadsData.get(threadID, "data.storyContinue", null);
		if (saved && typeof saved.story === "string") return saved.story;
	} catch (e) {}
	try {
		const all = await fs.readJson(localFile).catch(() => ({}));
		return all[threadID]?.story || "";
	} catch (e) {
		return "";
	}
}

async function saveStory(threadsData, threadID, story) {
	try {
		await threadsData.set(threadID, { story, updatedAt: Date.now() }, "data.storyContinue");
		return;
	} catch (e) {}
	await fs.ensureDir(path.dirname(localFile));
	const all = await fs.readJson(localFile).catch(() => ({}));
	if (story) all[threadID] = { story, updatedAt: Date.now() };
	else delete all[threadID];
	await fs.writeJson(localFile, all);
}

module.exports = {
	config: {
		name: "storycontinue",
		version: "1.0",
		author: "JABED",
		countDown: 15,
		role: 0,
		description: { en: "AI continues a story, remembering it per chat" },
		category: "ai",
		guide: { en: "   {pn} <story start or direction>: start/continue the story\n   {pn}: continue automatically\n   {pn} reset: forget this chat's story" }
	},

	onStart: async function ({ args, message, event, threadsData }) {
		const threadID = event.threadID;
		const input = args.join(" ").trim();

		if (input.toLowerCase() === "reset") {
			await saveStory(threadsData, threadID, "");
			return message.reply(box("📖 Story Continue", "এই চ্যাটের গল্প মুছে ফেলা হয়েছে। 🗑️\nনতুন গল্প শুরু করতে: .storycontinue <গল্পের শুরু>"));
		}

		const saved = await loadStory(threadsData, threadID);
		if (!saved && !input)
			return message.reply(box("📖 Story Continue", "আগে গল্পটা শুরু করো, তারপর আমি চালিয়ে যাবো।\nউদাহরণ: .storycontinue এক ছিল রাজা, তার ছিল এক জাদুর আয়না...\nগল্প মুছতে: .storycontinue reset"));

		const prompt = saved
			? `You are a talented storyteller. Continue the story below naturally and engagingly, in the SAME language as the story (Bengali if Bengali/Banglish, English if English). Write only the next part, 150-250 words, do not repeat earlier text, do not add headings or explanations, end at an interesting point.${input ? `\nDirection from the user for this part: ${input}` : ""}\n\nStory so far:\n${saved.slice(-2500)}`
			: `You are a talented storyteller. Start a story from this idea and write the first part, 150-250 words, in the SAME language as the idea (Bengali if Bengali/Banglish, English if English). Write only the story text, no headings or explanations, end at an interesting point.\n\nIdea: ${input}`;

		try {
			const res = await axios.get(`https://text.pollinations.ai/${encodeURIComponent(prompt)}`, { timeout: 30000 });
			const part = String(res.data || "").trim();
			if (!part) throw new Error("empty");
			const combined = (saved ? `${saved}\n\n${part}` : `${input}\n\n${part}`).slice(-4000);
			await saveStory(threadsData, threadID, combined);
			return message.reply(box("📖 গল্প চলছে...", `${part.slice(0, 3200)}\n\n➡️ আবার .storycontinue দিলে পরের অংশ আসবে।`));
		} catch (e) {
			return message.reply(box("❌ গল্প আটকে গেছে", "গল্পের পরের অংশ বানানো গেলো না।\nফ্রি AI সার্ভিসটা এখন ব্যস্ত হতে পারে, একটু পরে আবার চেষ্টা করো।\nতোমার গল্প সেভ করা আছে, হারাবে না।"));
		}
	}
};
