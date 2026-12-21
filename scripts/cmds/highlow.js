const { sendWithBanner, base, panel, roundRect, W, H } = require("./assets/gameBanner");
const { sendWithGif } = require("./assets/gifMaker");
const MIN_BET = 100;
const MAX_BET = 10000000;
const sessions = new Map();

const fmt = n => Math.floor(n).toLocaleString("en-US");
const frame = (title, lines) => `╭─「 ${title} 」\n${lines.map(l => `│ ${l}`).join("\n")}\n╰───────────✦`;
const roll = () => Math.floor(Math.random() * 100) + 1;

async function changeMoney(usersData, uid, delta) {
	const user = await usersData.get(uid);
	const money = Math.max(0, (user.money || 0) + delta);
	await usersData.set(uid, { money });
	return money;
}

function stepMultiplier(current, guess) {
	const winChance = guess === "high" ? (100 - current) / 100 : (current - 1) / 100;
	if (winChance <= 0) return 0;
	return Math.max(1.05, Math.floor((0.95 / winChance) * 100) / 100);
}


function drawHighLow(game, status, shown, cash) {
	return (ctx, { W, base, panel, roundRect }) => {
		base(ctx, "HIGH - LOW", status);
		const arrow = (x, up, label, color) => {
			ctx.fillStyle = color;
			ctx.beginPath();
			if (up) {
				ctx.moveTo(x, 225);
				ctx.lineTo(x + 55, 300);
				ctx.lineTo(x + 22, 300);
				ctx.lineTo(x + 22, 365);
				ctx.lineTo(x - 22, 365);
				ctx.lineTo(x - 22, 300);
				ctx.lineTo(x - 55, 300);
			} else {
				ctx.moveTo(x, 365);
				ctx.lineTo(x + 55, 290);
				ctx.lineTo(x + 22, 290);
				ctx.lineTo(x + 22, 225);
				ctx.lineTo(x - 22, 225);
				ctx.lineTo(x - 22, 290);
				ctx.lineTo(x - 55, 290);
			}
			ctx.closePath();
			ctx.fill();
			ctx.textAlign = "center";
			ctx.font = "bold 34px BanglaFont, Sans";
			ctx.fillText(label, x, 415);
		};
		arrow(185, false, "LOW", "#22d3ee");
		arrow(815, true, "HIGH", "#4ade80");
		ctx.save();
		ctx.shadowColor = "rgba(219,39,119,0.9)";
		ctx.shadowBlur = 35;
		const g = ctx.createRadialGradient(465, 260, 20, 500, 300, 115);
		g.addColorStop(0, "#a855f7");
		g.addColorStop(1, "#db2777");
		ctx.fillStyle = g;
		ctx.beginPath();
		ctx.arc(500, 300, 108, 0, Math.PI * 2);
		ctx.fill();
		ctx.restore();
		ctx.strokeStyle = "rgba(255,255,255,0.85)";
		ctx.lineWidth = 4;
		ctx.beginPath();
		ctx.arc(500, 300, 108, 0, Math.PI * 2);
		ctx.stroke();
		ctx.textAlign = "center";
		ctx.fillStyle = "#ffffff";
		ctx.font = "bold 105px BanglaFont, Sans";
		ctx.fillText(String(shown), 500, 340);
		const stats = [
			["STREAK", String(game.streak)],
			["MULTIPLIER", `${game.multi.toFixed(2)}x`],
			["CASHOUT", `${fmt(cash === undefined ? game.bet * game.multi : cash)} coin`]
		];
		stats.forEach(([label, value], i) => {
			const x = 70 + i * 295;
			panel(ctx, x, 445, 270, 82);
			ctx.fillStyle = "#e9d5ff";
			ctx.font = "bold 22px BanglaFont, Sans";
			ctx.fillText(label, x + 135, 478);
			ctx.fillStyle = "#ffffff";
			ctx.font = "bold 34px BanglaFont, Sans";
			ctx.fillText(value, x + 135, 516);
		});
		ctx.fillStyle = "rgba(255,255,255,0.9)";
		ctx.font = "bold 25px BanglaFont, Sans";
		ctx.fillText(`Bet: ${fmt(game.bet)} coin`, W / 2, 562);
	};
}


const clamp01 = n => Math.max(0, Math.min(1, n));
const easeOut = t => 1 - Math.pow(1 - t, 3);

function sendGameGif(message, body, name, draw, overlay, callback, options) {
	return sendWithGif(message, body, name, (ctx, t, i) => {
		draw(ctx, { W, H, base, panel, roundRect }, t, i);
		if (overlay) overlay(ctx, t, i);
	}, 14, 90, callback, options, cb => sendWithBanner(message, body, name, (ctx, helpers) => draw(ctx, helpers, 1, 0), cb));
}

function rollingOverlay(shown) {
	return (ctx, t, i) => {
		const settled = t >= 1;
		const value = settled ? shown : 1 + ((i * 53 + 17) % 100);
		const bounce = settled ? 0 : Math.sin(t * Math.PI * 6) * 7 * (1 - t);
		ctx.save();
		ctx.shadowColor = "rgba(219,39,119,0.9)";
		ctx.shadowBlur = 35;
		const g = ctx.createRadialGradient(465, 260 + bounce, 20, 500, 300 + bounce, 115);
		g.addColorStop(0, "#a855f7");
		g.addColorStop(1, "#db2777");
		ctx.fillStyle = g;
		ctx.beginPath();
		ctx.arc(500, 300 + bounce, 108, 0, Math.PI * 2);
		ctx.fill();
		ctx.restore();
		ctx.strokeStyle = "rgba(255,255,255,0.85)";
		ctx.lineWidth = 4;
		ctx.beginPath();
		ctx.arc(500, 300 + bounce, 108, 0, Math.PI * 2);
		ctx.stroke();
		ctx.textAlign = "center";
		ctx.fillStyle = "#ffffff";
		ctx.font = "bold 105px BanglaFont, Sans";
		ctx.fillText(String(value), 500, 340 + bounce);
		ctx.font = "bold 30px BanglaFont, Sans";
		ctx.fillStyle = "#22d3ee";
		ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(t * Math.PI * 3));
		ctx.fillText("\u25bc LOW", 185, 452);
		ctx.fillStyle = "#4ade80";
		ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.cos(t * Math.PI * 3));
		ctx.fillText("HIGH \u25b2", 815, 452);
		ctx.globalAlpha = 1;
	};
}

async function sendBoard(message, commandName, game, extra) {
	return sendGameGif(message, frame("🔢 HIGH-LOW", [
		`🎰 বাজি: ${fmt(game.bet)} coin`,
		`🔥 স্ট্রিক: ${game.streak} · মাল্টিপ্লায়ার: ${game.multi.toFixed(2)}x`,
		`💵 এখন cashout করলে: ${fmt(game.bet * game.multi)} coin`,
		"─────────",
		`🎲 বর্তমান সংখ্যা: ${game.current}`,
		...(extra || []),
		"👉 reply দাও: high (বেশি) / low (কম) / cashout"
	]), "highlow", drawHighLow(game, "HIGH OR LOW?", game.current), rollingOverlay(game.current), (err, info) => {
		if (err || !info) return;
		global.GoatBot.onReply.set(info.messageID, { commandName, messageID: info.messageID, author: game.author });
	});
}

module.exports = {
	config: {
		name: "highlow",
		version: "1.0",
		author: "JABED",
		countDown: 3,
		role: 0,
		description: { en: "Guess if the next number is higher or lower, build a streak" },
		category: "game",
		guide: { en: "   {pn} <bet>: Start, then reply high / low / cashout" }
	},

	onStart: async function ({ message, event, args, usersData, commandName }) {
		try {
			const senderID = event.senderID;
			if (sessions.has(senderID))
				return message.reply(frame("🔢 HIGH-LOW", ["⚠️ তোমার একটা খেলা ইতিমধ্যে চলছে!", "👉 ওই মেসেজে reply দাও: high / low / cashout"]));
			const bet = Math.floor(Number(args[0]));
			if (!args[0] || !Number.isFinite(bet) || bet < MIN_BET || bet > MAX_BET)
				return message.reply(frame("🔢 HIGH-LOW", [`❌ বাজি ${fmt(MIN_BET)} – ${fmt(MAX_BET)} coin এর মধ্যে দাও।`, "👉 উদাহরণ: .highlow 1000"]));
			const user = await usersData.get(senderID);
			if ((user.money || 0) < bet)
				return message.reply(frame("🔢 HIGH-LOW", [`❌ ব্যালেন্স কম! তোমার আছে ${fmt(user.money || 0)} coin।`]));
			await changeMoney(usersData, senderID, -bet);
			const game = { author: senderID, bet, current: roll(), streak: 0, multi: 1 };
			sessions.set(senderID, game);
			return sendBoard(message, commandName, game, ["🤔 পরের সংখ্যাটা কি এর চেয়ে বেশি হবে, নাকি কম?"]);
		} catch (e) {
			return message.reply("❌ কিছু একটা ভুল হলো, আবার চেষ্টা করো।");
		}
	},

	onReply: async function ({ message, event, usersData, commandName, api }) {
		try {
			const game = sessions.get(event.senderID);
			if (!game) return;
			const text = (event.body || "").trim().toLowerCase();
			if (["cashout", "cash", "out"].includes(text)) {
				sessions.delete(event.senderID);
				const payout = Math.floor(game.bet * game.multi);
				const balance = await changeMoney(usersData, event.senderID, payout);
				return sendGameGif(message, frame("💸 CASHOUT সফল!", [
					`🔥 স্ট্রিক: ${game.streak} · মাল্টিপ্লায়ার: ${game.multi.toFixed(2)}x`,
					`🎉 পেলে: ${fmt(payout)} coin`,
					`💰 ব্যালেন্স: ${fmt(balance)} coin`
				]), "highlow", drawHighLow(game, "CASHOUT!", game.current, payout), rollingOverlay(game.current), null, { api, unsend: true });
			}
			if (!["high", "low", "h", "l"].includes(text))
				return message.reply("👉 high / low / cashout — এর একটা লিখে reply দাও।");
			const guess = text === "h" ? "high" : text === "l" ? "low" : text;
			const step = stepMultiplier(game.current, guess);
			if (step === 0)
				return message.reply(`⚠️ ${game.current} এর ${guess === "high" ? "বেশি" : "কম"} হওয়া অসম্ভব! অন্য দিকে বাজি ধরো অথবা cashout করো।`);
			const next = roll();
			const won = guess === "high" ? next > game.current : next < game.current;
			if (!won) {
				sessions.delete(event.senderID);
				const reason = next === game.current ? "একই সংখ্যা এসেছে!" : "ভুল অনুমান!";
				return sendGameGif(message, frame("💥 HIGH-LOW শেষ!", [
					`🎲 ${game.current} → ${next} · ${reason}`,
					`😢 হারলে ${fmt(game.bet)} coin (স্ট্রিক ছিল ${game.streak})।`
				]), "highlow", drawHighLow(game, `${game.current}  ->  ${next}`, next, 0), rollingOverlay(next), null, { api, unsend: true });
			}
			game.streak++;
			game.multi = Math.floor(game.multi * step * 100) / 100;
			game.current = next;
			return sendBoard(message, commandName, game, [`✅ ঠিক! সংখ্যা হলো ${next} (+${step.toFixed(2)}x)`]);
		} catch (e) {
			return message.reply("❌ কিছু একটা ভুল হলো, আবার চেষ্টা করো।");
		}
	}
};
