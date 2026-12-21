const activeGiveaways = new Map();

function box(title, lines) {
	return `╭─「 ${title} 」\n${lines.map(line => `│ ${line}`).join("\n")}\n╰───────────────`;
}

function parseDuration(text) {
	const match = /^(\d+)(s|m|h|d)$/i.exec((text || "").trim());
	if (!match)
		return null;
	const value = parseInt(match[1], 10);
	const unit = match[2].toLowerCase();
	const ms = value * { s: 1000, m: 60000, h: 3600000, d: 86400000 }[unit];
	if (ms < 10000 || ms > 86400000)
		return null;
	return ms;
}

function formatLeft(ms) {
	const sec = Math.max(0, Math.ceil(ms / 1000));
	if (sec < 60)
		return `${sec} সেকেন্ড`;
	if (sec < 3600)
		return `${Math.ceil(sec / 60)} মিনিট`;
	return `${Math.floor(sec / 3600)} ঘণ্টা ${Math.ceil((sec % 3600) / 60)} মিনিট`;
}

function cleanup(giveaway) {
	activeGiveaways.delete(giveaway.threadID);
	if (global.GoatBot?.onReaction)
		global.GoatBot.onReaction.delete(giveaway.messageID);
	if (global.GoatBot?.onReply)
		global.GoatBot.onReply.delete(giveaway.messageID);
}

async function finish(api, usersData, giveaway) {
	cleanup(giveaway);
	const entries = [...giveaway.entries];
	if (!entries.length) {
		try {
			await api.sendMessage(box("🎉 গিভঅ্যাওয়ে শেষ", [
				`🎁 পুরস্কার: ${giveaway.prize}`,
				"😢 কেউ অংশ নেয়নি, তাই বিজয়ী নেই।"
			]), giveaway.threadID);
		} catch (_) {}
		return;
	}
	const winnerID = entries[Math.floor(Math.random() * entries.length)];
	let winnerName = winnerID;
	try {
		winnerName = (await usersData.getName(winnerID)) || winnerID;
	} catch (_) {}
	const tag = `@${winnerName}`;
	try {
		await api.sendMessage({
			body: box("🎉 গিভঅ্যাওয়ে শেষ", [
				`🎁 পুরস্কার: ${giveaway.prize}`,
				`👥 অংশগ্রহণকারী: ${entries.length} জন`,
				"",
				`🏆 বিজয়ী: ${tag}`,
				"অভিনন্দন! 🎊 পুরস্কারটা আয়োজকের কাছ থেকে বুঝে নাও।"
			]),
			mentions: [{ id: winnerID, tag }]
		}, giveaway.threadID);
	} catch (_) {
		try {
			await api.sendMessage(box("🎉 গিভঅ্যাওয়ে শেষ", [
				`🎁 পুরস্কার: ${giveaway.prize}`,
				`🏆 বিজয়ী: ${winnerName}`
			]), giveaway.threadID);
		} catch (_) {}
	}
}

module.exports = {
	config: {
		name: "giveaway",
		version: "1.0",
		author: "JABED",
		countDown: 3,
		role: 0,
		description: { en: "Start a reaction giveaway in the group" },
		category: "group",
		guide: {
			en: "   {pn} <time> <prize>: start a giveaway (10s to 24h)"
				+ "\n   {pn} status: see entries and remaining time"
				+ "\n   {pn} cancel: cancel it (creator only)"
				+ "\n   Join by reacting 🎉 or replying join"
				+ "\n   Example: {pn} 10m 100 coin"
		}
	},

	onStart: async function ({ args, message, event, api, usersData }) {
		const { threadID, senderID } = event;
		const sub = (args[0] || "").toLowerCase();

		if (sub === "status" || sub === "info") {
			const giveaway = activeGiveaways.get(threadID);
			if (!giveaway)
				return message.reply(box("🎉 গিভঅ্যাওয়ে", ["এই গ্রুপে এখন কোনো গিভঅ্যাওয়ে চলছে না।"]));
			return message.reply(box("🎉 গিভঅ্যাওয়ে চলছে", [
				`🎁 পুরস্কার: ${giveaway.prize}`,
				`👥 অংশগ্রহণকারী: ${giveaway.entries.size} জন`,
				`⏰ বাকি সময়: ${formatLeft(giveaway.endTime - Date.now())}`
			]));
		}

		if (sub === "cancel" || sub === "end" || sub === "stop") {
			const giveaway = activeGiveaways.get(threadID);
			if (!giveaway)
				return message.reply(box("🎉 গিভঅ্যাওয়ে", ["এই গ্রুপে এখন কোনো গিভঅ্যাওয়ে চলছে না।"]));
			if (String(giveaway.author) !== String(senderID))
				return message.reply(box("🎉 গিভঅ্যাওয়ে", ["⛔ শুধু আয়োজকই বাতিল করতে পারবেন।"]));
			clearTimeout(giveaway.timer);
			cleanup(giveaway);
			return message.reply(box("🎉 গিভঅ্যাওয়ে", ["❌ গিভঅ্যাওয়েটা বাতিল করা হয়েছে।"]));
		}

		if (activeGiveaways.has(threadID))
			return message.reply(box("🎉 গিভঅ্যাওয়ে", ["⚠️ এই গ্রুপে ইতিমধ্যে একটা গিভঅ্যাওয়ে চলছে।", "অবস্থা দেখো: .giveaway status"]));

		const duration = parseDuration(args[0]);
		const prize = args.slice(1).join(" ").trim().slice(0, 200);
		if (!duration || !prize)
			return message.reply(box("🎉 গিভঅ্যাওয়ে", [
				"ব্যবহার: .giveaway <সময়> <পুরস্কার>",
				"সময়: 10s থেকে 24h (যেমন 10m, 2h)",
				"উদাহরণ: .giveaway 10m 100 coin"
			]));

		const endTime = Date.now() + duration;
		return message.reply(box("🎉 গিভঅ্যাওয়ে শুরু", [
			`🎁 পুরস্কার: ${prize}`,
			`⏰ সময় বাকি: ${formatLeft(duration)}`,
			"",
			"👉 অংশ নিতে এই মেসেজে 🎉 রিয়্যাক্ট দাও,",
			"অথবা join লিখে রিপ্লাই দাও।",
			"সময় শেষে একজন বিজয়ী বেছে নেওয়া হবে! 🍀"
		]), (err, info) => {
			if (err || !info)
				return;
			const giveaway = {
				threadID,
				messageID: info.messageID,
				author: senderID,
				prize,
				endTime,
				entries: new Set(),
				timer: null
			};
			giveaway.timer = setTimeout(() => finish(api, usersData, giveaway), duration);
			activeGiveaways.set(threadID, giveaway);
			if (global.GoatBot?.onReaction)
				global.GoatBot.onReaction.set(info.messageID, {
					commandName: "giveaway",
					messageID: info.messageID,
					author: senderID,
					threadID
				});
			if (global.GoatBot?.onReply)
				global.GoatBot.onReply.set(info.messageID, {
					commandName: "giveaway",
					messageID: info.messageID,
					author: senderID,
					threadID
				});
		});
	},

	onReaction: async function ({ event, Reaction }) {
		const giveaway = activeGiveaways.get(event.threadID || Reaction.threadID);
		if (!giveaway || String(giveaway.messageID) !== String(event.messageID))
			return;
		if (event.reaction !== "🎉")
			return;
		const userID = event.userID || event.senderID;
		if (userID)
			giveaway.entries.add(String(userID));
	},

	onReply: async function ({ event, Reply, message }) {
		const giveaway = activeGiveaways.get(event.threadID || Reply.threadID);
		if (!giveaway)
			return;
		if ((event.body || "").trim().toLowerCase() !== "join")
			return message.reply(box("🎉 গিভঅ্যাওয়ে", ["অংশ নিতে join লিখে রিপ্লাই দাও।"]));
		const already = giveaway.entries.has(String(event.senderID));
		giveaway.entries.add(String(event.senderID));
		return message.reply(box("🎉 গিভঅ্যাওয়ে", [
			already ? "ℹ️ তুমি আগেই অংশ নিয়েছো।" : "✅ তুমি গিভঅ্যাওয়েতে অংশ নিয়েছো! শুভকামনা 🍀",
			`👥 মোট অংশগ্রহণকারী: ${giveaway.entries.size} জন`
		]));
	}
};
