const { sendWithBanner, base, panel, roundRect } = require("./assets/gameBanner");
const { sendWithGif } = require("./assets/gifMaker");
const MIN_BET = 100;
const MAX_BET = 10000000;
const GROWTH_PER_SEC = 0.35;
const sessions = new Map();

const fmt = n => Math.floor(n).toLocaleString("en-US");
const frame = (title, lines) => `╭─「 ${title} 」\n${lines.map(l => `│ ${l}`).join("\n")}\n╰───────────✦`;

async function changeMoney(usersData, uid, delta) {
	const user = await usersData.get(uid);
	const money = Math.max(0, (user.money || 0) + delta);
	await usersData.set(uid, { money });
	return money;
}

function crashPoint() {
	const r = Math.random();
	if (r < 0.04) return 1.0;
	return Math.max(1.01, Math.floor((0.96 / (1 - r)) * 100) / 100);
}

const multiplierAt = game => Math.exp(GROWTH_PER_SEC * ((Date.now() - game.startedAt) / 1000));


function drawCrash(bet, multi, state, extra) {
	return (ctx, { W, base, panel, roundRect }) => {
		const color = state === "crash" ? "#f87171" : state === "cashout" ? "#4ade80" : "#22d3ee";
		base(ctx, "CRASH", state === "crash" ? "CRASHED!" : state === "cashout" ? "CASHOUT!" : "Multiplier rising... reply cashout");
		const fracs = [0, 0.38, 0.7, 1];
		const heights = state === "start" ? [0.06, 0.36, 0.66, 0.92] : fracs;
		const labels = state === "start" ? ["1.00x", "...", "...", "?"] : fracs.map(f => `${Math.exp(Math.log(Math.max(multi, 1)) * f).toFixed(2)}x`);
		const captions = ["LAUNCH", "RISING", "RISING", state === "crash" ? "CRASH!" : state === "cashout" ? "CASHOUT!" : "YOUR MOVE"];
		fracs.forEach((frac, i) => {
			const x = 45 + i * 232;
			const y = 160;
			panel(ctx, x, y, 212, 300);
			ctx.textAlign = "left";
			ctx.fillStyle = "rgba(233,213,255,0.75)";
			ctx.font = "bold 20px BanglaFont, Sans";
			ctx.fillText(`0${i + 1}`, x + 16, y + 32);
			ctx.textAlign = "center";
			ctx.fillStyle = i === 3 ? color : "#ffffff";
			ctx.font = "bold 36px BanglaFont, Sans";
			if (i === 3) {
				ctx.shadowColor = color;
				ctx.shadowBlur = 18;
			}
			ctx.fillText(labels[i], x + 106, y + 58);
			ctx.shadowBlur = 0;
			const gx = x + 24, gw = 150, gy = y + 82, gh = 158;
			ctx.strokeStyle = "rgba(255,255,255,0.16)";
			ctx.lineWidth = 1;
			for (let g = 0; g <= 2; g++) {
				ctx.beginPath();
				ctx.moveTo(gx, gy + (gh / 2) * g);
				ctx.lineTo(gx + gw + 14, gy + (gh / 2) * g);
				ctx.stroke();
			}
			const pts = [];
			for (let s = 0; s <= 20; s++) {
				const t = s / 20;
				pts.push([gx + (gw - 6) * t, gy + gh - heights[i] * Math.pow(t, 1.7) * gh]);
			}
			ctx.beginPath();
			pts.forEach(([px, py], j) => j ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
			ctx.lineTo(gx + gw - 6, gy + gh);
			ctx.lineTo(gx, gy + gh);
			ctx.closePath();
			ctx.fillStyle = state === "crash" && i === 3 ? "rgba(248,113,113,0.22)" : "rgba(74,222,128,0.16)";
			ctx.fill();
			ctx.beginPath();
			pts.forEach(([px, py], j) => j ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
			ctx.strokeStyle = i === 3 ? color : "#e9b8ff";
			ctx.lineWidth = 5;
			ctx.lineJoin = "round";
			ctx.stroke();
			const [ex, ey] = pts[pts.length - 1];
			if (state === "crash" && i === 3) {
				ctx.save();
				ctx.translate(ex, ey);
				for (let k = 0; k < 12; k++) {
					ctx.rotate(Math.PI / 6);
					ctx.fillStyle = k % 2 ? "#f97316" : "#ef4444";
					ctx.beginPath();
					ctx.moveTo(0, -7);
					ctx.lineTo(9, 0);
					ctx.lineTo(0, 42);
					ctx.lineTo(-9, 0);
					ctx.closePath();
					ctx.fill();
				}
				ctx.fillStyle = "#fde68a";
				ctx.beginPath();
				ctx.arc(0, 0, 17, 0, Math.PI * 2);
				ctx.fill();
				ctx.restore();
			} else {
				ctx.save();
				ctx.translate(ex, ey);
				ctx.rotate(-0.25 - heights[i] * 0.45);
				ctx.scale(0.78, 0.78);
				ctx.fillStyle = "#f97316";
				ctx.beginPath();
				ctx.moveTo(-32, -8);
				ctx.lineTo(-58, 0);
				ctx.lineTo(-32, 8);
				ctx.closePath();
				ctx.fill();
				ctx.fillStyle = "#db2777";
				ctx.beginPath();
				ctx.moveTo(-24, -13);
				ctx.lineTo(-41, -28);
				ctx.lineTo(-11, -15);
				ctx.closePath();
				ctx.moveTo(-24, 13);
				ctx.lineTo(-41, 28);
				ctx.lineTo(-11, 15);
				ctx.closePath();
				ctx.fill();
				ctx.fillStyle = "#ffffff";
				ctx.beginPath();
				ctx.ellipse(0, 0, 40, 16, 0, 0, Math.PI * 2);
				ctx.fill();
				ctx.fillStyle = "#7c3aed";
				ctx.beginPath();
				ctx.moveTo(22, -12);
				ctx.lineTo(50, 0);
				ctx.lineTo(22, 12);
				ctx.closePath();
				ctx.fill();
				ctx.fillStyle = "#22d3ee";
				ctx.beginPath();
				ctx.arc(5, 0, 8, 0, Math.PI * 2);
				ctx.fill();
				ctx.restore();
			}
			ctx.textAlign = "center";
			ctx.fillStyle = i === 3 ? color : "#e9d5ff";
			ctx.font = "bold 23px BanglaFont, Sans";
			ctx.fillText(captions[i], x + 106, y + 278);
			if (i < 3) {
				ctx.fillStyle = "#f0abfc";
				ctx.font = "bold 30px BanglaFont, Sans";
				ctx.fillText(">", x + 222, y + 158);
			}
		});
		ctx.textAlign = "center";
		ctx.fillStyle = "#ffffff";
		ctx.font = "bold 34px BanglaFont, Sans";
		ctx.fillText(state === "start" ? `Bet: ${fmt(bet)} coin  \u2022  ${extra}` : `${multi.toFixed(2)}x  \u2022  Bet: ${fmt(bet)} coin  \u2022  ${extra}`, W / 2, 528);
	};
}

function drawCrashGif(bet, multi, state, extra) {
	return (ctx, t) => {
		const color = state === "crash" ? "#f87171" : state === "cashout" ? "#4ade80" : "#22d3ee";
		const target = state === "start" ? 3 : Math.max(multi, 1.01);
		const cur = Math.exp(Math.log(target) * t);
		base(ctx, "CRASH", state === "crash" ? "CRASHED!" : state === "cashout" ? "CASHOUT!" : "Multiplier rising... reply cashout");
		panel(ctx, 90, 160, 820, 300);
		const gx = 150, gy = 190, gw = 700, gh = 230;
		ctx.strokeStyle = "rgba(255,255,255,0.16)";
		ctx.lineWidth = 1;
		for (let g = 0; g <= 3; g++) {
			ctx.beginPath();
			ctx.moveTo(gx, gy + (gh / 3) * g);
			ctx.lineTo(gx + gw, gy + (gh / 3) * g);
			ctx.stroke();
		}
		const pts = [];
		const steps = Math.max(2, Math.floor(40 * t));
		for (let i = 0; i <= steps; i++) {
			const u = (i / 40) * t;
			pts.push([gx + gw * u, gy + gh - Math.pow(u, 1.7) * gh * 0.92]);
		}
		ctx.beginPath();
		pts.forEach(([px, py], j) => j ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
		ctx.strokeStyle = color;
		ctx.lineWidth = 7;
		ctx.lineJoin = "round";
		ctx.shadowColor = color;
		ctx.shadowBlur = 16;
		ctx.stroke();
		ctx.shadowBlur = 0;
		const [ex, ey] = pts[pts.length - 1];
		ctx.save();
		ctx.translate(ex, ey);
		if (state === "crash" && t > 0.92) {
			for (let k = 0; k < 12; k++) {
				ctx.rotate(Math.PI / 6);
				ctx.fillStyle = k % 2 ? "#f97316" : "#ef4444";
				ctx.beginPath();
				ctx.moveTo(0, -10);
				ctx.lineTo(13, 0);
				ctx.lineTo(0, 58);
				ctx.lineTo(-13, 0);
				ctx.closePath();
				ctx.fill();
			}
			ctx.fillStyle = "#fde68a";
			ctx.beginPath();
			ctx.arc(0, 0, 24, 0, Math.PI * 2);
			ctx.fill();
		} else {
			ctx.rotate(-0.25 - t * 0.45);
			ctx.fillStyle = "#f97316";
			ctx.beginPath();
			ctx.moveTo(-38, -10);
			ctx.lineTo(-72 - Math.sin(t * 40) * 10, 0);
			ctx.lineTo(-38, 10);
			ctx.closePath();
			ctx.fill();
			ctx.fillStyle = "#db2777";
			ctx.beginPath();
			ctx.moveTo(-28, -15);
			ctx.lineTo(-50, -34);
			ctx.lineTo(-12, -17);
			ctx.closePath();
			ctx.moveTo(-28, 15);
			ctx.lineTo(-50, 34);
			ctx.lineTo(-12, 17);
			ctx.closePath();
			ctx.fill();
			ctx.fillStyle = "#ffffff";
			ctx.beginPath();
			ctx.ellipse(0, 0, 48, 19, 0, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = "#7c3aed";
			ctx.beginPath();
			ctx.moveTo(27, -14);
			ctx.lineTo(60, 0);
			ctx.lineTo(27, 14);
			ctx.closePath();
			ctx.fill();
			ctx.fillStyle = "#22d3ee";
			ctx.beginPath();
			ctx.arc(6, 0, 10, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.restore();
		ctx.textAlign = "center";
		ctx.fillStyle = color;
		ctx.font = "bold 64px BanglaFont, Sans";
		ctx.shadowColor = color;
		ctx.shadowBlur = 20;
		ctx.fillText(`${cur.toFixed(2)}x`, 500, 240);
		ctx.shadowBlur = 0;
		ctx.fillStyle = "#ffffff";
		ctx.font = "bold 34px BanglaFont, Sans";
		ctx.fillText(`Bet: ${fmt(bet)} coin  \u2022  ${extra}`, 500, 528);
	};
}

module.exports = {
	config: {
		name: "crashgame",
		version: "1.0",
		author: "JABED",
		countDown: 3,
		role: 0,
		description: { en: "Crash game: cash out before the multiplier crashes" },
		category: "game",
		guide: { en: "   {pn} <bet>: Start, then reply cashout before it crashes" }
	},

	onStart: async function ({ message, event, args, usersData, commandName, api }) {
		try {
			const senderID = event.senderID;
			if (sessions.has(senderID))
				return message.reply(frame("🚀 CRASH", ["⚠️ You already have a game in progress!", "👉 Quickly reply with cashout!"]));
			const bet = Math.floor(Number(args[0]));
			if (!args[0] || !Number.isFinite(bet) || bet < MIN_BET || bet > MAX_BET)
				return message.reply(frame("🚀 CRASH", [`❌ Bet must be between ${fmt(MIN_BET)} and ${fmt(MAX_BET)} coin.`, "👉 Example: .crashgame 1000"]));
			const user = await usersData.get(senderID);
			if ((user.money || 0) < bet)
				return message.reply(frame("🚀 CRASH", [`❌ Not enough balance! You have ${fmt(user.money || 0)} coin.`]));
			await changeMoney(usersData, senderID, -bet);
			const game = { author: senderID, bet, crash: crashPoint(), startedAt: Date.now(), done: false };
			sessions.set(senderID, game);
			const crashInMs = (Math.log(game.crash) / GROWTH_PER_SEC) * 1000;
			game.timer = setTimeout(async () => {
				if (game.done) return;
				game.done = true;
				sessions.delete(senderID);
				try {
					await sendWithGif(message, frame("💥 CRASH!", [
						`📉 Crashed at ${game.crash.toFixed(2)}x!`,
						`😢 You lost ${fmt(game.bet)} coin.`,
						"👉 Cash out a little earlier next time!"
					]), "crashgame", drawCrashGif(game.bet, game.crash, "crash", `Lost ${fmt(game.bet)} coin`), 14, 90, null, { api, unsend: true });
				} catch (e) {}
			}, Math.max(300, crashInMs));
			return sendWithGif(message, frame("🚀 CRASH STARTED!", [
				`🎰 Bet: ${fmt(bet)} coin`,
				"📈 Multiplier rising... 1.00x ⬆️",
				"💥 It can crash at any moment!",
				"👉 Reply to this message with cashout to collect your winnings.",
				"⏱️ The longer you wait, the bigger the profit — and the bigger the risk!"
			]), "crashgame", drawCrashGif(bet, 1, "start", "Reply: cashout"), 14, 90, (err, info) => {
				if (err || !info) return;
				global.GoatBot.onReply.set(info.messageID, { commandName, messageID: info.messageID, author: senderID });
			});
		} catch (e) {
			return message.reply("❌ Something went wrong, please try again.");
		}
	},

	onReply: async function ({ message, event, usersData, api }) {
		try {
			const game = sessions.get(event.senderID);
			if (!game || game.done) return;
			const text = (event.body || "").trim().toLowerCase();
			if (!["cashout", "cash", "out"].includes(text))
				return message.reply("👉 Reply with cashout, or it will crash!");
			const multi = multiplierAt(game);
			game.done = true;
			clearTimeout(game.timer);
			sessions.delete(event.senderID);
			if (multi >= game.crash)
				return sendWithGif(message, frame("💥 CRASH!", [`📉 Crashed at ${game.crash.toFixed(2)}x!`, `😢 A little too late — you lost ${fmt(game.bet)} coin.`]), "crashgame", drawCrashGif(game.bet, game.crash, "crash", `Lost ${fmt(game.bet)} coin`), 14, 90, null, { api, unsend: true });
			const payout = Math.floor(game.bet * multi);
			const balance = await changeMoney(usersData, event.senderID, payout);
			return sendWithGif(message, frame("💸 CASHOUT SUCCESSFUL!", [
				`📈 Multiplier: ${multi.toFixed(2)}x`,
				`🎉 You received: ${fmt(payout)} coin (profit ${fmt(payout - game.bet)})`,
				`💰 Balance: ${fmt(balance)} coin`
			]), "crashgame", drawCrashGif(game.bet, multi, "cashout", `Won ${fmt(payout)} coin`), 14, 90, null, { api, unsend: true });
		} catch (e) {
			return message.reply("❌ Something went wrong, please try again.");
		}
	}
};
