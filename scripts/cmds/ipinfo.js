const axios = require("axios");

module.exports = {
	config: {
		name: "ipinfo",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Location and ISP info of an IP address or domain" },
		category: "live",
		guide: { en: "   {pn} <ip/domain>\n   Example: {pn} 8.8.8.8" }
	},
	onStart: async function ({ args, message }) {
		const input = (args[0] || "").trim().replace(/^https?:\/\//i, "").split("/")[0];
		const isIp = /^(\d{1,3}\.){3}\d{1,3}$/.test(input) && input.split(".").every(p => Number(p) <= 255);
		const isDomain = /^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+$/.test(input);
		if (!input || (!isIp && !isDomain)) {
			return message.reply("❌ সঠিক IP বা ডোমেইন দাও। যেমন: .ipinfo 8.8.8.8");
		}
		try {
			const res = await axios.get(`http://ip-api.com/json/${encodeURIComponent(input)}`, {
				params: { fields: "status,message,country,regionName,city,isp,org,as,lat,lon,timezone,query" },
				timeout: 15000
			});
			const d = res.data || {};
			if (d.status !== "success") {
				return message.reply("❌ এই IP/ডোমেইনের তথ্য পেলাম না। ঠিকানা ঠিক আছে কিনা দেখো।");
			}
			const body =
				"╭━━━〔 🌐 IP তথ্য 〕━━━╮\n" +
				`┃ 🔎 খোঁজা হয়েছে: ${input}\n` +
				(d.query && d.query !== input ? `┃ 📌 IP: ${d.query}\n` : "") +
				`┃ 🏳️ দেশ: ${d.country || "N/A"}\n` +
				`┃ 🗺️ অঞ্চল: ${d.regionName || "N/A"}\n` +
				`┃ 🏙️ শহর: ${d.city || "N/A"}\n` +
				`┃ 📡 ISP: ${d.isp || "N/A"}\n` +
				(d.org && d.org !== d.isp ? `┃ 🏢 সংস্থা: ${d.org}\n` : "") +
				(d.as ? `┃ 🔗 AS: ${d.as}\n` : "") +
				`┃ 🕐 টাইমজোন: ${d.timezone || "N/A"}\n` +
				(d.lat !== undefined && d.lon !== undefined
					? `┃ 📍 অবস্থান: ${d.lat}, ${d.lon}\n┃ 🗺️ ম্যাপ: https://www.google.com/maps?q=${d.lat},${d.lon}\n`
					: "") +
				"╰━━━━━━━━━━━━━━━━━━╯";
			return message.reply(body);
		} catch (e) {
			return message.reply("❌ IP-এর তথ্য আনতে পারলাম না। একটু পরে আবার চেষ্টা করো।");
		}
	}
};
