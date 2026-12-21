const axios = require("axios");
const moment = require("moment-timezone");

module.exports = {
	config: {
		name: "spacelaunch",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Upcoming rocket launches worldwide" },
		category: "live",
		guide: { en: "   {pn}" }
	},
	onStart: async function ({ message }) {
		try {
			const res = await axios.get("https://ll.thespacedevs.com/2.2.0/launch/upcoming/", {
				params: { limit: 5 }, timeout: 15000
			});
			const results = (res.data && res.data.results) || [];
			if (!results.length) return message.reply("❌ আসন্ন লঞ্চের তথ্য এখন পাওয়া যাচ্ছে না।");
			const lines = results.map((l, i) => {
				const provider = l.launch_service_provider && l.launch_service_provider.name;
				const pad = l.pad && l.pad.name;
				const location = l.pad && l.pad.location && l.pad.location.name;
				const net = l.net ? moment(l.net).tz("Asia/Dhaka").format("DD MMM YYYY, hh:mm A") : "N/A";
				const status = l.status && l.status.name;
				return `🚀 ${i + 1}. ${l.name || "Unknown Launch"}\n` +
					(provider ? `   🏢 সংস্থা: ${provider}\n` : "") +
					`   🕐 সময়: ${net} (ঢাকা)` +
					(pad ? `\n   📍 প্যাড: ${pad}${location ? ", " + location : ""}` : "") +
					(status ? `\n   📌 অবস্থা: ${status}` : "");
			});
			const body =
				"╭━━━〔 🚀 আসন্ন রকেট লঞ্চ 〕━━━╮\n" +
				"╰━━━━━━━━━━━━━━━━━━╯\n\n" +
				lines.join("\n\n");
			return message.reply(body);
		} catch (e) {
			return message.reply("❌ লঞ্চের তথ্য আনতে পারলাম না। একটু পরে আবার চেষ্টা করো।");
		}
	}
};
