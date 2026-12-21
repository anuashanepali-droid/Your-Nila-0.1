const tracked = [];

function box(title, lines) {
	return `╭─「 ${title} 」\n${lines.map(line => `│ ${line}`).join("\n")}\n╰───────────────`;
}

async function getBoard(threadsData, threadID) {
	try {
		const board = await threadsData.get(threadID, "data.starboard", []);
		return Array.isArray(board) ? board : [];
	} catch (_) {
		return [];
	}
}

module.exports = {
	config: {
		name: "starboard",
		version: "1.0",
		author: "JABED",
		countDown: 3,
		role: 0,
		description: { en: "Star messages with ⭐ and see the top starred ones" },
		category: "group",
		guide: {
			en: "   React ⭐ on any message to star it"
				+ "\n   {pn} top: top starred messages in this group"
				+ "\n   {pn} clear: clear the board (group admin only)"
		}
	},

	onStart: async function ({ args, message, event, threadsData, usersData }) {
		const { threadID, senderID } = event;
		const sub = (args[0] || "top").toLowerCase();
		const board = await getBoard(threadsData, threadID);

		if (sub === "clear" || sub === "reset") {
			let isAdmin = false;
			try {
				const threadData = await threadsData.get(threadID);
				isAdmin = (threadData.adminIDs || []).map(String).includes(String(senderID));
			} catch (_) {}
			if (!isAdmin)
				return message.reply(box("⭐ স্টারবোর্ড", ["⛔ শুধু গ্রুপ অ্যাডমিনই স্টারবোর্ড খালি করতে পারবেন।"]));
			await threadsData.set(threadID, [], "data.starboard");
			return message.reply(box("⭐ স্টারবোর্ড", ["🧹 স্টারবোর্ড খালি করা হয়েছে।"]));
		}

		if (!board.length)
			return message.reply(box("⭐ স্টারবোর্ড", [
				"এখনো কোনো মেসেজে স্টার পড়েনি।",
				"ভালো মেসেজে ⭐ রিয়্যাক্ট দিলেই এখানে উঠবে!"
			]));

		const top = [...board].sort((a, b) => b.stars.length - a.stars.length).slice(0, 10);
		const lines = [];
		for (let i = 0; i < top.length; i++) {
			const item = top[i];
			let name = item.authorName || item.authorID;
			if (!item.authorName) {
				try {
					name = (await usersData.getName(item.authorID)) || item.authorID;
				} catch (_) {}
			}
			const text = (item.body || "(মিডিয়া মেসেজ)").replace(/\s+/g, " ").slice(0, 120);
			lines.push(`${i + 1}. ⭐×${item.stars.length} ${name}`);
			lines.push(`   "${text}"`);
		}
		return message.reply(box("⭐ সেরা স্টার পাওয়া মেসেজ", lines));
	},

	onChat: async function ({ event, api }) {
		const { threadID, senderID, messageID, body } = event;
		if (!threadID || !senderID || !messageID || !body)
			return;
		let botID = "";
		try {
			botID = String(api.getCurrentUserID());
		} catch (_) {}
		if (String(senderID) === botID)
			return;
		if (!global.GoatBot?.onReaction)
			return;
		if (global.GoatBot.onReaction.has(messageID))
			return;
		global.GoatBot.onReaction.set(messageID, {
			commandName: "starboard",
			messageID,
			author: senderID,
			threadID,
			body: String(body).slice(0, 500)
		});
		tracked.push(messageID);
		while (tracked.length > 1000) {
			const old = tracked.shift();
			const entry = global.GoatBot.onReaction.get(old);
			if (entry && entry.commandName === "starboard")
				global.GoatBot.onReaction.delete(old);
		}
	},

	onReaction: async function ({ event, Reaction, threadsData, usersData, api }) {
		if (!["⭐", "🌟"].includes(event.reaction))
			return;
		const threadID = event.threadID || Reaction.threadID;
		const userID = event.userID || event.senderID;
		if (!threadID || !userID)
			return;
		if (String(userID) === String(Reaction.author))
			return;
		const board = await getBoard(threadsData, threadID);
		let item = board.find(entry => String(entry.messageID) === String(event.messageID));
		if (!item) {
			let authorName = Reaction.author;
			try {
				authorName = (await usersData.getName(Reaction.author)) || Reaction.author;
			} catch (_) {}
			item = {
				messageID: event.messageID,
				authorID: Reaction.author,
				authorName,
				body: Reaction.body || "",
				stars: [],
				time: Date.now()
			};
			board.push(item);
		}
		if (item.stars.map(String).includes(String(userID)))
			return;
		item.stars.push(String(userID));
		const trimmed = board
			.sort((a, b) => b.stars.length - a.stars.length)
			.slice(0, 100);
		await threadsData.set(threadID, trimmed, "data.starboard");
		if ([3, 5, 10, 20].includes(item.stars.length)) {
			try {
				await api.sendMessage(box("⭐ স্টারবোর্ড", [
					`${item.authorName}-এর মেসেজটা ${item.stars.length}টা ⭐ পেয়েছে!`,
					`"${(item.body || "").replace(/\s+/g, " ").slice(0, 120)}"`,
					"সেরা মেসেজগুলো দেখো: .starboard top"
				]), threadID);
			} catch (_) {}
		}
	}
};
