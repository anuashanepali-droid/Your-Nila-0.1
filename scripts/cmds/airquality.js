const axios = require("axios");

function category(aqi) {
	if (aqi === null || aqi === undefined || isNaN(aqi)) return "❓ অজানা";
	if (aqi <= 50) return "🟢 ভালো";
	if (aqi <= 100) return "🟡 মাঝারি";
	if (aqi <= 150) return "🟠 সংবেদনশীলদের জন্য অস্বাস্থ্যকর";
	if (aqi <= 200) return "🔴 অস্বাস্থ্যকর";
	if (aqi <= 300) return "🟣 খুব অস্বাস্থ্যকর";
	return "🟤 বিপজ্জনক";
}

module.exports = {
	config: {
		name: "airquality",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Live air quality index of a city" },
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
			if (!place) return message.reply(`❌ "${city}" শহরটা খুঁজে পেলাম না। ইংরেজিতে শহরের নাম দাও, যেমন: .airquality Dhaka`);
			const res = await axios.get("https://air-quality-api.open-meteo.com/v1/air-quality", {
				params: {
					latitude: place.latitude,
					longitude: place.longitude,
					current: "us_aqi,pm2_5,pm10"
				},
				timeout: 15000
			});
			const cur = (res.data && res.data.current) || {};
			if (cur.us_aqi === undefined && cur.pm2_5 === undefined) {
				return message.reply("❌ এই শহরের বাতাসের তথ্য এখন পাওয়া যাচ্ছে না।");
			}
			const placeName = [place.name, place.admin1, place.country].filter(Boolean).join(", ");
			const body =
				"╭━━━〔 🌫️ বাতাসের মান 〕━━━╮\n" +
				`┃ 📍 শহর: ${placeName}\n` +
				`┃ 📊 AQI: ${cur.us_aqi !== undefined && cur.us_aqi !== null ? cur.us_aqi : "N/A"}\n` +
				`┃ 🏷️ মান: ${category(cur.us_aqi)}\n` +
				`┃ 🫧 PM2.5: ${cur.pm2_5 !== undefined && cur.pm2_5 !== null ? cur.pm2_5 + " µg/m³" : "N/A"}\n` +
				`┃ 💨 PM10: ${cur.pm10 !== undefined && cur.pm10 !== null ? cur.pm10 + " µg/m³" : "N/A"}\n` +
				"╰━━━━━━━━━━━━━━━━━━╯";
			return message.reply(body);
		} catch (e) {
			return message.reply("❌ বাতাসের তথ্য আনতে পারলাম না। একটু পরে আবার চেষ্টা করো।");
		}
	}
};
