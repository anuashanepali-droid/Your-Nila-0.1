const MIN_BET = 100;
const MAX_BET = 10000000;
const sessions = new Map();

const fmt = n => Math.floor(n).toLocaleString("en-US");
const frame = (title, lines) => `╭─「 ${title} 」\n${lines.map(l => `│ ${l}`).join("\n")}\n╰───────────✦`;

function drawCard() {
	const suits = ["♠️", "♥️", "♦️", "♣️"];
	const ranks = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
	const rank = ranks[Math.floor(Math.random() * ranks.length)];
	const value = rank === "A" ? 11 : ["J", "Q", "K"].includes(rank) ? 10 : parseInt(rank);
	return { rank, suit: suits[Math.floor(Math.random() * suits.length)], value };
}

function handValue(hand) {
	let total = hand.reduce((s, c) => s + c.value, 0);
	let aces = hand.filter(c => c.rank === "A").length;
	while (total > 21 && aces > 0) {
		total -= 10;
		aces--;
	}
	return total;
}

const showHand = hand => hand.map(c => `${c.rank}${c.suit}`).join("  ");

async function changeMoney(usersData, uid, delta) {
	const user = await usersData.get(uid);
	const money = Math.max(0, (user.money || 0) + delta);
	await usersData.set(uid, { money });
	return money;
}

function boardText(game, reveal) {
	const dealer = reveal ? `${showHand(game.dealer)}  (${handValue(game.dealer)})` : `${game.dealer[0].rank}${game.dealer[0].suit}  🂠`;
	return [
		`🎰 বাজি: ${fmt(game.bet)} coin`,
		`🤖 ডিলার: ${dealer}`,
		`🧑 তুমি: ${showHand(game.player)}  (${handValue(game.player)})`
	];
}

async function finish(message, usersData, game, resultLines, payout) {
	sessions.delete(game.author);
	let balance = null;
	if (payout > 0) balance = await changeMoney(usersData, game.author, payout);
	if (balance !== null) resultLines.push(`💰 ব্যালেন্স: ${fmt(balance)} coin`);
	return message.reply(frame("🃏 BLACKJACK", [...boardText(game, true), "─────────", ...resultLines]));
}

module.exports = {
	config: {
		name: "blackjack",
		version: "1.0",
		author: "JABED",
		countDown: 3,
		role: 0,
		description: { en: "Play blackjack against the dealer with coin bets" },
		category: "game",
		guide: { en: "   {pn} <bet>: Start a game, then reply hit / stand" }
	},

	onStart: async function ({ message, event, args, usersData, commandName }) {
		try {
			const senderID = event.senderID;
			if (sessions.has(senderID))
				return message.reply(frame("🃏 BLACKJACK", ["⚠️ তোমার একটা খেলা ইতিমধ্যে চলছে!", "👉 ওই মেসেজে reply দাও: hit / stand"]));
			const bet = Math.floor(Number(args[0]));
			if (!args[0] || !Number.isFinite(bet) || bet < MIN_BET || bet > MAX_BET)
				return message.reply(frame("🃏 BLACKJACK", [`❌ বাজি ${fmt(MIN_BET)} – ${fmt(MAX_BET)} coin এর মধ্যে দাও।`, "👉 উদাহরণ: .blackjack 1000"]));
			const user = await usersData.get(senderID);
			if ((user.money || 0) < bet)
				return message.reply(frame("🃏 BLACKJACK", [`❌ ব্যালেন্স কম! তোমার আছে ${fmt(user.money || 0)} coin।`]));
			await changeMoney(usersData, senderID, -bet);
			const game = { author: senderID, bet, player: [drawCard(), drawCard()], dealer: [drawCard(), drawCard()] };
			const playerBJ = handValue(game.player) === 21;
			const dealerBJ = handValue(game.dealer) === 21;
			if (playerBJ || dealerBJ) {
				if (playerBJ && dealerBJ) return finish(message, usersData, game, ["🤝 দুজনেরই Blackjack! বাজি ফেরত।"], bet);
				if (playerBJ) return finish(message, usersData, game, [`🎉 BLACKJACK! জিতলে ${fmt(bet * 2.5)} coin (2.5x)`], Math.floor(bet * 2.5));
				return finish(message, usersData, game, ["😢 ডিলারের Blackjack! তুমি হারলে।"], 0);
			}
			sessions.set(senderID, game);
			return message.reply(frame("🃏 BLACKJACK", [...boardText(game, false), "─────────", "👉 এই মেসেজে reply দাও:", "🃏 hit = আরেকটা কার্ড", "✋ stand = থামো"]), (err, info) => {
				if (err || !info) return;
				game.messageID = info.messageID;
				global.GoatBot.onReply.set(info.messageID, { commandName, messageID: info.messageID, author: senderID });
			});
		} catch (e) {
			return message.reply("❌ কিছু একটা ভুল হলো, আবার চেষ্টা করো।");
		}
	},

	onReply: async function ({ message, event, usersData, commandName }) {
		try {
			const game = sessions.get(event.senderID);
			if (!game) return;
			const text = (event.body || "").trim().toLowerCase();
			if (["hit", "h"].includes(text)) {
				game.player.push(drawCard());
				const value = handValue(game.player);
				if (value > 21)
					return finish(message, usersData, game, [`💥 BUST! ${value} হয়ে গেছে, তুমি হারলে ${fmt(game.bet)} coin।`], 0);
				if (value < 21) {
					return message.reply(frame("🃏 BLACKJACK", [...boardText(game, false), "─────────", "👉 আবার reply দাও: hit / stand"]), (err, info) => {
						if (err || !info) return;
						game.messageID = info.messageID;
						global.GoatBot.onReply.set(info.messageID, { commandName, messageID: info.messageID, author: event.senderID });
					});
				}
			} else if (!["stand", "s"].includes(text)) {
				return message.reply("👉 শুধু hit অথবা stand লিখে reply দাও।");
			}
			while (handValue(game.dealer) < 17) game.dealer.push(drawCard());
			const player = handValue(game.player);
			const dealer = handValue(game.dealer);
			if (dealer > 21) return finish(message, usersData, game, [`🎉 ডিলার BUST! জিতলে ${fmt(game.bet * 2)} coin`], game.bet * 2);
			if (player > dealer) return finish(message, usersData, game, [`🎉 তুমি জিতলে! পেলে ${fmt(game.bet * 2)} coin`], game.bet * 2);
			if (player < dealer) return finish(message, usersData, game, [`😢 ডিলার জিতলো। হারলে ${fmt(game.bet)} coin।`], 0);
			return finish(message, usersData, game, ["🤝 ড্র! বাজি ফেরত পেলে।"], game.bet);
		} catch (e) {
			return message.reply("❌ কিছু একটা ভুল হলো, আবার চেষ্টা করো।");
		}
	}
};
