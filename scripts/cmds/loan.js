const DAY = 24 * 60 * 60 * 1000;
const INTEREST_PER_DAY = 0.10;

const fmt = n => Math.floor(n).toLocaleString("en-US");
const frame = (title, lines) => `╭─「 ${title} 」\n${lines.map(l => `│ ${l}`).join("\n")}\n╰───────────✦`;

function loanLimit(user) {
	const level = Math.max(1, Math.floor(Math.sqrt((user.exp || 0) / 100)) + 1);
	return Math.min(50000000, 5000 + level * 5000 + Math.floor((user.money || 0) * 0.5));
}

function amountDue(loan) {
	const days = Math.max(0, Math.floor((Date.now() - loan.takenAt) / DAY));
	return Math.ceil(loan.amount * Math.pow(1 + INTEREST_PER_DAY, days));
}

function statusLines(loan) {
	const due = amountDue(loan);
	const overdue = Date.now() > loan.due;
	return [
		`💸 ধার নিয়েছিলে: ${fmt(loan.amount)} coin`,
		`📈 সুদসহ এখন দিতে হবে: ${fmt(due)} coin`,
		`📅 শেষ তারিখ: ${new Date(loan.due).toLocaleDateString("en-GB")}${overdue ? " ⚠️ মেয়াদ শেষ!" : ""}`,
		"👉 শোধ করতে: .loan repay"
	];
}

module.exports = {
	config: {
		name: "loan",
		version: "1.0",
		author: "JABED",
		countDown: 3,
		role: 0,
		description: { en: "Borrow coins with 10% daily interest and repay later" },
		category: "game",
		guide: { en: "   {pn} <amount>: Borrow coins\n   {pn} repay [amount]: Repay loan\n   {pn} status: View your loan" }
	},

	onStart: async function ({ message, event, args, usersData }) {
		try {
			const senderID = event.senderID;
			const user = await usersData.get(senderID);
			user.data = user.data || {};
			const loan = user.data.loan || null;
			const sub = (args[0] || "").toLowerCase();

			if (!sub || sub === "status") {
				if (!loan)
					return message.reply(frame("🏦 LOAN", [
						"✅ তোমার কোনো ধার নেই।",
						`💳 তুমি সর্বোচ্চ ধার নিতে পারবে: ${fmt(loanLimit(user))} coin`,
						"📈 সুদ: প্রতিদিন 10% · মেয়াদ: 3 দিন",
						"👉 ধার নিতে: .loan <পরিমাণ>"
					]));
				return message.reply(frame("🏦 LOAN STATUS", statusLines(loan)));
			}

			if (sub === "repay") {
				if (!loan) return message.reply(frame("🏦 LOAN", ["✅ তোমার কোনো ধার নেই, শোধ করার কিছু নেই!"]));
				const due = amountDue(loan);
				let pay = args[1] ? Math.floor(Number(args[1])) : due;
				if (!Number.isFinite(pay) || pay <= 0)
					return message.reply(frame("🏦 LOAN", ["❌ সঠিক পরিমাণ দাও। উদাহরণ: .loan repay 5000"]));
				pay = Math.min(pay, due);
				if ((user.money || 0) < pay)
					return message.reply(frame("🏦 LOAN", [`❌ ব্যালেন্স কম! দিতে হবে ${fmt(pay)} coin, তোমার আছে ${fmt(user.money || 0)} coin।`]));
				const remaining = due - pay;
				user.data.loan = remaining > 0 ? { amount: remaining, takenAt: Date.now(), due: loan.due } : null;
				await usersData.set(senderID, { money: (user.money || 0) - pay, data: user.data });
				if (remaining > 0)
					return message.reply(frame("🏦 LOAN", [`✅ ${fmt(pay)} coin শোধ হলো।`, `📌 বাকি আছে: ${fmt(remaining)} coin (সুদ চলতেই থাকবে)`]));
				return message.reply(frame("🏦 LOAN", [`🎉 পুরো ${fmt(pay)} coin শোধ হয়ে গেছে!`, "✅ এখন তুমি ধারমুক্ত।"]));
			}

			const amount = Math.floor(Number(args[0]));
			if (!Number.isFinite(amount) || amount <= 0)
				return message.reply(frame("🏦 LOAN", ["❌ সঠিক পরিমাণ দাও।", "👉 উদাহরণ: .loan 10000 · .loan status · .loan repay"]));
			if (loan) {
				const overdue = Date.now() > loan.due;
				return message.reply(frame("🏦 LOAN", [
					overdue ? "🚫 মেয়াদ শেষ হওয়া ধার আছে! আগে শোধ করো, তারপর নতুন ধার।" : "⚠️ তোমার আগের ধার এখনো বাকি আছে, আগে সেটা শোধ করো।",
					...statusLines(loan)
				]));
			}
			const limit = loanLimit(user);
			if (amount > limit)
				return message.reply(frame("🏦 LOAN", [`❌ তোমার ধারের সীমা ${fmt(limit)} coin (ব্যালেন্স/লেভেল অনুযায়ী)।`, "💡 ব্যালেন্স আর exp বাড়ালে সীমা বাড়বে।"]));
			user.data.loan = { amount, takenAt: Date.now(), due: Date.now() + 3 * DAY };
			await usersData.set(senderID, { money: (user.money || 0) + amount, data: user.data });
			return message.reply(frame("🏦 LOAN মঞ্জুর!", [
				`💸 পেলে: ${fmt(amount)} coin`,
				`💰 ব্যালেন্স: ${fmt((user.money || 0) + amount)} coin`,
				"📈 সুদ: প্রতিদিন 10% · মেয়াদ: 3 দিন",
				"⚠️ দেরি করলে সুদ বাড়তেই থাকবে!",
				"👉 শোধ করতে: .loan repay"
			]));
		} catch (e) {
			return message.reply("❌ কিছু একটা ভুল হলো, আবার চেষ্টা করো।");
		}
	}
};
