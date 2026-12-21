const EMOJIS = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣", "🔟"];
const activePolls = new Map();

function box(title, lines) {
	return `╭─「 ${title} 」\n${lines.map(line => `│ ${line}`).join("\n")}\n╰───────────────`;
}

function resultText(poll, ended) {
	const counts = poll.options.map(() => 0);
	for (const index of Object.values(poll.votes))
		if (counts[index] !== undefined)
			counts[index]++;
	const total = Object.keys(poll.votes).length;
	const lines = [`❓ ${poll.question}`, ""];
	poll.options.forEach((option, i) => {
		const percent = total ? Math.round((counts[i] / total) * 100) : 0;
		const filled = Math.round(percent / 10);
		lines.push(`${EMOJIS[i]} ${option}`);
		lines.push(`   ${"█".repeat(filled)}${"░".repeat(10 - filled)} ${counts[i]} ভোট (${percent}%)`);
	});
	lines.push("", `🗳️ মোট ভোট: ${total}`);
	if (ended && total) {
		const best = Math.max(...counts);
		const winners = poll.options.filter((_, i) => counts[i] === best);
		lines.push(`🏆 বিজয়ী: ${winners.join(", ")}`);
	}
	return box(ended ? "📊 পোল শেষ" : "📊 পোলের ফলাফল", lines);
}

function endPoll(threadID) {
	const poll = activePolls.get(threadID);
	if (!poll)
		return null;
	activePolls.delete(threadID);
	if (global.GoatBot?.onReaction)
		global.GoatBot.onReaction.delete(poll.messageID);
	if (global.GoatBot?.onReply)
		global.GoatBot.onReply.delete(poll.messageID);
	return poll;
}

module.exports = {
	config: {
		name: "poll",
		version: "1.0",
		author: "JABED",
		countDown: 3,
		role: 0,
		description: { en: "Create a reaction poll in the group" },
		category: "group",
		guide: {
			en: "   {pn} <question> | <option 1> | <option 2>: create a poll (2-10 options)"
				+ "\n   {pn} result: see current result"
				+ "\n   {pn} end: end the poll (poll creator only)"
				+ "\n   Vote by reacting 1️⃣ 2️⃣ ... or replying with the option number"
				+ "\n   Example: {pn} সেরা খাবার কোনটা? | বিরিয়ানি | খিচুড়ি | ভাত"
		}
	},

	onStart: async function ({ args, message, event }) {
		const { threadID, senderID } = event;
		const sub = (args[0] || "").toLowerCase();

		if (sub === "result") {
			const poll = activePolls.get(threadID);
			if (!poll)
				return message.reply(box("📊 পোল", ["এই গ্রুপে এখন কোনো পোল চলছে না।"]));
			return message.reply(resultText(poll, false));
		}

		if (sub === "end" || sub === "cancel" || sub === "close") {
			const poll = activePolls.get(threadID);
			if (!poll)
				return message.reply(box("📊 পোল", ["এই গ্রুপে এখন কোনো পোল চলছে না।"]));
			if (String(poll.author) !== String(senderID))
				return message.reply(box("📊 পোল", ["⛔ শুধু পোল যিনি বানিয়েছেন তিনিই শেষ করতে পারবেন।"]));
			endPoll(threadID);
			return message.reply(resultText(poll, true));
		}

		if (activePolls.has(threadID))
			return message.reply(box("📊 পোল", ["⚠️ এই গ্রুপে ইতিমধ্যে একটা পোল চলছে।", "আগে সেটা শেষ করো: .poll end"]));

		const parts = args.join(" ").split("|").map(part => part.trim()).filter(Boolean);
		if (parts.length < 3)
			return message.reply(box("📊 পোল", [
				"ব্যবহার: .poll প্রশ্ন | অপশন১ | অপশন২",
				"উদাহরণ: .poll সেরা খাবার? | বিরিয়ানি | খিচুড়ি"
			]));
		const question = parts[0].slice(0, 300);
		const options = parts.slice(1, 11).map(option => option.slice(0, 100));
		if (options.length < 2)
			return message.reply(box("📊 পোল", ["⚠️ অন্তত ২টা অপশন দিতে হবে।"]));

		const lines = [`❓ ${question}`, ""];
		options.forEach((option, i) => lines.push(`${EMOJIS[i]} ${option}`));
		lines.push("", "👉 ভোট দিতে নম্বর ইমোজি দিয়ে রিয়্যাক্ট দাও,", "অথবা এই মেসেজে অপশনের নম্বর লিখে রিপ্লাই দাও।", "ফলাফল: .poll result | শেষ: .poll end");

		return message.reply(box("📊 নতুন পোল", lines), (err, info) => {
			if (err || !info)
				return;
			const poll = {
				threadID,
				messageID: info.messageID,
				author: senderID,
				question,
				options,
				votes: {},
				createdAt: Date.now()
			};
			activePolls.set(threadID, poll);
			if (global.GoatBot?.onReaction)
				global.GoatBot.onReaction.set(info.messageID, {
					commandName: "poll",
					messageID: info.messageID,
					author: senderID,
					threadID
				});
			if (global.GoatBot?.onReply)
				global.GoatBot.onReply.set(info.messageID, {
					commandName: "poll",
					messageID: info.messageID,
					author: senderID,
					threadID
				});
		});
	},

	onReaction: async function ({ event, Reaction }) {
		const poll = activePolls.get(event.threadID || Reaction.threadID);
		if (!poll || String(poll.messageID) !== String(event.messageID))
			return;
		const index = EMOJIS.indexOf(event.reaction);
		if (index < 0 || index >= poll.options.length)
			return;
		const userID = event.userID || event.senderID;
		if (!userID)
			return;
		poll.votes[String(userID)] = index;
	},

	onReply: async function ({ event, Reply, message }) {
		const poll = activePolls.get(event.threadID || Reply.threadID);
		if (!poll)
			return;
		const num = parseInt((event.body || "").trim(), 10);
		if (isNaN(num) || num < 1 || num > poll.options.length)
			return message.reply(box("📊 পোল", [`⚠️ ১ থেকে ${poll.options.length} এর মধ্যে নম্বর দাও।`]));
		poll.votes[String(event.senderID)] = num - 1;
		return message.reply(box("📊 পোল", [`✅ তোমার ভোট গৃহীত: ${EMOJIS[num - 1]} ${poll.options[num - 1]}`]));
	}
};
