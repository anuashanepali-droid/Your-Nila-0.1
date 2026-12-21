const axios = require("axios");
const moment = require("moment-timezone");

module.exports = {
	config: {
		name: "sunriseset",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Sunrise and sunset time of a city" },
		category: "live",
		guide: { en: "   {pn} <city>\n   Example: {pn} Dhaka" }
	},
	onStart: async function ({ args, message }) {
		const city = args.join(" ").trim() || "Dhaka";
		try {
			const geo = await axios.get("https://geocoding-api.open-meteo.com/v1/search", {
				params: { name: city, count: 1 }, timeout: 15000
			});
			const place = geo.data && geo.data.results && geo.data.results[0];
			if (!place) return message.reply(`❌ "${city}" শহরটা খুঁজে পেলাম না। ইংরেজিতে শহরের নাম দাও, যেমন: .sunriseset Dhaka`);
			const res = await axios.get("https://api.sunrise-sunset.org/json", {
				params: { lat: place.latitude, lng: place.longitude, formatted: 0 },
				timeout: 15000
			});
			const r = res.data && res.data.results;
			if (!r || res.data.status !== "OK") return message.reply("❌ সূর্যোদয়-সূর্যাস্তের তথ্য এখন পাওয়া যাচ্ছে না।");
			const tz = place.timezone || "Asia/Dhaka";
			const fmt = t => t ? moment(t).tz(tz).format("hh:mm:ss A") : "N/A";
			const dayLength = r.day_length
				? `${Math.floor(r.day_length / 3600)} ঘণ্টা ${Math.floor((r.day_length % 3600) / 60)} মিনিট`
				: "N/A";
			const placeName = [place.name, place.admin1, place.country].filter(Boolean).join(", ");
			const body =
				"╭━━━〔 🌅 সূর্যোদয় ও সূর্যাস্ত 〕━━━╮\n" +
				`┃ 📍 শহর: ${placeName}\n` +
				`┃ 🌄 সূর্যোদয়: ${fmt(r.sunrise)}\n` +
				`┃ 🌇 সূর্যাস্ত: ${fmt(r.sunset)}\n` +
				`┃ ☀️ দুপুর (Solar Noon): ${fmt(r.solar_noon)}\n` +
				`┃ ⏳ দিনের দৈর্ঘ্য: ${dayLength}\n` +
				`┃ 🕐 টাইমজোন: ${tz}\n` +
				"╰━━━━━━━━━━━━━━━━━━╯";
			return message.reply(body);
		} catch (e) {
			return message.reply("❌ সূর্যোদয়-সূর্যাস্তের তথ্য আনতে পারলাম না। একটু পরে আবার চেষ্টা করো।");
		}
	}
};
