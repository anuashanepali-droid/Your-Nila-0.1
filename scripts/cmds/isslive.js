const axios = require("axios");
const moment = require("moment-timezone");

module.exports = {
	config: {
		name: "isslive",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Live position of the International Space Station" },
		category: "live",
		guide: { en: "   {pn}" }
	},
	onStart: async function ({ message }) {
		let lat = null, lon = null, velocity = null, visibility = null, altitude = null, time = null;
		try {
			const res = await axios.get("http://api.open-notify.org/iss-now.json", { timeout: 15000 });
			const pos = res.data && res.data.iss_position;
			if (!pos) throw new Error("no position");
			lat = Number(pos.latitude);
			lon = Number(pos.longitude);
			if (res.data.timestamp) time = res.data.timestamp * 1000;
		} catch (e) {
			try {
				const res = await axios.get("https://api.wheretheiss.at/v1/satellites/25544", { timeout: 15000 });
				const d = res.data || {};
				lat = Number(d.latitude);
				lon = Number(d.longitude);
				velocity = d.velocity;
				visibility = d.visibility;
				altitude = d.altitude;
				if (d.timestamp) time = d.timestamp * 1000;
			} catch (e2) {
				return message.reply("❌ ISS-এর লাইভ অবস্থান এখন আনতে পারলাম না। একটু পরে আবার চেষ্টা করো।");
			}
		}
		if (velocity === null || velocity === undefined) {
			try {
				const res = await axios.get("https://api.wheretheiss.at/v1/satellites/25544", { timeout: 15000 });
				const d = res.data || {};
				velocity = d.velocity;
				visibility = d.visibility;
				altitude = d.altitude;
			} catch (e) {}
		}
		const latText = `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? "N" : "S"}`;
		const lonText = `${Math.abs(lon).toFixed(4)}° ${lon >= 0 ? "E" : "W"}`;
		const visText = visibility === "eclipsed" ? "🌑 পৃথিবীর ছায়ায়" : visibility === "daylight" ? "☀️ সূর্যের আলোয়" : null;
		const body =
			"╭━━━〔 🛰️ ISS লাইভ অবস্থান 〕━━━╮\n" +
			`┃ 📍 অক্ষাংশ: ${latText}\n` +
			`┃ 📍 দ্রাঘিমাংশ: ${lonText}\n` +
			(altitude ? `┃ ⬆️ উচ্চতা: ${Number(altitude).toFixed(1)} km\n` : "") +
			(velocity ? `┃ 🚀 গতি: ${Number(velocity).toLocaleString("en-US", { maximumFractionDigits: 0 })} km/h\n` : "") +
			(visText ? `┃ 👁️ অবস্থা: ${visText}\n` : "") +
			(time ? `┃ 🕐 সময়: ${moment(time).tz("Asia/Dhaka").format("DD MMM YYYY, hh:mm:ss A")} (ঢাকা)\n` : "") +
			`┃ 🗺️ ম্যাপ: https://www.google.com/maps?q=${lat},${lon}\n` +
			"╰━━━━━━━━━━━━━━━━━━╯";
		return message.reply(body);
	}
};
