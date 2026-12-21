const { sendWithBanner } = require("./assets/gameBanner");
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


function drawLoan(status, label, amount, lines, hint) {
	return (ctx, { W, base, panel, roundRect }) => {
		base(ctx, "LOAN BANK", status);
		ctx.save();
		ctx.shadowColor = "rgba(0,0,0,0.5)";
		ctx.shadowBlur = 28;
		const g = ctx.createLinearGradient(110, 170, 890, 470);
		g.addColorStop(0, "#4c1d95");
		g.addColorStop(0.55, "#7c3aed");
		g.addColorStop(1, "#db2777");
		ctx.fillStyle = g;
		roundRect(ctx, 110, 170, 780, 300, 34);
		ctx.fill();
		ctx.restore();
		ctx.strokeStyle = "rgba(255,255,255,0.65)";
		ctx.lineWidth = 3;
		roundRect(ctx, 110, 170, 780, 300, 34);
		ctx.stroke();
		ctx.save();
		roundRect(ctx, 110, 170, 780, 300, 34);
		ctx.clip();
		ctx.fillStyle = "rgba(255,255,255,0.10)";
		ctx.beginPath();
		ctx.arc(850, 180, 170, 0, Math.PI * 2);
		ctx.fill();
		ctx.beginPath();
		ctx.arc(120, 480, 140, 0, Math.PI * 2);
		ctx.fill();
		ctx.restore();
		ctx.textAlign = "left";
		ctx.fillStyle = "#ffffff";
		ctx.font = "bold 34px BanglaFont, Sans";
		ctx.fillText("YOUR NILA BANK", 160, 228);
		ctx.font = "bold 24px BanglaFont, Sans";
		const pillW = ctx.measureText(status).width + 44;
		ctx.fillStyle = "rgba(10,4,28,0.45)";
		roundRect(ctx, 840 - pillW, 196, pillW, 44, 22);
		ctx.fill();
		ctx.fillStyle = "#fde68a";
		ctx.textAlign = "center";
		ctx.fillText(status, 840 - pillW / 2, 227);
		ctx.fillStyle = "#f59e0b";
		roundRect(ctx, 160, 252, 74, 54, 10);
		ctx.fill();
		ctx.strokeStyle = "rgba(120,53,15,0.8)";
		ctx.lineWidth = 3;
		ctx.beginPath();
		ctx.moveTo(160, 279);
		ctx.lineTo(234, 279);
		ctx.moveTo(197, 252);
		ctx.lineTo(197, 306);
		ctx.stroke();
		ctx.textAlign = "left";
		ctx.fillStyle = "#e9d5ff";
		ctx.font = "bold 25px BanglaFont, Sans";
		ctx.fillText(label, 160, 348);
		ctx.fillStyle = "#ffffff";
		ctx.font = "bold 62px BanglaFont, Sans";
		ctx.fillText(`${fmt(amount)} coin`, 160, 412);
		ctx.font = "26px BanglaFont, Sans";
		ctx.fillStyle = "rgba(255,255,255,0.92)";
		lines.slice(0, 2).forEach((line, i) => ctx.fillText(line, 560, 382 + i * 38));
		ctx.textAlign = "center";
		ctx.font = "bold 27px BanglaFont, Sans";
		ctx.fillStyle = "#ffffff";
		ctx.fillText(hint || ".loan repay  \u2022  .loan status", W / 2, 530);
	};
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

	onStart: async function ({ message, event, args, usersData, api }) {
		try {
			const senderID = event.senderID;
			const user = await usersData.get(senderID);
			user.data = user.data || {};
			const loan = user.data.loan || null;
			const sub = (args[0] || "").toLowerCase();

			if (!sub || sub === "status") {
				if (!loan)
					return sendWithBanner(message, frame("🏦 LOAN", [
						"✅ তোমার কোনো ধার নেই।",
						`💳 তুমি সর্বোচ্চ ধার নিতে পারবে: ${fmt(loanLimit(user))} coin`,
						"📈 সুদ: প্রতিদিন 10% · মেয়াদ: 3 দিন",
						"👉 ধার নিতে: .loan <পরিমাণ>"
					]), "loan", drawLoan("NO LOAN", "MAX LOAN LIMIT", loanLimit(user), ["Interest: 10% per day", "Term: 3 days"], "Borrow: .loan <amount>"));
				return sendWithBanner(message, frame("🏦 LOAN STATUS", statusLines(loan)), "loan", drawLoan(Date.now() > loan.due ? "OVERDUE" : "ACTIVE LOAN", "AMOUNT DUE", amountDue(loan), [`Borrowed: ${fmt(loan.amount)} coin`, `Due date: ${new Date(loan.due).toLocaleDateString("en-GB")}`], "Repay: .loan repay"));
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
					return sendWithBanner(message, frame("🏦 LOAN", [`✅ ${fmt(pay)} coin শোধ হলো।`, `📌 বাকি আছে: ${fmt(remaining)} coin (সুদ চলতেই থাকবে)`]), "loan", drawLoan("PARTLY REPAID", "REMAINING", remaining, [`Paid: ${fmt(pay)} coin`, `Balance: ${fmt((user.money || 0) - pay)} coin`], "Repay rest: .loan repay"), null, { api, unsend: true });
				return sendWithBanner(message, frame("🏦 LOAN", [`🎉 পুরো ${fmt(pay)} coin শোধ হয়ে গেছে!`, "✅ এখন তুমি ধারমুক্ত।"]), "loan", drawLoan("LOAN CLEARED", "PAID IN FULL", pay, [`Balance: ${fmt((user.money || 0) - pay)} coin`, "You are debt free"], "Borrow again: .loan <amount>"), null, { api, unsend: true });
			}

			const amount = Math.floor(Number(args[0]));
			if (!Number.isFinite(amount) || amount <= 0)
				return message.reply(frame("🏦 LOAN", ["❌ সঠিক পরিমাণ দাও।", "👉 উদাহরণ: .loan 10000 · .loan status · .loan repay"]));
			if (loan) {
				const overdue = Date.now() > loan.due;
				return sendWithBanner(message, frame("🏦 LOAN", [
					overdue ? "🚫 মেয়াদ শেষ হওয়া ধার আছে! আগে শোধ করো, তারপর নতুন ধার।" : "⚠️ তোমার আগের ধার এখনো বাকি আছে, আগে সেটা শোধ করো।",
					...statusLines(loan)
				]), "loan", drawLoan(overdue ? "OVERDUE" : "ACTIVE LOAN", "AMOUNT DUE", amountDue(loan), [`Borrowed: ${fmt(loan.amount)} coin`, `Due date: ${new Date(loan.due).toLocaleDateString("en-GB")}`], "Repay first: .loan repay"));
			}
			const limit = loanLimit(user);
			if (amount > limit)
				return message.reply(frame("🏦 LOAN", [`❌ তোমার ধারের সীমা ${fmt(limit)} coin (ব্যালেন্স/লেভেল অনুযায়ী)।`, "💡 ব্যালেন্স আর exp বাড়ালে সীমা বাড়বে।"]));
			user.data.loan = { amount, takenAt: Date.now(), due: Date.now() + 3 * DAY };
			await usersData.set(senderID, { money: (user.money || 0) + amount, data: user.data });
			return sendWithBanner(message, frame("🏦 LOAN মঞ্জুর!", [
				`💸 পেলে: ${fmt(amount)} coin`,
				`💰 ব্যালেন্স: ${fmt((user.money || 0) + amount)} coin`,
				"📈 সুদ: প্রতিদিন 10% · মেয়াদ: 3 দিন",
				"⚠️ দেরি করলে সুদ বাড়তেই থাকবে!",
				"👉 শোধ করতে: .loan repay"
			]), "loan", drawLoan("LOAN APPROVED", "YOU RECEIVED", amount, [`Balance: ${fmt((user.money || 0) + amount)} coin`, "Interest: 10% per day"], "Repay in 3 days: .loan repay"), null, { api, unsend: true });
		} catch (e) {
			return message.reply("❌ কিছু একটা ভুল হলো, আবার চেষ্টা করো।");
		}
	}
};
