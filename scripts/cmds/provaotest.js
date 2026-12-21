"use strict";

function isAdmin(senderID) {
	try {
		const c = global.GoatBot.config || {};
		const all = [...(c.adminBot || []), ...(c.devUsers || [])].map(String);
		return all.includes(String(senderID));
	} catch (e) { return false; }
}

module.exports = {
	config: {
		name: "provaotest",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Live test pro-vao avatar effect and music sticker (admin only)" },
		category: "owner",
		guide: { en: "   {pn} avatar love|anger|laugh|cry <message>\n   {pn} music\n   {pn} effect love|gift_wrap|celebration|fire <message>\n   {pn} health\n   {pn} last\n   {pn} native\n   {pn} update\n   {pn} search <song>\n   {pn} pending" }
	},

	onStart: async function ({ api, args, event, message }) {
		if (!isAdmin(event.senderID))
			return message.reply("⛔ এই কমান্ড শুধু বটের অ্যাডমিন ব্যবহার করতে পারবেন।");

		const mode = (args[0] || "").toLowerCase();

		if (mode === "avatar") {
			if (typeof api.sendAvatarEffect !== "function")
				return message.reply("❌ বটে এখনো pro-vao বসেনি — sendAvatarEffect পাওয়া যাচ্ছে না। আগে package.json আর login ফাইলে jabed-fca বদলে pro-vao বসিয়ে Render-এ আবার চালু করো।");
			const effect = (args[1] || "anger").toLowerCase();
			if (!["love", "anger", "laugh", "cry"].includes(effect))
				return message.reply("ব্যবহার: .provaotest avatar love|anger|laugh|cry <লেখা>");
			const body = args.slice(2).join(" ") || "Ohho";
			try {
				await api.sendAvatarEffect(body, event.threadID, effect);
				return message.reply("🧪 পাঠালাম: avatar_" + effect + "\nওপরের মেসেজে avatar উঠে ২ সেকেন্ড পর লুকালো? ট্যাপ করলে আবার বের হয়?\nনা উঠলে বটের অ্যাকাউন্টে Meta avatar বানানো আছে কিনা দেখো।");
			} catch (err) {
				return message.reply("❌ পাঠাতে গিয়ে ভুল: " + (err.message || JSON.stringify(err)));
			}
		}

		if (mode === "music") {
			if (typeof api.sendMusicSticker !== "function")
				return message.reply("❌ বটে এখনো pro-vao বসেনি — sendMusicSticker পাওয়া যাচ্ছে না। আগে package.json আর login ফাইলে jabed-fca বদলে pro-vao বসিয়ে Render-এ আবার চালু করো।");
			try {
				await api.sendMusicSticker(event.threadID, {
					songId: "763621459751939",
					title: "SUZUME",
					subtitle: "So Hee Song",
					startTimeMs: 1500,
					explicit: false
				});
				return message.reply("🧪 পাঠালাম: SUZUME music sticker\nওপরে গানের কার্ড এসেছে? ট্যাপ করলে বাজে?\nকার্ড না এলে বা ভাঙা মেসেজ এলে স্ক্রিনশট পাঠাও, capture করে মিলিয়ে ঠিক করব।");
			} catch (err) {
				return message.reply("❌ পাঠাতে গিয়ে ভুল: " + (err.message || JSON.stringify(err)));
			}
		}

		if (mode === "effect") {
			if (typeof api.sendEffect !== "function")
				return message.reply("❌ sendEffect পাওয়া যাচ্ছে না — বটে pro-vao বসেছে কিনা দেখো।");
			const effect = (args[1] || "celebration").toLowerCase();
			const body = args.slice(2).join(" ") || "Hello";
			try {
				await api.sendEffect(body, event.threadID, effect);
				return message.reply("🧪 পাঠালাম: " + effect + " effect");
			} catch (err) {
				return message.reply("❌ ভুল: " + (err.message || JSON.stringify(err)));
			}
		}

		if (mode === "health") {
			try {
				const h = typeof api.getHealth === "function" ? api.getHealth() : null;
				return message.reply("🩺 pro-vao health:\n" + JSON.stringify(h, null, 2).slice(0, 1500));
			} catch (err) {
				return message.reply("❌ ভুল: " + (err.message || JSON.stringify(err)));
			}
		}

		if (mode === "last") {
			if (typeof api.getThreadHistory !== "function")
				return message.reply("❌ getThreadHistory পাওয়া যাচ্ছে না।");
			try {
				const history = await api.getThreadHistory(event.threadID, 10, null);
				const botID = typeof api.getCurrentUserID === "function" ? String(api.getCurrentUserID()) : null;
				const list = Array.isArray(history) ? history : [];
				const mine = list.filter(m => botID && String(m.senderID) === botID && m.type === "message" && !String(m.body || "").startsWith("🧪") && !String(m.body || "").startsWith("🔎"));
				const last = mine[mine.length - 1] || list[list.length - 1] || null;
				if (!last)
					return message.reply("❌ history-তে কোনো মেসেজ পাওয়া যায়নি।");
				const raw = JSON.stringify(last);
				const markers = ["avatar", "power_up", "style", "effect", "music", "xma", "extensible"]
					.filter(k => raw.toLowerCase().includes(k));
				const summary = {
					body: last.body,
					snippet: last.snippet,
					senderID: last.senderID,
					messageID: last.messageID,
					timestamp: last.timestamp,
					attachments: last.attachments,
					keys: Object.keys(last),
					markers
				};
				return message.reply("🔎 বটের শেষ মেসেজ (history থেকে):\n" + JSON.stringify(summary, null, 2).slice(0, 1800));
			} catch (err) {
				return message.reply("❌ ভুল: " + (err.message || JSON.stringify(err)));
			}
		}

		if (mode === "native") {
			try {
				const login = require("pro-vao");
				if (typeof login.exchangeCookiesForNativeSession !== "function")
					return message.reply("❌ native exchange পাওয়া যাচ্ছে না — বটে নতুন pro-vao বসেছে কিনা দেখো।");
				if (typeof api.getAppState !== "function")
					return message.reply("❌ getAppState পাওয়া যাচ্ছে না।");
				const appstate = await api.getAppState();
				const session = await login.exchangeCookiesForNativeSession(appstate);
				const token = !!(session && session.accessToken);
				const cookies = !!(session && Array.isArray(session.sessionCookies) && session.sessionCookies.length);
				return message.reply("🧪 native session exchange: সফল ✅\naccess token পাওয়া গেছে: " + (token ? "হ্যাঁ" : "না") + "\nsession cookies পাওয়া গেছে: " + (cookies ? "হ্যাঁ" : "না") + "\n(native avatar পাঠানো এখনো তৈরি না — শুধু exchange পরীক্ষা হলো)");
			} catch (err) {
				return message.reply("🧪 native session exchange: ব্যর্থ ❌\n" + (err.code ? err.code + ": " : "") + (err.message || "অজানা ভুল"));
			}
		}

		if (mode === "update") {
			if (typeof api.checkUpdate !== "function")
				return message.reply("❌ checkUpdate পাওয়া যাচ্ছে না।");
			try {
				const u = await api.checkUpdate();
				return message.reply("🔄 " + JSON.stringify(u));
			} catch (err) {
				return message.reply("❌ ভুল: " + (err.message || JSON.stringify(err)));
			}
		}

		if (mode === "search") {
			if (typeof api.searchMusic !== "function")
				return message.reply("❌ searchMusic পাওয়া যাচ্ছে না।");
			const q = args.slice(1).join(" ") || "love story";
			try {
				const r = await api.searchMusic(q);
				const list = (Array.isArray(r) ? r : r.results || []).slice(0, 5)
					.map((x, i) => (i + 1) + ". " + (x.title || x.trackName || "?") + " — " + (x.artist || x.artistName || "?")).join("\n");
				return message.reply("🎵 " + q + "\n" + (list || JSON.stringify(r).slice(0, 800)));
			} catch (err) {
				return message.reply("❌ ভুল: " + (err.message || JSON.stringify(err)));
			}
		}

		if (mode === "pending") {
			if (typeof api.getPendingRequests !== "function")
				return message.reply("❌ getPendingRequests পাওয়া যাচ্ছে না।");
			try {
				const r = await api.getPendingRequests();
				return message.reply("👥 pending requests: " + JSON.stringify(r).slice(0, 1200));
			} catch (err) {
				return message.reply("❌ ভুল: " + (err.message || JSON.stringify(err)));
			}
		}

		return message.reply("ব্যবহার:\n.provaotest avatar anger Ohho\n.provaotest music\n.provaotest effect celebration Hello\n.provaotest health\n.provaotest last\n.provaotest native\n.provaotest update\n.provaotest search love story\n.provaotest pending");
	}
};
