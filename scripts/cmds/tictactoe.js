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

async function sendBoard(message, commandName, game, extra) {
	const turnName = game.turn === game.x ? game.xName : game.oName;
	const turnMark = game.turn === game.x ? "❌" : "⭕";
	return message.reply(frame("⭕ TIC-TAC-TOE ❌", [
		`❌ ${game.xName}  🆚  ⭕ ${game.oName}`,
		...(game.bet > 0 ? [`🎰 বাজি: ${fmt(game.bet)} coin করে · জিতলে ${fmt(game.bet * 2)} coin`] : []),
		...boardLines(game),
		"─────────",
		...(extra || []),
		`👉 ${turnMark} ${turnName}, তোমার পালা! 1-9 এর মধ্যে নম্বর লিখে reply দাও`
	]), (err, info) => {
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
				return message.reply(frame("⭕ TIC-TAC-TOE ❌", ["👉 যাকে চ্যালেঞ্জ করবে তাকে mention করো।", "👉 উদাহরণ: .tictactoe @friend 1000"]));
			if (games.has(senderID) || games.has(opponentID))
				return message.reply(frame("⭕ TIC-TAC-TOE ❌", ["⚠️ তোমাদের কারো একটা খেলা ইতিমধ্যে চলছে!"]));
			const betArg = args.find(a => /^\d+$/.test(a));
			const bet = betArg ? Math.floor(Number(betArg)) : 0;
			if (bet < 0 || bet > MAX_BET)
				return message.reply(frame("⭕ TIC-TAC-TOE ❌", [`❌ বাজি সর্বোচ্চ ${fmt(MAX_BET)} coin হতে পারবে।`]));
			const [me, opponent] = await Promise.all([usersData.get(senderID), usersData.get(opponentID)]);
			if (bet > 0 && ((me.money || 0) < bet || (opponent.money || 0) < bet))
				return message.reply(frame("⭕ TIC-TAC-TOE ❌", [`❌ বাজির জন্য দুজনেরই ${fmt(bet)} coin থাকতে হবে।`]));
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
			return sendBoard(message, commandName, game, ["🏁 খেলা শুরু!"]);
		} catch (e) {
			return message.reply("❌ কিছু একটা ভুল হলো, আবার চেষ্টা করো।");
		}
	},

	onReply: async function ({ message, event, usersData, commandName }) {
		try {
			const game = games.get(event.senderID);
			if (!game) return;
			if (event.senderID !== game.turn)
				return message.reply("⏳ এখন তোমার পালা না, অপেক্ষা করো!");
			const pos = parseInt((event.body || "").trim(), 10) - 1;
			if (isNaN(pos) || pos < 0 || pos > 8)
				return message.reply("👉 1 থেকে 9 এর মধ্যে একটা নম্বর লিখে reply দাও।");
			if (game.board[pos])
				return message.reply("⚠️ ওই ঘরটা ইতিমধ্যে ভরা! অন্য নম্বর দাও।");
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
					return message.reply(frame("🤝 ড্র!", [...boardLines(game), "─────────", game.bet > 0 ? "💰 দুজনের বাজি ফেরত দেওয়া হলো।" : "কেউ জিতলো না!"]));
				}
				const winnerID = result === "X" ? game.x : game.o;
				const winnerName = result === "X" ? game.xName : game.oName;
				if (game.bet > 0) await changeMoney(usersData, winnerID, game.bet * 2);
				return message.reply(frame("🏆 TIC-TAC-TOE", [
					...boardLines(game),
					"─────────",
					`🎉 ${result === "X" ? "❌" : "⭕"} ${winnerName} জিতলো!`,
					...(game.bet > 0 ? [`💰 পুরস্কার: ${fmt(game.bet * 2)} coin`] : [])
				]));
			}
			game.turn = game.turn === game.x ? game.o : game.x;
			return sendBoard(message, commandName, game);
		} catch (e) {
			return message.reply("❌ কিছু একটা ভুল হলো, আবার চেষ্টা করো।");
		}
	}
};
