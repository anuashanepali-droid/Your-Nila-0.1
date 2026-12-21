const axios = require("axios");
const moment = require("moment-timezone");

module.exports = {
	config: {
		name: "domaininfo",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Domain registration info via RDAP" },
		category: "live",
		guide: { en: "   {pn} <domain>\n   Example: {pn} google.com" }
	},
	onStart: async function ({ args, message }) {
		const domain = (args[0] || "").trim().toLowerCase().replace(/^https?:\/\//i, "").split("/")[0];
		if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain)) {
			return message.reply("❌ সঠিক ডোমেইন দাও। যেমন: .domaininfo google.com");
		}
		try {
			const res = await axios.get(`https://rdap.org/domain/${encodeURIComponent(domain)}`, { timeout: 15000 });
			const d = res.data || {};
			const events = {};
			(d.events || []).forEach(ev => {
				if (ev.eventAction && ev.eventDate) events[ev.eventAction] = ev.eventDate;
			});
			const fmt = t => t ? moment(t).tz("Asia/Dhaka").format("DD MMM YYYY") : "N/A";
			let registrar = null;
			(d.entities || []).forEach(ent => {
				if (registrar || !(ent.roles || []).includes("registrar")) return;
				const vcard = ent.vcardArray && ent.vcardArray[1];
				if (Array.isArray(vcard)) {
					const fn = vcard.find(item => item[0] === "fn");
					if (fn) registrar = fn[3];
				}
				if (!registrar && ent.handle) registrar = ent.handle;
			});
			const nameservers = (d.nameservers || []).map(ns => ns.ldhName).filter(Boolean);
			const status = (d.status || []).join(", ");
			let expiryNote = "";
			if (events.expiration) {
				const days = moment(events.expiration).diff(moment(), "days");
				expiryNote = days >= 0 ? ` (আর ${days} দিন বাকি)` : " (মেয়াদ শেষ)";
			}
			const body =
				"╭━━━〔 🌐 ডোমেইন তথ্য 〕━━━╮\n" +
				`┃ 🔎 ডোমেইন: ${d.ldhName || domain}\n` +
				(registrar ? `┃ 🏢 রেজিস্ট্রার: ${registrar}\n` : "") +
				`┃ 📅 রেজিস্ট্রেশন: ${fmt(events.registration)}\n` +
				`┃ ⏰ মেয়াদ শেষ: ${fmt(events.expiration)}${expiryNote}\n` +
				(events["last changed"] ? `┃ 🔄 সর্বশেষ আপডেট: ${fmt(events["last changed"])}\n` : "") +
				(status ? `┃ 📌 স্ট্যাটাস: ${status}\n` : "") +
				(nameservers.length ? `┃ 🖥️ নেমসার্ভার:\n${nameservers.slice(0, 6).map(ns => `┃    • ${ns}`).join("\n")}\n` : "") +
				"╰━━━━━━━━━━━━━━━━━━╯";
			return message.reply(body);
		} catch (e) {
			if (e.response && e.response.status === 404) {
				return message.reply("❌ এই ডোমেইনটা রেজিস্টার করা নেই, অথবা তথ্য পাওয়া যাচ্ছে না।");
			}
			return message.reply("❌ ডোমেইনের তথ্য আনতে পারলাম না। একটু পরে আবার চেষ্টা করো।");
		}
	}
};
