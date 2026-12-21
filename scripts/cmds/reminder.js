const reminders = new Map();
let nextId = 1;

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
	if (ms < 5000 || ms > 7 * 86400000)
		return null;
	return ms;
}

function formatLeft(ms) {
	const sec = Math.max(0, Math.ceil(ms / 1000));
	if (sec < 60)
		return `${sec} সেকেন্ড`;
	if (sec < 3600)
		return `${Math.ceil(sec / 60)} মিনিট`;
	if (sec < 86400)
		return `${Math.floor(sec / 3600)} ঘণ্টা ${Math.ceil((sec % 3600) / 60)} মিনিট`;
	return `${Math.floor(sec / 86400)} দিন ${Math.ceil((sec % 86400) / 3600)} ঘণ্টা`;
}

module.exports = {
	config: {
		name: "reminder",
		version: "1.0",
		author: "JABED",
		countDown: 3,
		role: 0,
		description: { en: "Set a reminder that mentions you later" },
		category: "group",
		guide: {
			en: "   {pn} <time> <text>: set a reminder (5s to 7d)"
				+ "\n   {pn} list: your reminders in this group"
				+ "\n   {pn} cancel <id>: cancel a reminder"
				+ "\n   Example: {pn} 2h খেলা শুরু হবে"
				+ "\n   Note: reminders are cleared if the bot restarts"
		}
	},

	onStart: async function ({ args, message, event, api, usersData }) {
		const { threadID, senderID } = event;
		const sub = (args[0] || "").toLowerCase();

		if (sub === "list") {
			const mine = [...reminders.values()]
				.filter(item => item.threadID === threadID && String(item.author) === String(senderID))
				.sort((a, b) => a.fireTime - b.fireTime);
			if (!mine.length)
				return message.reply(box("⏰ রিমাইন্ডার", ["তোমার কোনো রিমাইন্ডার নেই এই গ্রুপে।"]));
			return message.reply(box("⏰ তোমার রিমাইন্ডার", mine.map(item =>
				`#${item.id} • ${formatLeft(item.fireTime - Date.now())} পরে • ${item.text}`
			)));
		}

		if (sub === "cancel" || sub === "delete" || sub === "del") {
			const id = parseInt(args[1], 10);
			const item = reminders.get(id);
			if (!item || String(item.author) !== String(senderID))
				return message.reply(box("⏰ রিমাইন্ডার", ["⚠️ এই নম্বরের তোমার কোনো রিমাইন্ডার পাওয়া যায়নি।"]));
			clearTimeout(item.timer);
			reminders.delete(id);
			return message.reply(box("⏰ রিমাইন্ডার", [`❌ #${id} রিমাইন্ডার বাতিল করা হয়েছে।`]));
		}

		const duration = parseDuration(args[0]);
		const text = args.slice(1).join(" ").trim().slice(0, 500);
		if (!duration || !text)
			return message.reply(box("⏰ রিমাইন্ডার", [
				"ব্যবহার: .reminder <সময়> <কাজের কথা>",
				"সময়: 5s থেকে 7d (যেমন 30m, 2h, 1d)",
				"উদাহরণ: .reminder 2h খেলা শুরু হবে"
			]));

		const mine = [...reminders.values()].filter(item => String(item.author) === String(senderID));
		if (mine.length >= 10)
			return message.reply(box("⏰ রিমাইন্ডার", ["⚠️ তোমার ইতিমধ্যে ১০টা রিমাইন্ডার আছে। আগে কিছু বাতিল করো।"]));

		let name = senderID;
		try {
			name = (await usersData.getName(senderID)) || senderID;
		} catch (_) {}

		const id = nextId++;
		const item = {
			id,
			threadID,
			author: senderID,
			name,
			text,
			fireTime: Date.now() + duration,
			timer: null
		};
		item.timer = setTimeout(async () => {
			reminders.delete(id);
			const tag = `@${name}`;
			const body = box("⏰ রিমাইন্ডার", [`${tag}`, `📌 ${text}`]);
			try {
				await api.sendMessage({ body, mentions: [{ id: senderID, tag }] }, threadID);
			} catch (_) {
				try {
					await api.sendMessage(body, threadID);
				} catch (_) {}
			}
		}, duration);
		reminders.set(id, item);

		return message.reply(box("⏰ রিমাইন্ডার সেট হয়েছে", [
			`📌 ${text}`,
			`⏳ ${formatLeft(duration)} পরে তোমাকে মেনশন করে মনে করিয়ে দেবো।`,
			`🆔 নম্বর: #${id} (বাতিল: .reminder cancel ${id})`,
			"⚠️ বট রিস্টার্ট হলে রিমাইন্ডার মুছে যাবে।"
		]));
	}
};
