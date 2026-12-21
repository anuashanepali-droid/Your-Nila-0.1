const lastConfession = new Map();

function box(title, lines) {
	return `╭─「 ${title} 」\n${lines.map(line => `│ ${line}`).join("\n")}\n╰───────────────`;
}

module.exports = {
	config: {
		name: "confession",
		version: "1.0",
		author: "JABED",
		countDown: 3,
		role: 0,
		description: { en: "Post an anonymous confession in the group" },
		category: "group",
		guide: {
			en: "   {pn} <text>: post your confession anonymously in this group"
				+ "\n   Example: {pn} আমি আসলে এই গ্রুপের সবাইকে খুব পছন্দ করি"
				+ "\n   Warning: the bot tries to delete your command message, but if it cannot, others may see who sent it. One confession per minute."
		}
	},

	onStart: async function ({ args, message, event, threadsData }) {
		const { threadID, senderID, messageID } = event;
		const text = args.join(" ").trim();

		if (text.length < 5)
			return message.reply(box("💌 কনফেশন", [
				"ব্যবহার: .confession <তোমার কথা>",
				"⚠️ বট তোমার কমান্ড মেসেজটা মুছে দেওয়ার চেষ্টা করবে,",
				"কিন্তু মুছতে না পারলে কে পাঠিয়েছো তা দেখা যেতে পারে।"
			]));
		if (text.length > 1000)
			return message.reply(box("💌 কনফেশন", ["⚠️ কনফেশন ১০০০ অক্ষরের বেশি হতে পারবে না।"]));

		const key = `${threadID}:${senderID}`;
		const last = lastConfession.get(key) || 0;
		const wait = 60000 - (Date.now() - last);
		if (wait > 0)
			return message.reply(box("💌 কনফেশন", [`⏳ আবার কনফেশন দিতে ${Math.ceil(wait / 1000)} সেকেন্ড অপেক্ষা করো।`]));
		lastConfession.set(key, Date.now());

		let count = 1;
		try {
			count = (await threadsData.get(threadID, "data.confessionCount", 0)) + 1;
			await threadsData.set(threadID, count, "data.confessionCount");
		} catch (_) {}

		try {
			await message.unsend(messageID);
		} catch (_) {}

		return message.send(box(`💌 বেনামি কনফেশন #${count}`, [
			"",
			...text.split("\n").map(line => line.slice(0, 200)),
			"",
			"🕵️ প্রেরক: অজ্ঞাত"
		]));
	}
};
