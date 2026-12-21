const fs = require("fs-extra");
const path = require("path");

const DATA_FILE = path.join(__dirname, "cache", "kudos.json");

function box(title, lines) {
	return `╭─「 ${title} 」\n${lines.map(line => `│ ${line}`).join("\n")}\n╰───────────────`;
}

function loadPoints(threadID) {
	try {
		if (fs.existsSync(DATA_FILE)) {
			const data = fs.readJsonSync(DATA_FILE) || {};
			return (data[threadID] && data[threadID].points) || {};
		}
	} catch (_) {}
	return {};
}

function levelTitle(score) {
	if (score >= 500)
		return "👑 গ্রুপের কিংবদন্তি";
	if (score >= 200)
		return "🏆 গ্রুপের তারকা";
	if (score >= 100)
		return "🌟 সম্মানিত সদস্য";
	if (score >= 50)
		return "💎 সক্রিয় সদস্য";
	if (score >= 10)
		return "🌱 উঠতি সদস্য";
	return "🐣 নতুন সদস্য";
}

async function getMembers(threadsData, threadID) {
	try {
		const members = await threadsData.get(threadID, "members", []);
		return Array.isArray(members) ? members : [];
	} catch (_) {
		return [];
	}
}

function buildRows(points, members) {
	const rows = new Map();
	for (const [uid, info] of Object.entries(points))
		rows.set(String(uid), {
			uid: String(uid),
			name: info.name || uid,
			points: info.points || 0,
			messages: 0
		});
	for (const member of members) {
		const uid = String(member.userID);
		if (!rows.has(uid))
			rows.set(uid, { uid, name: member.name || uid, points: 0, messages: 0 });
		rows.get(uid).messages = member.count || 0;
		if (!rows.get(uid).name || rows.get(uid).name === uid)
			rows.get(uid).name = member.name || uid;
	}
	return [...rows.values()]
		.map(row => ({ ...row, score: row.points * 10 + Math.floor(row.messages / 10) }))
		.sort((a, b) => b.score - a.score);
}

module.exports = {
	config: {
		name: "reputation",
		version: "1.0",
		author: "JABED",
		countDown: 3,
		role: 0,
		description: { en: "See reputation from kudos points and message activity" },
		category: "group",
		guide: {
			en: "   {pn}: your reputation"
				+ "\n   {pn} @mention: check someone's reputation"
				+ "\n   {pn} top: reputation leaderboard"
		}
	},

	onStart: async function ({ args, message, event, threadsData, usersData }) {
		const { threadID, senderID, mentions, messageReply } = event;
		const sub = (args[0] || "").toLowerCase();
		const points = loadPoints(threadID);
		const members = await getMembers(threadsData, threadID);
		const rows = buildRows(points, members);

		if (sub === "top" || sub === "list" || sub === "leaderboard") {
			const top = rows.filter(row => row.score > 0).slice(0, 10);
			if (!top.length)
				return message.reply(box("🏅 রেপুটেশন", [
					"এখনো কারো রেপুটেশন তৈরি হয়নি।",
					"কুডোস দাও: .kudos @mention"
				]));
			const medals = ["🥇", "🥈", "🥉"];
			return message.reply(box("🏅 রেপুটেশন লিডারবোর্ড", top.map((row, i) =>
				`${medals[i] || `${i + 1}.`} ${row.name} — স্কোর ${row.score} (🌟${row.points} • 💬${row.messages})`
			)));
		}

		const mentionIDs = mentions ? Object.keys(mentions) : [];
		const targetID = String(mentionIDs[0] || (messageReply && messageReply.senderID) || senderID);
		let row = rows.find(item => item.uid === targetID);
		if (!row) {
			let name = targetID;
			try {
				name = (await usersData.getName(targetID)) || targetID;
			} catch (_) {}
			row = { uid: targetID, name, points: 0, messages: 0, score: 0 };
		}
		const rank = rows.findIndex(item => item.uid === targetID) + 1;
		return message.reply(box("🏅 রেপুটেশন", [
			`👤 ${row.name}`,
			`🏷️ উপাধি: ${levelTitle(row.score)}`,
			`⭐ স্কোর: ${row.score}${rank > 0 ? ` (গ্রুপে #${rank})` : ""}`,
			`🌟 কুডোস পয়েন্ট: ${row.points}`,
			`💬 মেসেজ: ${row.messages}`,
			"",
			"কুডোস পেলে আর সক্রিয় থাকলেই স্কোর বাড়বে!"
		]));
	}
};
