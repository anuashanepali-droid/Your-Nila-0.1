const { sendWithBanner, base, panel, roundRect, W, H } = require("./assets/gameBanner");
const { sendWithGif } = require("./assets/gifMaker");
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
		`💸 Borrowed: ${fmt(loan.amount)} coin`,
		`📈 Amount due with interest: ${fmt(due)} coin`,
		`📅 Due date: ${new Date(loan.due).toLocaleDateString("en-GB")}${overdue ? " ⚠️ Overdue!" : ""}`,
		"👉 To repay: .loan repay"
	];
}



const clamp01 = n => Math.max(0, Math.min(1, n));
const easeOut = t => 1 - Math.pow(1 - t, 3);

function sendGameGif(message, body, name, draw, overlay, callback, options) {
	return sendWithGif(message, body, name, (ctx, t, i) => {
		draw(ctx, { W, H, base, panel, roundRect }, t, i);
		if (overlay) overlay(ctx, t, i);
	}, 14, 90, callback, options, cb => sendWithBanner(message, body, name, (ctx, helpers) => draw(ctx, helpers, 1, 0), cb));
}

function coinsOverlay(ctx, t) {
	for (let k = 0; k < 16; k++) {
		const x = 90 + ((k * 127) % 820);
		const y = 130 + ((t * 520 + k * 83) % 420);
		const r = 15 + (k % 3) * 5;
		const squash = Math.max(0.25, Math.abs(Math.cos(t * Math.PI * 5 + k)));
		ctx.save();
		ctx.translate(x, y);
		ctx.scale(squash, 1);
		ctx.globalAlpha = 0.9;
		ctx.fillStyle = "#facc15";
		ctx.beginPath();
		ctx.arc(0, 0, r, 0, Math.PI * 2);
		ctx.fill();
		ctx.strokeStyle = "#b45309";
		ctx.lineWidth = 3;
		ctx.stroke();
		ctx.fillStyle = "#92400e";
		ctx.font = `bold ${r}px BanglaFont, Sans`;
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.fillText("$", 0, 1);
		ctx.restore();
	}
	ctx.globalAlpha = 1;
	ctx.textBaseline = "alphabetic";
}

function drawLoan(status, label, amount, lines, hint) {
	return (ctx, { W, base, panel, roundRect }, t = 1) => {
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
		ctx.fillText(`${fmt(Math.floor(amount * easeOut(t)))} coin`, 160, 412);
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
					return sendGameGif(message, frame("🏦 LOAN", [
						"✅ You have no loan.",
						`💳 Your max loan limit: ${fmt(loanLimit(user))} coin`,
						"📈 Interest: 10% per day · Term: 3 days",
						"👉 To borrow: .loan <amount>"
					]), "loan", drawLoan("NO LOAN", "MAX LOAN LIMIT", loanLimit(user), ["Interest: 10% per day", "Term: 3 days"], "Borrow: .loan <amount>"), coinsOverlay);
				return sendGameGif(message, frame("🏦 LOAN STATUS", statusLines(loan)), "loan", drawLoan(Date.now() > loan.due ? "OVERDUE" : "ACTIVE LOAN", "AMOUNT DUE", amountDue(loan), [`Borrowed: ${fmt(loan.amount)} coin`, `Due date: ${new Date(loan.due).toLocaleDateString("en-GB")}`], "Repay: .loan repay"), coinsOverlay);
			}

			if (sub === "repay") {
				if (!loan) return message.reply(frame("🏦 LOAN", ["✅ You have no loan, nothing to repay!"]));
				const due = amountDue(loan);
				let pay = args[1] ? Math.floor(Number(args[1])) : due;
				if (!Number.isFinite(pay) || pay <= 0)
					return message.reply(frame("🏦 LOAN", ["❌ Enter a valid amount. Example: .loan repay 5000"]));
				pay = Math.min(pay, due);
				if ((user.money || 0) < pay)
					return message.reply(frame("🏦 LOAN", [`❌ Not enough balance! You need to pay ${fmt(pay)} coin, you have ${fmt(user.money || 0)} coin.`]));
				const remaining = due - pay;
				user.data.loan = remaining > 0 ? { amount: remaining, takenAt: Date.now(), due: loan.due } : null;
				await usersData.set(senderID, { money: (user.money || 0) - pay, data: user.data });
				if (remaining > 0)
					return sendGameGif(message, frame("🏦 LOAN", [`✅ ${fmt(pay)} coin repaid.`, `📌 Remaining: ${fmt(remaining)} coin (interest keeps growing)`]), "loan", drawLoan("PARTLY REPAID", "REMAINING", remaining, [`Paid: ${fmt(pay)} coin`, `Balance: ${fmt((user.money || 0) - pay)} coin`], "Repay rest: .loan repay"), coinsOverlay, null, { api, unsend: true });
				return sendGameGif(message, frame("🏦 LOAN", [`🎉 Fully repaid ${fmt(pay)} coin!`, "✅ You are now debt free."]), "loan", drawLoan("LOAN CLEARED", "PAID IN FULL", pay, [`Balance: ${fmt((user.money || 0) - pay)} coin`, "You are debt free"], "Borrow again: .loan <amount>"), coinsOverlay, null, { api, unsend: true });
			}

			const amount = Math.floor(Number(args[0]));
			if (!Number.isFinite(amount) || amount <= 0)
				return message.reply(frame("🏦 LOAN", ["❌ Enter a valid amount.", "👉 Example: .loan 10000 · .loan status · .loan repay"]));
			if (loan) {
				const overdue = Date.now() > loan.due;
				return sendGameGif(message, frame("🏦 LOAN", [
					overdue ? "🚫 You have an overdue loan! Repay it first, then borrow again." : "⚠️ Your previous loan is still unpaid, repay it first.",
					...statusLines(loan)
				]), "loan", drawLoan(overdue ? "OVERDUE" : "ACTIVE LOAN", "AMOUNT DUE", amountDue(loan), [`Borrowed: ${fmt(loan.amount)} coin`, `Due date: ${new Date(loan.due).toLocaleDateString("en-GB")}`], "Repay first: .loan repay"), coinsOverlay);
			}
			const limit = loanLimit(user);
			if (amount > limit)
				return message.reply(frame("🏦 LOAN", [`❌ Your loan limit is ${fmt(limit)} coin (based on balance/level).`, "💡 Increase your balance and exp to raise your limit."]));
			user.data.loan = { amount, takenAt: Date.now(), due: Date.now() + 3 * DAY };
			await usersData.set(senderID, { money: (user.money || 0) + amount, data: user.data });
			return sendGameGif(message, frame("🏦 LOAN APPROVED!", [
				`💸 You received: ${fmt(amount)} coin`,
				`💰 Balance: ${fmt((user.money || 0) + amount)} coin`,
				"📈 Interest: 10% per day · Term: 3 days",
				"⚠️ Interest keeps growing if you are late!",
				"👉 To repay: .loan repay"
			]), "loan", drawLoan("LOAN APPROVED", "YOU RECEIVED", amount, [`Balance: ${fmt((user.money || 0) + amount)} coin`, "Interest: 10% per day"], "Repay in 3 days: .loan repay"), coinsOverlay, null, { api, unsend: true });
		} catch (e) {
			return message.reply("❌ Something went wrong, please try again.");
		}
	}
};
