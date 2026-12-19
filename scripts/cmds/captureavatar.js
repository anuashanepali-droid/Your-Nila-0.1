"use strict";


const fs = require("fs-extra");
const path = require("path");

const CACHE_DIR = path.join(__dirname, "cache");
const LAST_FILE = path.join(CACHE_DIR, "captured_avatar_effect.json");
const ARM_MS = 5 * 60 * 1000;

function state() {
	if (!global.__captureAvatar) global.__captureAvatar = null;
	return global.__captureAvatar;
}
function setState(v) { global.__captureAvatar = v; }

function isAdmin(senderID) {
	try {
		const c = global.GoatBot.config || {};
		const all = [...(c.adminBot || []), ...(c.devUsers || [])].map(String);
		return all.includes(String(senderID));
	} catch (e) { return false; }
}

function findInteresting(value, trail, out, depth) {
	if (out.length >= 25 || depth > 8 || value === null || value === undefined) return;
	if (Array.isArray(value)) {
		value.slice(0, 20).forEach((v, i) => findInteresting(v, `${trail}[${i}]`, out, depth + 1));
		return;
	}
	if (typeof value === "object") {
		for (const [k, v] of Object.entries(value)) {
			const p = trail ? `${trail}.${k}` : k;
			if (/avatar|effect|power|style|sticker|anim|theme|xma/i.test(k) &&
				(v === null || ["string", "number", "boolean"].includes(typeof v))) {
				out.push(`${p} = ${String(v).slice(0, 120)}`);
			}
			findInteresting(v, p, out, depth + 1);
		}
	}
}

function summarize(record) {
	const lines = [];
	lines.push(`সময়: ${record.capturedAt}`);
	lines.push(`লেখা (body): ${record.body || "(খালি)"}`);
	lines.push(`attachment: ${record.attachmentCount}টা`);
	const found = [];
	findInteresting(record.raw, "", found, 0);
	if (found.length) {
		lines.push("effect সংক্রান্ত ঘর:");
		found.forEach(l => lines.push("• " + l));
	} else {
		lines.push("effect সংক্রান্ত কোনো ঘর সরাসরি পাইনি — পুরো raw ফাইলে আছে, সেটা দেখতে হবে।");
	}
	return lines.join("\n");
}

module.exports = {
	config: {
		name: "captureavatar",
		aliases: ["capavatar"],
		version: "1.3",
		author: "JABED",
		countDown: 3,
		role: { onStart: 0, onChat: 0 },
		description: { en: "Capture raw data of a real Messenger avatar effect message (admin only)" },
		category: "owner",
		guide: {
			en: "   {pn} start: arm capture for 5 minutes, then send an avatar effect from the Messenger app"
				+ "\n   {pn} status | stop | last"
		}
	},

	onStart: async function ({ args, message, event, api }) {
		if (!isAdmin(event.senderID))
			return message.reply("⛔ এই কমান্ড শুধু বটের অ্যাডমিন ব্যবহার করতে পারবেন।");

		const sub = (args[0] || "").toLowerCase();

		if (sub === "start") {
			setState({ threadID: String(event.threadID), senderID: String(event.senderID), until: Date.now() + ARM_MS });
			return message.reply(
				"📸 ধরা চালু হলো (৫ মিনিট)।\n" +
				"এবার Messenger অ্যাপ থেকে এই চ্যাটেই একটা avatar effect মেসেজ পাঠান " +
				"(যেটা ২ সেকেন্ড দেখা দিয়ে ভেতরে ঢুকে যায়)।\n" +
				"পেলেই আমি জানিয়ে দেব।"
			);
		}
		if (sub === "stop") {
			setState(null);
			return message.reply("🛑 ধরা বন্ধ করা হলো।");
		}
		if (sub === "status") {
			const s = state();
			if (!s || Date.now() > s.until) return message.reply("ℹ️ এখন ধরা চালু নেই। `.captureavatar start` দিয়ে চালু করুন।");
			const left = Math.ceil((s.until - Date.now()) / 1000);
			return message.reply(`📸 ধরা চালু আছে, আর ${left} সেকেন্ড বাকি। Avatar effect মেসেজটা পাঠান।`);
		}
		if (sub === "last" || sub === "file") {
			try {
				const record = await fs.readJson(LAST_FILE);
				return api.sendMessage(
					{
						body: "🗂️ শেষ ধরা মেসেজ:\n" + summarize(record) +
							"\n\nনিচের ফাইলটা ডাউনলোড করে Muse-কে পাঠান।",
						attachment: fs.createReadStream(LAST_FILE)
					},
					event.threadID
				);
			} catch (e) {
				return message.reply("ℹ️ এখনো কোনো avatar effect মেসেজ ধরা হয়নি।");
			}
		}
		return message.reply("ব্যবহার:\n.captureavatar start\n.captureavatar status\n.captureavatar stop\n.captureavatar last");
	},

	onChat: async function ({ event, api, message }) {
		const s = state();
		if (!s) return;
		if (Date.now() > s.until) { setState(null); return; }
		if (String(event.threadID) !== s.threadID) return;

		const body = typeof event.body === "string" ? event.body : "";
		if (/^\.?\s*(captureavatar|capavatar)\b/i.test(body)) return;
		if (/^(📸|🛑|ℹ️|🗂️|✅ ধরা পড়েছে|⛔)/.test(body)) return;

		const sender = String(event.senderID);
		if (/^\S{0,3}\s*effect\s+avatar_/i.test(body)) return;

		if (!event.raw) {
			setState(null);
			return message.reply(
				"⚠️ মেসেজটা পেয়েছি, কিন্তু raw তথ্য আসেনি।\n" +
				"config.json-এর optionsFca-তে \"captureRaw\": \"log\" বসিয়ে বট আবার চালু করে চেষ্টা করুন।"
			);
		}

		let rawText = JSON.stringify(event.raw);
		if (body) rawText = rawText.split(JSON.stringify(body).slice(1, -1)).join("");
		const looksLikeEffect = /avatar|power_?up|message_?effect|effect_?id|effect_?style|xma|extensible/i.test(rawText) ||
			(Array.isArray(event.attachments) && event.attachments.length > 0) ||
			Boolean(event.stickerID);
		if (!looksLikeEffect) return;

		const record = {
			capturedAt: new Date().toISOString(),
			threadID: String(event.threadID),
			senderID: sender,
			messageID: event.messageID || null,
			body: body || null,
			attachmentCount: Array.isArray(event.attachments) ? event.attachments.length : 0,
			raw: event.raw
		};

		try {
			await fs.ensureDir(CACHE_DIR);
			await fs.writeJson(LAST_FILE, record, { spaces: 2 });
			const stamp = record.capturedAt.replace(/[:.]/g, "-");
			await fs.writeJson(path.join(CACHE_DIR, `captured_avatar_effect_${stamp}.json`), record, { spaces: 2 });
		} catch (e) {
			setState(null);
			return message.reply("❌ তথ্য পেয়েছি কিন্তু ফাইলে রাখতে পারিনি: " + (e && e.message));
		}

		setState(null);
		try {
			return await api.sendMessage(
				{
					body: "✅ ধরা পড়েছে! Avatar effect মেসেজের তথ্য পেলাম।\n\n" +
						summarize(record) +
						"\n\nনিচের ফাইলটা ডাউনলোড করে Muse-কে পাঠান — তাহলেই আমি দেখে বলতে পারব " +
						"pro-vao দিয়ে একই effect পাঠানো যাবে কিনা, গেলে কীভাবে।",
					attachment: fs.createReadStream(LAST_FILE)
				},
				event.threadID
			);
		} catch (e) {
			return message.reply(
				"✅ ধরা পড়েছে, কিন্তু ফাইলটা চ্যাটে পাঠাতে পারিনি (" + (e && e.message) + ")।\n" +
				"`.captureavatar last` লিখলে আবার পাঠানোর চেষ্টা করব।\n\n" + summarize(record)
			);
		}
	}
};
