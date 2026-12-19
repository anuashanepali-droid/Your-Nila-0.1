"use strict";


const EFFECTS = {
	love: ["avatar_love", 1000],
	anger: ["avatar_anger", 1001],
	laugh: ["avatar_laugh", 1002],
	cry: ["avatar_cry", 1003]
};

function isAdmin(senderID) {
	try {
		const c = global.GoatBot.config || {};
		const all = [...(c.adminBot || []), ...(c.devUsers || [])].map(String);
		return all.includes(String(senderID));
	} catch (e) { return false; }
}

module.exports = {
	config: {
		name: "avatartest",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Test avatar effect ids 1000-1003 (admin only)" },
		category: "owner",
		guide: { en: "   {pn} love|anger|laugh|cry <message>" }
	},

	onStart: async function ({ api, args, event, message }) {
		if (!isAdmin(event.senderID))
			return message.reply("⛔ এই কমান্ড শুধু বটের অ্যাডমিন ব্যবহার করতে পারবেন।");

		const key = (args[0] || "").toLowerCase();
		const found = EFFECTS[key];
		if (!found)
			return message.reply("ব্যবহার: .avatartest love|anger|laugh|cry <লেখা>");

		if (typeof api.registerEffect !== "function")
			return message.reply("❌ এই FCA-তে registerEffect নেই — jabed-fca 0.3.5+ লাগবে।");

		const [name, id] = found;
		api.registerEffect(name, id, false);
		const body = args.slice(1).join(" ") || "হ্যালো ❤️";

		try {
			const info = await message.reply({ body, effect: name });
			if (!info) throw new Error("মেসেজ পাঠানো যায়নি");
			return message.reply(
				`🧪 পাঠালাম: ${name} = ${id}\n` +
				"ওপরের মেসেজটায় avatar উঠে এসেছে? ট্যাপ করলে আবার বের হয়?\n" +
				"হলে স্ক্রিনশট পাঠান — তাহলে সংখ্যাগুলো প্রমাণিত, pro-vao-তে বসিয়ে দেব।\n" +
				"না হলে সেটাও জানান, তাহলে capture পথেই যেতে হবে।"
			);
		} catch (err) {
			return message.reply("❌ পাঠাতে গিয়ে ভুল: " + (err.message || JSON.stringify(err)));
		}
	}
};
