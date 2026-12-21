const { sendWithBanner, base, panel, roundRect, W, H } = require("./assets/gameBanner");
const { sendWithGif } = require("./assets/gifMaker");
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
		`🎰 Bet: ${fmt(game.bet)} coin`,
		`🤖 Dealer: ${dealer}`,
		`🧑 You: ${showHand(game.player)}  (${handValue(game.player)})`
	];
}


function drawBlackjack(game, reveal, status) {
	return (ctx, { W, base, panel, roundRect }) => {
		base(ctx, "BLACKJACK", `Bet: ${fmt(game.bet)} coin  \u2022  ${status}`);
		const marks = { "\u2660\uFE0F": "\u2660", "\u2665\uFE0F": "\u2665", "\u2666\uFE0F": "\u2666", "\u2663\uFE0F": "\u2663" };
		const card = (c, x, y, hidden) => {
			ctx.save();
			ctx.shadowColor = "rgba(0,0,0,0.45)";
			ctx.shadowBlur = 12;
			if (hidden) {
				const g = ctx.createLinearGradient(x, y, x + 82, y + 105);
				g.addColorStop(0, "#7c3aed");
				g.addColorStop(1, "#db2777");
				ctx.fillStyle = g;
			} else ctx.fillStyle = "#ffffff";
			roundRect(ctx, x, y, 82, 105, 12);
			ctx.fill();
			ctx.shadowBlur = 0;
			if (hidden) {
				ctx.strokeStyle = "rgba(255,255,255,0.8)";
				ctx.lineWidth = 2;
				roundRect(ctx, x + 8, y + 8, 66, 89, 9);
				ctx.stroke();
				ctx.fillStyle = "#ffffff";
				ctx.textAlign = "center";
				ctx.font = "bold 52px BanglaFont, Sans";
				ctx.fillText("?", x + 41, y + 70);
			} else {
				const mark = marks[c.suit] || c.suit;
				ctx.fillStyle = mark === "\u2665" || mark === "\u2666" ? "#dc2626" : "#1f2937";
				ctx.textAlign = "left";
				ctx.font = "bold 26px BanglaFont, Sans";
				ctx.fillText(c.rank, x + 9, y + 32);
				ctx.textAlign = "center";
				ctx.font = "bold 46px BanglaFont, Sans";
				ctx.fillText(mark, x + 41, y + 82);
			}
			ctx.restore();
		};
		const row = (label, hand, value, y, hideRest) => {
			panel(ctx, 60, y, 880, 175);
			ctx.textAlign = "left";
			ctx.fillStyle = "#e9d5ff";
			ctx.font = "bold 30px BanglaFont, Sans";
			ctx.fillText(label, 95, y + 45);
			ctx.textAlign = "right";
			ctx.fillStyle = "#ffffff";
			ctx.fillText(value, 905, y + 45);
			const total = hand.length * 82 + (hand.length - 1) * 16;
			let x = (W - total) / 2;
			hand.forEach((c, i) => {
				card(c, x, y + 58, hideRest && i > 0);
				x += 98;
			});
		};
		row("DEALER", game.dealer, reveal ? String(handValue(game.dealer)) : "?", 155, !reveal);
		row("YOU", game.player, String(handValue(game.player)), 350, false);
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

function cardsOverlay(game) {
	return (ctx, t) => {
		const total = game.dealer.length + game.player.length;
		ctx.save();
		ctx.globalAlpha = t > 0.9 ? Math.max(0, (1 - t) * 10) : 1;
		for (let k = 0; k < total; k++) {
			const p = easeOut(clamp01(t * 1.5 - k * 0.14));
			if (p <= 0) continue;
			const x = 860 + (330 + k * 92 - 860) * p;
			const y = 105 + (255 - 105) * p - Math.sin(p * Math.PI) * 55;
			const flip = Math.max(0.08, Math.abs(Math.cos(p * Math.PI)));
			ctx.save();
			ctx.translate(x, y);
			ctx.rotate((1 - p) * 0.7 - 0.15);
			ctx.scale(flip, 1);
			ctx.shadowColor = "rgba(0,0,0,0.5)";
			ctx.shadowBlur = 14;
			ctx.fillStyle = p < 0.5 ? "#7c3aed" : "#ffffff";
			roundRect(ctx, -36, -48, 72, 96, 11);
			ctx.fill();
			ctx.shadowBlur = 0;
			ctx.fillStyle = p < 0.5 ? "#ffffff" : "#db2777";
			ctx.font = "bold 40px BanglaFont, Sans";
			ctx.textAlign = "center";
			ctx.fillText(p < 0.5 ? "?" : "\u2665", 0, 14);
			ctx.restore();
		}
		ctx.restore();
	};
}

async function finish(message, usersData, game, resultLines, payout, status, api) {
	sessions.delete(game.author);
	let balance = null;
	if (payout > 0) balance = await changeMoney(usersData, game.author, payout);
	if (balance !== null) resultLines.push(`💰 Balance: ${fmt(balance)} coin`);
	return sendGameGif(message, frame("🃏 BLACKJACK", [...boardText(game, true), "─────────", ...resultLines]), "blackjack", drawBlackjack(game, true, status || "RESULT"), cardsOverlay(game), null, { api, unsend: true });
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

	onStart: async function ({ message, event, args, usersData, commandName, api }) {
		try {
			const senderID = event.senderID;
			if (sessions.has(senderID))
				return message.reply(frame("🃏 BLACKJACK", ["⚠️ You already have a game in progress!", "👉 Reply to that message: hit / stand"]));
			const bet = Math.floor(Number(args[0]));
			if (!args[0] || !Number.isFinite(bet) || bet < MIN_BET || bet > MAX_BET)
				return message.reply(frame("🃏 BLACKJACK", [`❌ Bet must be between ${fmt(MIN_BET)} and ${fmt(MAX_BET)} coin.`, "👉 Example: .blackjack 1000"]));
			const user = await usersData.get(senderID);
			if ((user.money || 0) < bet)
				return message.reply(frame("🃏 BLACKJACK", [`❌ Not enough balance! You have ${fmt(user.money || 0)} coin.`]));
			await changeMoney(usersData, senderID, -bet);
			const game = { author: senderID, bet, player: [drawCard(), drawCard()], dealer: [drawCard(), drawCard()] };
			const playerBJ = handValue(game.player) === 21;
			const dealerBJ = handValue(game.dealer) === 21;
			if (playerBJ || dealerBJ) {
				if (playerBJ && dealerBJ) return finish(message, usersData, game, ["🤝 Both have Blackjack! Your bet is refunded."], bet, "PUSH", api);
				if (playerBJ) return finish(message, usersData, game, [`🎉 BLACKJACK! You won ${fmt(bet * 2.5)} coin (2.5x)`], Math.floor(bet * 2.5), "BLACKJACK! YOU WIN", api);
				return finish(message, usersData, game, ["😢 Dealer has Blackjack! You lose."], 0, "DEALER BLACKJACK", api);
			}
			sessions.set(senderID, game);
			return sendGameGif(message, frame("🃏 BLACKJACK", [...boardText(game, false), "─────────", "👉 Reply to this message:", "🃏 hit = draw another card", "✋ stand = stand"]), "blackjack", drawBlackjack(game, false, "HIT OR STAND"), cardsOverlay(game), (err, info) => {
				if (err || !info) return;
				game.messageID = info.messageID;
				global.GoatBot.onReply.set(info.messageID, { commandName, messageID: info.messageID, author: senderID });
			});
		} catch (e) {
			return message.reply("❌ Something went wrong, please try again.");
		}
	},

	onReply: async function ({ message, event, usersData, commandName, api }) {
		try {
			const game = sessions.get(event.senderID);
			if (!game) return;
			const text = (event.body || "").trim().toLowerCase();
			if (["hit", "h"].includes(text)) {
				game.player.push(drawCard());
				const value = handValue(game.player);
				if (value > 21)
					return finish(message, usersData, game, [`💥 BUST! You reached ${value} and lost ${fmt(game.bet)} coin.`], 0, "BUST!", api);
				if (value < 21) {
					return sendGameGif(message, frame("🃏 BLACKJACK", [...boardText(game, false), "─────────", "👉 Reply again: hit / stand"]), "blackjack", drawBlackjack(game, false, "HIT OR STAND"), cardsOverlay(game), (err, info) => {
						if (err || !info) return;
						game.messageID = info.messageID;
						global.GoatBot.onReply.set(info.messageID, { commandName, messageID: info.messageID, author: event.senderID });
					});
				}
			} else if (!["stand", "s"].includes(text)) {
				return message.reply("👉 Please reply with hit or stand only.");
			}
			while (handValue(game.dealer) < 17) game.dealer.push(drawCard());
			const player = handValue(game.player);
			const dealer = handValue(game.dealer);
			if (dealer > 21) return finish(message, usersData, game, [`🎉 Dealer BUST! You won ${fmt(game.bet * 2)} coin`], game.bet * 2, "DEALER BUST - YOU WIN", api);
			if (player > dealer) return finish(message, usersData, game, [`🎉 You win! You received ${fmt(game.bet * 2)} coin`], game.bet * 2, "YOU WIN", api);
			if (player < dealer) return finish(message, usersData, game, [`😢 Dealer wins. You lost ${fmt(game.bet)} coin.`], 0, "DEALER WINS", api);
			return finish(message, usersData, game, ["🤝 Draw! Your bet has been refunded."], game.bet, "PUSH", api);
		} catch (e) {
			return message.reply("❌ Something went wrong, please try again.");
		}
	}
};
