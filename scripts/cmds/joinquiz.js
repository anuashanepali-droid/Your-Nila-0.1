const sessions = new Map();
const TIME_LIMIT = 120000;

function box(title, lines) {
	return `╭─「 ${title} 」\n${lines.map(line => `│ ${line}`).join("\n")}\n╰───────────────`;
}

async function getConfig(threadsData, threadID) {
	try {
		const config = await threadsData.get(threadID, "data.joinquiz", {});
		return config && typeof config === "object" ? config : {};
	} catch (_) {
		return {};
	}
}

async function isThreadAdmin({ api, threadsData, threadID, senderID, role }) {
	if (role >= 1)
		return true;
	try {
		const info = await api.getThreadInfo(threadID);
		const adminIDs = (info.adminIDs || []).map(item =>
			String(item && typeof item === "object" ? (item.id || item.userID || "") : item)
		);
		if (adminIDs.includes(String(senderID)))
			return true;
	} catch (_) {}
	try {
		const threadData = await threadsData.get(threadID);
		return (threadData.adminIDs || []).map(String).includes(String(senderID));
	} catch (_) {
		return false;
	}
}

function makeQuestion() {
	const type = Math.floor(Math.random() * 3);
	if (type === 0) {
		const a = 5 + Math.floor(Math.random() * 45);
		const b = 5 + Math.floor(Math.random() * 45);
		return { text: `${a} + ${b} = ?`, answer: a + b };
	}
	if (type === 1) {
		const a = 20 + Math.floor(Math.random() * 60);
		const b = 5 + Math.floor(Math.random() * (a - 5));
		return { text: `${a} - ${b} = ?`, answer: a - b };
	}
	const a = 3 + Math.floor(Math.random() * 10);
	const b = 3 + Math.floor(Math.random() * 10);
	return { text: `${a} × ${b} = ?`, answer: a * b };
}

async function failSession(api, key, session, reason) {
	sessions.delete(key);
	clearTimeout(session.timer);
	const tag = `@${session.name}`;
	if (session.kick) {
		try {
			await api.sendMessage({
				body: box("🧮 জয়েন কুইজ", [
					`${tag} ${reason}`,
					"অ্যাডমিনের সেটিং অনুযায়ী তাকে গ্রুপ থেকে সরানো হচ্ছে। 🚪"
				]),
				mentions: [{ id: session.userID, tag }]
			}, session.threadID);
		} catch (_) {}
		try {
			await api.removeUserFromGroup(session.userID, session.threadID);
		} catch (_) {}
		return;
	}
	try {
		await api.sendMessage({
			body: box("🧮 জয়েন কুইজ", [
				`${tag} ${reason}`,
				"তবুও গ্রুপে স্বাগতম! 🎉 নিয়ম মেনে আড্ডা দাও।"
			]),
			mentions: [{ id: session.userID, tag }]
		}, session.threadID);
	} catch (_) {}
}

module.exports = {
	config: {
		name: "joinquiz",
		version: "1.0",
		author: "JABED",
		countDown: 3,
		role: 0,
		description: { en: "Math quiz for new members when they join" },
		category: "group",
		guide: {
			en: "   {pn} on: turn on join quiz (group admin only)"
				+ "\n   {pn} on kick: quiz + remove those who fail/time out"
				+ "\n   {pn} off: turn off"
				+ "\n   {pn} status: current setting"
		}
	},

	onStart: async function ({ args, message, event, api, threadsData, role }) {
		const { threadID, senderID } = event;
		const sub = (args[0] || "status").toLowerCase();
		const config = await getConfig(threadsData, threadID);

		if (sub === "status" || sub === "info") {
			return message.reply(box("🧮 জয়েন কুইজ", [
				`অবস্থা: ${config.enabled ? "✅ চালু" : "❌ বন্ধ"}`,
				`কিক মোড: ${config.kick ? "⚠️ চালু (ফেল করলে সরানো হবে)" : "বন্ধ (শুধু স্বাগতম)"}`,
				"চালু/বন্ধ শুধু গ্রুপ অ্যাডমিন করতে পারবেন।"
			]));
		}

		if (!["on", "off"].includes(sub))
			return message.reply(box("🧮 জয়েন কুইজ", [
				".joinquiz on • .joinquiz on kick",
				".joinquiz off • .joinquiz status"
			]));

		const admin = await isThreadAdmin({ api, threadsData, threadID, senderID, role });
		if (!admin)
			return message.reply(box("🧮 জয়েন কুইজ", ["⛔ শুধু গ্রুপ অ্যাডমিনই এই সেটিং বদলাতে পারবেন।"]));

		if (sub === "off") {
			await threadsData.set(threadID, { enabled: false, kick: false }, "data.joinquiz");
			return message.reply(box("🧮 জয়েন কুইজ", ["❌ জয়েন কুইজ বন্ধ করা হয়েছে।"]));
		}

		const kick = (args[1] || "").toLowerCase() === "kick";
		await threadsData.set(threadID, { enabled: true, kick }, "data.joinquiz");
		return message.reply(box("🧮 জয়েন কুইজ", [
			"✅ জয়েন কুইজ চালু হয়েছে!",
			"নতুন মেম্বার এলে ২ মিনিটের মধ্যে একটা অঙ্কের উত্তর দিতে হবে।",
			kick
				? "⚠️ কিক মোড চালু: ফেল/সময় শেষ হলে মেম্বারকে সরানো হবে (বটকে অ্যাডমিন হতে হবে)।"
				: "ফেল করলেও কাউকে সরানো হবে না, শুধু স্বাগতম জানানো হবে।"
		]));
	},

	onEvent: async function ({ event, api, threadsData, usersData }) {
		if (event.logMessageType !== "log:subscribe")
			return;
		const { threadID } = event;
		const config = await getConfig(threadsData, threadID);
		if (!config.enabled)
			return;
		let botID = "";
		try {
			botID = String(api.getCurrentUserID());
		} catch (_) {}
		const added = (event.logMessageData && event.logMessageData.addedParticipants) || [];
		for (const participant of added) {
			const userID = String(participant.userFbId || participant.id || "");
			if (!userID || userID === botID)
				continue;
			let name = participant.fullName || userID;
			if (!participant.fullName) {
				try {
					name = (await usersData.getName(userID)) || userID;
				} catch (_) {}
			}
			const question = makeQuestion();
			const key = `${threadID}:${userID}`;
			const old = sessions.get(key);
			if (old)
				clearTimeout(old.timer);
			const session = {
				threadID,
				userID,
				name,
				answer: question.answer,
				attempts: 0,
				kick: !!config.kick,
				timer: null
			};
			session.timer = setTimeout(() => {
				if (sessions.get(key) === session)
					failSession(api, key, session, "সময়ের মধ্যে উত্তর দিতে পারেনি। ⏰");
			}, TIME_LIMIT);
			sessions.set(key, session);
			const tag = `@${name}`;
			try {
				await api.sendMessage({
					body: box("🧮 জয়েন কুইজ", [
						`স্বাগতম ${tag}! 🎉`,
						"গ্রুপে ঢোকার আগে ছোট্ট একটা অঙ্কের উত্তর দাও:",
						"",
						`❓ ${question.text}`,
						"",
						"⏰ সময়: ২ মিনিট • সুযোগ: ৩ বার",
						"শুধু উত্তরটা সংখ্যায় লিখে পাঠাও।"
					]),
					mentions: [{ id: userID, tag }]
				}, threadID);
			} catch (_) {}
		}
	},

	onChat: async function ({ event, api }) {
		const { threadID, senderID, body } = event;
		if (!threadID || !senderID || !body)
			return;
		const key = `${threadID}:${senderID}`;
		const session = sessions.get(key);
		if (!session)
			return;
		const text = String(body).trim();
		if (!/^-?\d+$/.test(text))
			return;
		const value = parseInt(text, 10);
		const tag = `@${session.name}`;
		if (value === session.answer) {
			sessions.delete(key);
			clearTimeout(session.timer);
			try {
				await api.sendMessage({
					body: box("🧮 জয়েন কুইজ", [
						`✅ সঠিক উত্তর, ${tag}!`,
						"গ্রুপে স্বাগতম! 🎉 নিয়ম মেনে মজা করে আড্ডা দাও।"
					]),
					mentions: [{ id: session.userID, tag }]
				}, threadID);
			} catch (_) {}
			return;
		}
		session.attempts++;
		if (session.attempts >= 3) {
			await failSession(api, key, session, "৩ বার ভুল উত্তর দিয়েছে। ❌");
			return;
		}
		try {
			await api.sendMessage({
				body: box("🧮 জয়েন কুইজ", [
					`❌ ভুল উত্তর, ${tag}!`,
					`আর ${3 - session.attempts} বার সুযোগ আছে। আবার চেষ্টা করো।`
				]),
				mentions: [{ id: session.userID, tag }]
			}, threadID);
		} catch (_) {}
	}
};
