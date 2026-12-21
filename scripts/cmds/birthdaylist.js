const moment = require("moment-timezone");

const lastCheck = new Map();
const MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];

function box(title, lines) {
	return `╭─「 ${title} 」\n${lines.map(line => `│ ${line}`).join("\n")}\n╰───────────────`;
}

async function getBirthdays(threadsData, threadID) {
	try {
		const list = await threadsData.get(threadID, "data.birthdays", []);
		return Array.isArray(list) ? list : [];
	} catch (_) {
		return [];
	}
}

function daysUntil(day, month) {
	const now = moment().tz("Asia/Dhaka").startOf("day");
	let next = moment.tz({ year: now.year(), month: month - 1, day }, "Asia/Dhaka");
	if (!next.isValid())
		next = moment.tz({ year: now.year(), month: month - 1, day: 28 }, "Asia/Dhaka");
	if (next.isBefore(now))
		next.add(1, "year");
	return next.diff(now, "days");
}

function sortedList(list) {
	return [...list]
		.map(item => ({ ...item, left: daysUntil(item.day, item.month) }))
		.sort((a, b) => a.left - b.left);
}

function listText(list) {
	if (!list.length)
		return box("🎂 জন্মদিন", ["এই গ্রুপে কারো জন্মদিন যোগ করা হয়নি।", "যোগ করো: .birthdaylist add 15-08"]);
	return box("🎂 আসন্ন জন্মদিন", sortedList(list).map(item => {
		const when = item.left === 0 ? "🎉 আজই!" : item.left === 1 ? "আগামীকাল" : `${item.left} দিন বাকি`;
		return `🎂 ${item.name} — ${item.day} ${MONTHS[item.month - 1]} (${when})`;
	}));
}

module.exports = {
	config: {
		name: "birthdaylist",
		version: "1.0",
		author: "JABED",
		countDown: 3,
		role: 0,
		description: { en: "Group birthday list with daily greeting" },
		category: "group",
		guide: {
			en: "   {pn} add <DD-MM>: add your birthday"
				+ "\n   {pn} add <DD-MM> @mention: add someone's birthday"
				+ "\n   {pn} list: upcoming birthdays"
				+ "\n   {pn} delete: remove your birthday (or @mention)"
				+ "\n   Example: {pn} add 15-08"
		}
	},

	onStart: async function ({ args, message, event, threadsData, usersData }) {
		const { threadID, senderID, mentions } = event;
		const sub = (args[0] || "list").toLowerCase();
		const list = await getBirthdays(threadsData, threadID);
		const mentionIDs = mentions ? Object.keys(mentions) : [];

		if (sub === "add") {
			const match = /^(\d{1,2})[-/](\d{1,2})$/.exec(args[1] || "");
			if (!match)
				return message.reply(box("🎂 জন্মদিন", ["ব্যবহার: .birthdaylist add <DD-MM>", "উদাহরণ: .birthdaylist add 15-08"]));
			const day = parseInt(match[1], 10);
			const month = parseInt(match[2], 10);
			if (day < 1 || day > 31 || month < 1 || month > 12 || !moment({ year: 2024, month: month - 1, day }).isValid())
				return message.reply(box("🎂 জন্মদিন", ["⚠️ তারিখটা ঠিক নয়। দিন-মাস এভাবে দাও: 15-08"]));
			const targetID = mentionIDs[0] || senderID;
			let name = targetID;
			try {
				name = (await usersData.getName(targetID)) || targetID;
			} catch (_) {}
			const existing = list.findIndex(item => String(item.uid) === String(targetID));
			const entry = { uid: targetID, name, day, month };
			if (existing >= 0)
				list[existing] = entry;
			else
				list.push(entry);
			await threadsData.set(threadID, list, "data.birthdays");
			return message.reply(box("🎂 জন্মদিন যোগ হয়েছে", [
				`🎂 ${name} — ${day} ${MONTHS[month - 1]}`,
				`⏳ আর ${daysUntil(day, month)} দিন বাকি`
			]));
		}

		if (sub === "list" || sub === "upcoming" || sub === "all")
			return message.reply(listText(list));

		if (sub === "delete" || sub === "del" || sub === "remove") {
			const targetID = mentionIDs[0] || senderID;
			const index = list.findIndex(item => String(item.uid) === String(targetID));
			if (index < 0)
				return message.reply(box("🎂 জন্মদিন", ["⚠️ এই জন্মদিনটা তালিকায় পাওয়া যায়নি।"]));
			const [removed] = list.splice(index, 1);
			await threadsData.set(threadID, list, "data.birthdays");
			return message.reply(box("🎂 জন্মদিন", [`🗑️ ${removed.name}-এর জন্মদিন তালিকা থেকে সরানো হয়েছে।`]));
		}

		return message.reply(box("🎂 জন্মদিন", [
			".birthdaylist add <DD-MM>",
			".birthdaylist list • .birthdaylist delete"
		]));
	},

	onChat: async function ({ event, threadsData, api }) {
		const { threadID, senderID } = event;
		if (!threadID || !senderID)
			return;
		const now = Date.now();
		if (now - (lastCheck.get(threadID) || 0) < 3600000)
			return;
		lastCheck.set(threadID, now);
		try {
			const list = await getBirthdays(threadsData, threadID);
			if (!list.length)
				return;
			const today = moment().tz("Asia/Dhaka");
			const todays = list.filter(item => item.day === today.date() && item.month === today.month() + 1);
			if (!todays.length)
				return;
			const dateKey = today.format("YYYY-MM-DD");
			const greeted = await threadsData.get(threadID, "data.birthdayGreeted", {});
			if (greeted && greeted.date === dateKey)
				return;
			await threadsData.set(threadID, { date: dateKey }, "data.birthdayGreeted");
			for (const item of todays) {
				const tag = `@${item.name}`;
				try {
					await api.sendMessage({
						body: box("🎂 শুভ জন্মদিন", [
							`🎉 ${tag}`,
							"তোমার জন্মদিনে অনেক অনেক শুভেচ্ছা! 🎁🎈",
							"সুস্থ থাকো, হাসিখুশি থাকো সবসময়। 💐"
						]),
						mentions: [{ id: item.uid, tag }]
					}, threadID);
				} catch (_) {}
			}
		} catch (_) {}
	}
};
