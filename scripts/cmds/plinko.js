const { sendWithBanner, base, panel, roundRect } = require("./assets/gameBanner");
const { sendWithGif } = require("./assets/gifMaker");
const MIN_BET = 100;
const MAX_BET = 10000000;
const ROWS = 8;
const TABLES = {
	low: [5.6, 2.1, 1.1, 1.0, 0.5, 1.0, 1.1, 2.1, 5.6],
	mid: [13, 3, 1.3, 0.7, 0.4, 0.7, 1.3, 3, 13],
	high: [29, 4, 1.5, 0.3, 0.2, 0.3, 1.5, 4, 29]
};

const fmt = n => Math.floor(n).toLocaleString("en-US");
const frame = (title, lines) => `╭─「 ${title} 」\n${lines.map(l => `│ ${l}`).join("\n")}\n╰───────────✦`;

async function changeMoney(usersData, uid, delta) {
	const user = await usersData.get(uid);
	const money = Math.max(0, (user.money || 0) + delta);
	await usersData.set(uid, { money });
	return money;
}


function drawPlinko(bet, risk, path, slot, multi, payout) {
	return (ctx, { W, base, panel, roundRect }) => {
		base(ctx, "PLINKO", `Bet: ${fmt(bet)} coin  \u2022  ${risk.toUpperCase()} RISK`);
		const stages = [1, 3, 5, 7];
		const captions = ["DROP", "BOUNCE", "BOUNCE", "LANDED"];
		stages.forEach((stageRow, i) => {
			const x = 45 + i * 232;
			const y = 160;
			const cx = x + 106;
			panel(ctx, x, y, 212, 300);
			ctx.textAlign = "left";
			ctx.fillStyle = "rgba(233,213,255,0.75)";
			ctx.font = "bold 20px BanglaFont, Sans";
			ctx.fillText(`0${i + 1}`, x + 16, y + 32);
			ctx.textAlign = "center";
			ctx.fillStyle = i === 3 ? "#fbbf24" : "#ffffff";
			ctx.font = "bold 32px BanglaFont, Sans";
			if (i === 3) {
				ctx.shadowColor = "rgba(251,191,36,0.9)";
				ctx.shadowBlur = 18;
			}
			ctx.fillText(i === 3 ? `${multi}x` : captions[i], cx, y + 58);
			ctx.shadowBlur = 0;
			const px = (row, j) => cx + (j - (row + 1) / 2) * 19;
			const py = row => y + 84 + row * 21;
			ctx.beginPath();
			ctx.moveTo(cx, y + 70);
			for (let row = 0; row <= stageRow; row++) ctx.lineTo(px(row, path[row]), py(row));
			if (i === 3) ctx.lineTo(x + 18 + slot * 22, y + 248);
			ctx.strokeStyle = "rgba(244,114,182,0.9)";
			ctx.lineWidth = 4;
			ctx.lineJoin = "round";
			ctx.stroke();
			for (let row = 0; row < ROWS; row++) {
				for (let j = 0; j < row + 2; j++) {
					ctx.fillStyle = "rgba(255,255,255,0.92)";
					ctx.beginPath();
					ctx.arc(px(row, j), py(row), 3.6, 0, Math.PI * 2);
					ctx.fill();
				}
			}
			TABLES[risk].forEach((m, j) => {
				const sx = x + 8 + j * 22;
				const hot = i === 3 && j === slot;
				const edge = Math.abs(j - 4) / 4;
				ctx.fillStyle = hot ? "#f59e0b" : `rgba(${Math.round(219 - edge * 90)},${Math.round(39 + edge * 130)},119,${i === 3 ? 0.85 : 0.45})`;
				roundRect(ctx, sx, y + 256, 20, 32, 6);
				ctx.fill();
				if (hot) {
					ctx.strokeStyle = "#ffffff";
					ctx.lineWidth = 3;
					ctx.stroke();
				}
			});
			const bx = i === 3 ? x + 18 + slot * 22 : px(stageRow, path[stageRow]);
			const by = i === 3 ? y + 248 : py(stageRow);
			ctx.save();
			ctx.shadowColor = "rgba(239,68,68,0.95)";
			ctx.shadowBlur = 18;
			ctx.fillStyle = "#ef4444";
			ctx.beginPath();
			ctx.arc(bx, by, 11, 0, Math.PI * 2);
			ctx.fill();
			ctx.restore();
			ctx.fillStyle = "rgba(255,255,255,0.9)";
			ctx.beginPath();
			ctx.arc(bx - 4, by - 4, 3.5, 0, Math.PI * 2);
			ctx.fill();
			if (i < 3) {
				ctx.fillStyle = "#f0abfc";
				ctx.font = "bold 30px BanglaFont, Sans";
				ctx.fillText(">", x + 222, y + 158);
			}
		});
		ctx.textAlign = "center";
		ctx.fillStyle = "#ffffff";
		ctx.font = "bold 34px BanglaFont, Sans";
		ctx.fillText(`${multi}x slot  \u2022  Payout: ${fmt(payout)} coin`, W / 2, 528);
	};
}

function drawPlinkoGif(bet, risk, path, slot, multi, payout) {
	return (ctx, t) => {
		base(ctx, "PLINKO", `Bet: ${fmt(bet)} coin  \u2022  ${risk.toUpperCase()} RISK`);
		panel(ctx, 190, 150, 620, 330);
		const cx = 500;
		const px = (row, j) => cx + (j - (row + 1) / 2) * 52;
		const py = row => 205 + row * 30;
		for (let row = 0; row < ROWS; row++) {
			for (let j = 0; j < row + 2; j++) {
				ctx.fillStyle = "rgba(255,255,255,0.92)";
				ctx.beginPath();
				ctx.arc(px(row, j), py(row), 6, 0, Math.PI * 2);
				ctx.fill();
			}
		}
		TABLES[risk].forEach((m, j) => {
			const sx = cx - 234 + j * 52;
			const hot = t > 0.95 && j === slot;
			ctx.fillStyle = hot ? "#f59e0b" : "rgba(219,39,119,0.75)";
			roundRect(ctx, sx, 432, 48, 40, 8);
			ctx.fill();
			if (hot) {
				ctx.strokeStyle = "#ffffff";
				ctx.lineWidth = 3;
				ctx.stroke();
			}
			ctx.textAlign = "center";
			ctx.fillStyle = "#ffffff";
			ctx.font = "bold 17px BanglaFont, Sans";
			ctx.fillText(`${m}x`, sx + 24, 458);
		});
		const points = [[cx, 172]];
		for (let row = 0; row < ROWS; row++) points.push([px(row, path[row]), py(row)]);
		points.push([cx - 210 + slot * 52, 424]);
		const total = points.length - 1;
		const pos = Math.min(total - 0.001, t * total);
		const seg = Math.floor(pos);
		const frac = pos - seg;
		const bx = points[seg][0] + (points[seg + 1][0] - points[seg][0]) * frac;
		const by = points[seg][1] + (points[seg + 1][1] - points[seg][1]) * frac - Math.sin(frac * Math.PI) * 8;
		ctx.strokeStyle = "rgba(244,114,182,0.55)";
		ctx.lineWidth = 4;
		ctx.lineJoin = "round";
		ctx.beginPath();
		ctx.moveTo(points[0][0], points[0][1]);
		for (let i = 1; i <= seg; i++) ctx.lineTo(points[i][0], points[i][1]);
		ctx.lineTo(bx, by);
		ctx.stroke();
		ctx.save();
		ctx.shadowColor = "rgba(239,68,68,0.95)";
		ctx.shadowBlur = 20;
		ctx.fillStyle = "#ef4444";
		ctx.beginPath();
		ctx.arc(bx, by, 15, 0, Math.PI * 2);
		ctx.fill();
		ctx.restore();
		ctx.fillStyle = "rgba(255,255,255,0.9)";
		ctx.beginPath();
		ctx.arc(bx - 5, by - 5, 5, 0, Math.PI * 2);
		ctx.fill();
		ctx.textAlign = "center";
		ctx.fillStyle = "#ffffff";
		ctx.font = "bold 34px BanglaFont, Sans";
		ctx.fillText(t > 0.95 ? `${multi}x slot  \u2022  Payout: ${fmt(payout)} coin` : "Ball dropping...", 500, 528);
	};
}

module.exports = {
	config: {
		name: "plinko",
		version: "1.0",
		author: "JABED",
		countDown: 3,
		role: 0,
		description: { en: "Drop the ball in Plinko and win by multiplier" },
		category: "game",
		guide: { en: "   {pn} <bet> [low|mid|high]: Drop a Plinko ball" }
	},

	onStart: async function ({ message, event, args, usersData, api }) {
		try {
			const senderID = event.senderID;
			const bet = Math.floor(Number(args[0]));
			const risk = ["low", "mid", "high"].includes((args[1] || "").toLowerCase()) ? args[1].toLowerCase() : "mid";
			if (!args[0] || !Number.isFinite(bet) || bet < MIN_BET || bet > MAX_BET)
				return message.reply(frame("🎯 PLINKO", [
					`❌ Bet must be between ${fmt(MIN_BET)} – ${fmt(MAX_BET)} coin.`,
					"👉 Example: .plinko 1000 high",
					"🟢 low = low risk · 🟡 mid = medium risk · 🔴 high = high risk, bigger rewards"
				]));
			const user = await usersData.get(senderID);
			if ((user.money || 0) < bet)
				return message.reply(frame("🎯 PLINKO", [`❌ Not enough balance! You have ${fmt(user.money || 0)} coin.`]));
			await changeMoney(usersData, senderID, -bet);
			let slot = 0;
			const board = [];
			const path = [];
			for (let row = 0; row < ROWS; row++) {
				if (Math.random() < 0.5) slot++;
				path.push(slot);
				const pegs = Array.from({ length: row + 2 }, (_, i) => i === slot ? "🔴" : "⚪").join(" ");
				board.push(" ".repeat(ROWS - row) + pegs);
			}
			const multi = TABLES[risk][slot];
			const payout = Math.floor(bet * multi);
			const balance = payout > 0 ? await changeMoney(usersData, senderID, payout) : (await usersData.get(senderID)).money || 0;
			const slots = TABLES[risk].map((m, i) => i === slot ? `[${m}x]` : `${m}x`).join(" ");
			const result = payout > bet ? `🎉 You won! You got ${fmt(payout)} coin (profit ${fmt(payout - bet)})`
				: payout === bet ? "🤝 You got your bet back."
				: `😢 You only got ${fmt(payout)} coin (loss ${fmt(bet - payout)})`;
			return sendWithGif(message, frame("🎯 PLINKO", [
				`🎰 Bet: ${fmt(bet)} coin · Risk: ${risk.toUpperCase()}`,
				...board,
				slots,
				"─────────",
				`🎯 The ball landed in the ${multi}x slot!`,
				result,
				`💰 Balance: ${fmt(balance)} coin`
			]), "plinko", drawPlinkoGif(bet, risk, path, slot, multi, payout), 16, 110, null, { api, unsend: true });
		} catch (e) {
			return message.reply("❌ Something went wrong, please try again.");
		}
	}
};
