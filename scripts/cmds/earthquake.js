const axios = require("axios");
const moment = require("moment-timezone");

module.exports = {
	config: {
		name: "earthquake",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Latest earthquakes worldwide from USGS" },
		category: "live",
		guide: { en: "   {pn} [place]\n   Example: {pn} japan" }
	},
	onStart: async function ({ args, message }) {
		const filter = args.join(" ").trim().toLowerCase();
		try {
			const res = await axios.get("https://earthquake.usgs.gov/fdsnws/event/1/query", {
				params: { format: "geojson", limit: filter ? 100 : 10, orderby: "time", minmagnitude: 4 },
				timeout: 15000
			});
			let features = (res.data && res.data.features) || [];
			if (filter) {
				features = features.filter(f => {
					const p = f.properties || {};
					return (p.place || "").toLowerCase().includes(filter);
				});
			}
			features = features.slice(0, 10);
			if (!features.length) {
				return message.reply(filter
					? `❌ "${args.join(" ")}" এলাকায় সাম্প্রতিক বড় ভূমিকম্প পেলাম না।`
					: "❌ সাম্প্রতিক ভূমিকম্পের তথ্য এখন পাওয়া যাচ্ছে না।");
			}
			const lines = features.map((f, i) => {
				const p = f.properties || {};
				const mag = p.mag !== null && p.mag !== undefined ? Number(p.mag).toFixed(1) : "N/A";
				const time = p.time ? moment(p.time).tz("Asia/Dhaka").format("DD MMM YYYY, hh:mm A") : "N/A";
				const depth = f.geometry && f.geometry.coordinates ? f.geometry.coordinates[2] : null;
				const icon = Number(mag) >= 6 ? "🔴" : Number(mag) >= 5 ? "🟠" : "🟡";
				return `${icon} ${i + 1}. মাত্রা ${mag} — ${p.place || "Unknown"}\n` +
					`   🕐 সময়: ${time} (ঢাকা)` +
					(depth !== null && depth !== undefined ? `\n   ⬇️ গভীরতা: ${Number(depth).toFixed(1)} km` : "") +
					(p.tsunami ? "\n   🌊 সুনামি সতর্কতা: হ্যাঁ" : "");
			});
			const body =
				"╭━━━〔 🌍 সাম্প্রতিক ভূমিকম্প 〕━━━╮\n" +
				(filter ? `┃ 🔎 এলাকা: ${args.join(" ")}\n` : "") +
				"╰━━━━━━━━━━━━━━━━━━╯\n\n" +
				lines.join("\n\n");
			return message.reply(body);
		} catch (e) {
			return message.reply("❌ ভূমিকম্পের তথ্য আনতে পারলাম না। একটু পরে আবার চেষ্টা করো।");
		}
	}
};
