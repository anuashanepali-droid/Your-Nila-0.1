const { sendWithBanner, base, panel, roundRect, W, H } = require("./assets/gameBanner");
const { sendWithGif } = require("./assets/gifMaker");

const MAX_BET = 10000000;
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const games = new Map();

const fmt = n => Math.floor(n).toLocaleString("en-US");
const frame = (title, lines) => `╭─「 ${title} 」\n${lines.map(l => `│ ${l}`).join("\n")}\n╰───────────✦`;
const NUMBERS = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣"];

function boardLines(game) {
	const cell = i => game.board[i] === "X" ? "❌" : game.board[i] === "O" ? "⭕" : NUMBERS[i];
	return [0, 1, 2].map(r => `${cell(r * 3)} ${cell(r * 3 + 1)} ${cell(r * 3 + 2)}`);
}

async function changeMoney(usersData, uid, delta) {
	const user = await usersData.get(uid);
	const money = Math.max(0, (user.money || 0) + delta);
	await usersData.set(uid, { money });
	return money;
}

function winnerOf(board) {
	for (const [a, b, c] of LINES)
		if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
	return board.every(Boolean) ? "draw" : null;
}

function fitText(ctx, text, maxWidth) {
	let value = String(text);
	while (value.length > 1 && ctx.measureText(value).width > maxWidth) value = value.slice(0, -1);
	return value === String(text) ? value : value.slice(0, -1) + "…";
}


const clamp01 = n => Math.max(0, Math.min(1, n));
const easeOut = t => 1 - Math.pow(1 - t, 3);

function sendGameGif(message, body, name, draw, overlay, callback, options) {
	return sendWithGif(message, body, name, (ctx, t, i) => {
		draw(ctx, { W, H, base, panel, roundRect }, t, i);
		if (overlay) overlay(ctx, t, i);
	}, 14, 90, callback, options, cb => sendWithBanner(message, body, name, (ctx, helpers) => draw(ctx, helpers, 1, 0), cb));
}

function tttDraw(game, subtitle, winnerMark, progress = 1) {
	return (ctx, { W, H, base, panel, roundRect }) => {
		base(ctx, "TIC-TAC-TOE", subtitle);
		const players = [
			{ x: 45, mark: "X", name: game.xName, color: "#f472b6", active: !winnerMark && game.turn === game.x, won: winnerMark === "X" },
			{ x: 720, mark: "O", name: game.oName, color: "#38bdf8", active: !winnerMark && game.turn === game.o, won: winnerMark === "O" }
		];
		for (const player of players) {
			panel(ctx, player.x, 205, 235, 300);
			if (player.active || player.won) {
				ctx.strokeStyle = "#facc15";
				ctx.lineWidth = 4;
				roundRect(ctx, player.x, 205, 235, 300, 24);
				ctx.stroke();
			}
			ctx.textAlign = "center";
			ctx.fillStyle = player.color;
			ctx.font = "bold 92px BanglaFont, Sans";
			ctx.shadowColor = player.color;
			ctx.shadowBlur = 18;
			ctx.fillText(player.mark, player.x + 117, 330);
			ctx.shadowBlur = 0;
			ctx.fillStyle = "#ffffff";
			ctx.font = "bold 27px BanglaFont, Sans";
			ctx.fillText(fitText(ctx, player.name, 205), player.x + 117, 385);
			ctx.font = "bold 22px BanglaFont, Sans";
			ctx.fillStyle = player.won ? "#facc15" : player.active ? "#4ade80" : "rgba(255,255,255,0.55)";
			ctx.fillText(player.won ? "WINNER" : player.active ? "YOUR TURN" : "WAITING", player.x + 117, 428);
			if (game.bet > 0) {
				ctx.fillStyle = "#fde68a";
				ctx.font = "bold 23px BanglaFont, Sans";
				ctx.fillText(`Bet: ${fmt(game.bet)} coins`, player.x + 117, 472);
			}
		}
		panel(ctx, 302, 160, 396, 396);
		const cell = 114;
		const gap = 12;
		const startX = 317;
		const startY = 175;
		const centers = [];
		for (let i = 0; i < 9; i++) {
			const x = startX + (i % 3) * (cell + gap);
			const y = startY + Math.floor(i / 3) * (cell + gap);
			centers.push([x + cell / 2, y + cell / 2]);
			ctx.fillStyle = "rgba(255,255,255,0.07)";
			roundRect(ctx, x, y, cell, cell, 18);
			ctx.fill();
			ctx.strokeStyle = "rgba(233,184,255,0.4)";
			ctx.lineWidth = 2;
			ctx.stroke();
			const cx = x + cell / 2;
			const cy = y + cell / 2;
			const occupied = game.board.map((v, idx) => v ? idx : -1).filter(idx => idx >= 0);
			const order = occupied.indexOf(i);
			const mp = order < 0 ? 1 : clamp01(progress * (occupied.length + 1) - order);
			if (game.board[i] === "X" && mp > 0) {
				ctx.strokeStyle = "#f472b6";
				ctx.lineWidth = 16;
				ctx.lineCap = "round";
				ctx.shadowColor = "#ec4899";
				ctx.shadowBlur = 14;
				const p1 = clamp01(mp * 2);
				const p2 = clamp01(mp * 2 - 1);
				ctx.beginPath();
				ctx.moveTo(cx - 30, cy - 30);
				ctx.lineTo(cx - 30 + 60 * p1, cy - 30 + 60 * p1);
				if (p2 > 0) {
					ctx.moveTo(cx + 30, cy - 30);
					ctx.lineTo(cx + 30 - 60 * p2, cy - 30 + 60 * p2);
				}
				ctx.stroke();
				ctx.shadowBlur = 0;
			} else if (game.board[i] === "O" && mp > 0) {
				ctx.strokeStyle = "#38bdf8";
				ctx.lineWidth = 15;
				ctx.shadowColor = "#0ea5e9";
				ctx.shadowBlur = 14;
				ctx.beginPath();
				ctx.arc(cx, cy, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * mp);
				ctx.stroke();
				ctx.shadowBlur = 0;
			} else if (!game.board[i]) {
				ctx.fillStyle = "rgba(255,255,255,0.45)";
				ctx.font = "bold 36px BanglaFont, Sans";
				ctx.textAlign = "center";
				ctx.textBaseline = "middle";
				ctx.fillText(String(i + 1), cx, cy + 1);
				ctx.textBaseline = "alphabetic";
			}
		}
		if (winnerMark) {
			const line = LINES.find(([a, b, c]) => game.board[a] === winnerMark && game.board[b] === winnerMark && game.board[c] === winnerMark);
			if (line) {
				ctx.strokeStyle = "rgba(250,204,21,0.9)";
				ctx.lineWidth = 9;
				ctx.lineCap = "round";
				const wp = clamp01((progress - 0.65) / 0.35);
				if (wp > 0) {
					ctx.beginPath();
					ctx.moveTo(centers[line[0]][0], centers[line[0]][1]);
					ctx.lineTo(centers[line[0]][0] + (centers[line[2]][0] - centers[line[0]][0]) * wp, centers[line[0]][1] + (centers[line[2]][1] - centers[line[0]][1]) * wp);
					ctx.stroke();
				}
			}
		}
	};
}

async function sendBoard(message, commandName, game, extra) {
	const turnName = game.turn === game.x ? game.xName : game.oName;
	const turnMark = game.turn === game.x ? "❌" : "⭕";
	const body = frame("⭕ TIC-TAC-TOE ❌", [
		`❌ ${game.xName}  🆚  ⭕ ${game.oName}`,
		...(game.bet > 0 ? [`🎰 Bet: ${fmt(game.bet)} coins each · Winner gets ${fmt(game.bet * 2)} coins`] : []),
		...boardLines(game),
		"─────────",
		...(extra || []),
		`👉 ${turnMark} ${turnName}, your turn! Reply with a number from 1-9`
	]);
	return sendGameGif(message, body, "tictactoe", (ctx, helpers, t) => tttDraw(game, `${turnName}, your turn!`, null, t)(ctx, helpers), null, (err, info) => {
		if (err || !info) return;
		global.GoatBot.onReply.set(info.messageID, { commandName, messageID: info.messageID, author: game.x, players: [game.x, game.o] });
	});
}

module.exports = {
	config: {
		name: "tictactoe",
		version: "1.0",
		author: "JABED",
		countDown: 3,
		role: 0,
		description: { en: "Challenge a friend to tic-tac-toe, optional coin bet" },
		category: "game",
		guide: { en: "   {pn} @mention [bet]: Challenge someone, reply 1-9 to move" }
	},

	onStart: async function ({ message, event, args, usersData, commandName }) {
		try {
			const senderID = event.senderID;
			const mentions = Object.keys(event.mentions || {});
			const opponentID = mentions.find(id => id !== senderID);
			if (!opponentID)
				return message.reply(frame("⭕ TIC-TAC-TOE ❌", ["👉 Mention the person you want to challenge.", "👉 Example: .tictactoe @friend 1000"]));
			if (games.has(senderID) || games.has(opponentID))
				return message.reply(frame("⭕ TIC-TAC-TOE ❌", ["⚠️ One of you already has a game in progress!"]));
			const betArg = args.find(a => /^\d+$/.test(a));
			const bet = betArg ? Math.floor(Number(betArg)) : 0;
			if (bet < 0 || bet > MAX_BET)
				return message.reply(frame("⭕ TIC-TAC-TOE ❌", [`❌ The maximum bet is ${fmt(MAX_BET)} coins.`]));
			const [me, opponent] = await Promise.all([usersData.get(senderID), usersData.get(opponentID)]);
			if (bet > 0 && ((me.money || 0) < bet || (opponent.money || 0) < bet))
				return message.reply(frame("⭕ TIC-TAC-TOE ❌", [`❌ Both players need ${fmt(bet)} coins for this bet.`]));
			if (bet > 0) {
				await changeMoney(usersData, senderID, -bet);
				await changeMoney(usersData, opponentID, -bet);
			}
			const game = {
				x: senderID,
				o: opponentID,
				xName: me.name || "Player X",
				oName: opponent.name || "Player O",
				board: Array(9).fill(null),
				turn: senderID,
				bet
			};
			games.set(senderID, game);
			games.set(opponentID, game);
			return sendBoard(message, commandName, game, ["🏁 Game started!"]);
		} catch (e) {
			return message.reply("❌ Something went wrong, please try again.");
		}
	},

	onReply: async function ({ message, event, usersData, commandName, api }) {
		try {
			const game = games.get(event.senderID);
			if (!game) return;
			if (event.senderID !== game.turn)
				return message.reply("⏳ It's not your turn yet, please wait!");
			const pos = parseInt((event.body || "").trim(), 10) - 1;
			if (isNaN(pos) || pos < 0 || pos > 8)
				return message.reply("👉 Reply with a number from 1 to 9.");
			if (game.board[pos])
				return message.reply("⚠️ That cell is already taken! Choose another number.");
			game.board[pos] = game.turn === game.x ? "X" : "O";
			const result = winnerOf(game.board);
			if (result) {
				games.delete(game.x);
				games.delete(game.o);
				if (result === "draw") {
					if (game.bet > 0) {
						await changeMoney(usersData, game.x, game.bet);
						await changeMoney(usersData, game.o, game.bet);
					}
					const body = frame("🤝 DRAW!", [...boardLines(game), "─────────", game.bet > 0 ? "💰 Both bets have been refunded." : "Nobody won!"]);
					return sendGameGif(message, body, "tictactoe", (ctx, helpers, t) => tttDraw(game, "Draw! Nobody won", null, t)(ctx, helpers), null, null, { api, unsend: true });
				}
				const winnerID = result === "X" ? game.x : game.o;
				const winnerName = result === "X" ? game.xName : game.oName;
				if (game.bet > 0) await changeMoney(usersData, winnerID, game.bet * 2);
				const body = frame("🏆 TIC-TAC-TOE", [
					...boardLines(game),
					"─────────",
					`🎉 ${result === "X" ? "❌" : "⭕"} ${winnerName} won!`,
					...(game.bet > 0 ? [`💰 Prize: ${fmt(game.bet * 2)} coins`] : [])
				]);
				return sendGameGif(message, body, "tictactoe", (ctx, helpers, t) => tttDraw(game, `${winnerName} won!`, result, t)(ctx, helpers), null, null, { api, unsend: true });
			}
			game.turn = game.turn === game.x ? game.o : game.x;
			return sendBoard(message, commandName, game);
		} catch (e) {
			return message.reply("❌ Something went wrong, please try again.");
		}
	}
};
