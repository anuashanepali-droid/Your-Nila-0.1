const fs = require("fs-extra");
const path = require("path");
const moment = require("moment-timezone");

const DATA_FILE = path.join(__dirname, "cache", "kudos.json");
const DAILY_LIMIT = 5;

function box(title, lines) {
	return `╭─「 ${title} 」\n${lines.map(line => `│ ${line}`).join("\n")}\n╰───────────────`;
}

function loadData() {
	try {
		if (fs.existsSync(DATA_FILE))
			return fs.readJsonSync(DATA_FILE) || {};
	} catch (_) {}
	return {};
}

function saveData(data) {
	try {
		fs.ensureDirSync(path.dirname(DATA_FILE));
		const tmp = `${DATA_FILE}.${process.pid}.tmp`;
		fs.writeJsonSync(tmp, data);
		fs.renameSync(tmp, DATA_FILE);
	} catch (_) {}
}

function threadStore(data, threadID) {
	if (!data[threadID])
		data[threadID] = { points: {}, given: {} };
	if (!data[threadID].points)
		data[threadID].points = {};
	if (!data[threadID].given)
		data[threadID].given = {};
	return data[threadID];
}

module.exports = {
	config: {
		name: "kudos",
		version: "1.0",
		author: "JABED",
		countDown: 3,
		role: 0,
		description: { en: "Give kudos points to helpful group members" },
		category: "group",
		guide: {
			en: "   {pn} @mention [reason]: give 1 kudos point (max 5 per day)"
				+ "\n   {pn} top: kudos leaderboard"
				+ "\n   {pn} me: your points"
				+ "\n   Example: {pn} @Rahim অনেক সাহায্য করেছে"
		}
	},

	onStart: async function ({ args, message, event, usersData }) {
		const { threadID, senderID, mentions, messageReply } = event;
		const sub = (args[0] || "").toLowerCase();
		const data = loadData();
		const store = threadStore(data, threadID);

		if (sub === "top" || sub === "list" || sub === "leaderboard") {
			const entries = Object.entries(store.points)
				.map(([uid, info]) => ({ uid, name: info.name || uid, points: info.points || 0 }))
				.filter(item => item.points > 0)
				.sort((a, b) => b.points - a.points)
				.slice(0, 10);
			if (!entries.length)
				return message.reply(box("🌟 কুডোস", ["এখনো কেউ কুডোস পায়নি।", "কাউকে দাও: .kudos @mention"]));
			const medals = ["🥇", "🥈", "🥉"];
			return message.reply(box("🌟 কুডোস লিডারবোর্ড", entries.map((item, i) =>
				`${medals[i] || `${i + 1}.`} ${item.name} — ${item.points} পয়েন্ট`
			)));
		}

		if (sub === "me" || sub === "check" || !args.length) {
			const mine = store.points[String(senderID)];
			const today = moment().tz("Asia/Dhaka").format("YYYY-MM-DD");
			const given = store.given[String(senderID)];
			const givenToday = given && given.date === today ? given.count : 0;
			return message.reply(box("🌟 কুডোস", [
				`তোমার পয়েন্ট: ${mine ? mine.points : 0} 🌟`,
				`আজ দিয়েছো: ${givenToday}/${DAILY_LIMIT}`,
				"কাউকে দাও: .kudos @mention"
			]));
		}

		const mentionIDs = mentions ? Object.keys(mentions) : [];
		const targetID = mentionIDs[0] || (messageReply && messageReply.senderID);
		if (!targetID)
			return message.reply(box("🌟 কুডোস", ["ব্যবহার: .kudos @mention [কারণ]", "অথবা কারো মেসেজে রিপ্লাই দিয়ে .kudos লিখো।"]));
		if (String(targetID) === String(senderID))
			return message.reply(box("🌟 কুডোস", ["😄 নিজেকে নিজে কুডোস দেওয়া যাবে না!"]));

		const today = moment().tz("Asia/Dhaka").format("YYYY-MM-DD");
		const given = store.given[String(senderID)];
		const givenToday = given && given.date === today ? given.count : 0;
		if (givenToday >= DAILY_LIMIT)
			return message.reply(box("🌟 কুডোস", [`⏳ আজকের ${DAILY_LIMIT}টা কুডোস দেওয়া শেষ। কাল আবার দিতে পারবে।`]));

		let targetName = targetID;
		let senderName = senderID;
		try {
			targetName = (await usersData.getName(targetID)) || targetID;
			senderName = (await usersData.getName(senderID)) || senderID;
		} catch (_) {}

		let reason = args.join(" ");
		for (const name of Object.values(mentions || {}))
			reason = reason.replace(`@${name}`, "").replace(name, "");
		reason = reason.replace(/\s+/g, " ").trim().slice(0, 200);

		const fresh = loadData();
		const freshStore = threadStore(fresh, threadID);
		const freshGiven = freshStore.given[String(senderID)];
		const freshCount = freshGiven && freshGiven.date === today ? freshGiven.count : 0;
		if (freshCount >= DAILY_LIMIT)
			return message.reply(box("🌟 কুডোস", [`⏳ আজকের ${DAILY_LIMIT}টা কুডোস দেওয়া শেষ। কাল আবার দিতে পারবে।`]));
		if (!freshStore.points[String(targetID)])
			freshStore.points[String(targetID)] = { name: targetName, points: 0 };
		freshStore.points[String(targetID)].name = targetName;
		freshStore.points[String(targetID)].points += 1;
		freshStore.given[String(senderID)] = { date: today, count: freshCount + 1 };
		saveData(fresh);

		const total = freshStore.points[String(targetID)].points;
		return message.reply(box("🌟 কুডোস", [
			`${senderName} ➜ ${targetName} কে ১ পয়েন্ট কুডোস দিয়েছে! 🎉`,
			reason ? `💬 কারণ: ${reason}` : "💬 ভালো কাজের স্বীকৃতি!",
			`🌟 ${targetName}-এর মোট পয়েন্ট: ${total}`
		]));
	}
};
