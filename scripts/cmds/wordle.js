const { sendWithBanner, base, panel, roundRect, W, H } = require("./assets/gameBanner");
const { sendWithGif } = require("./assets/gifMaker");

const WORDS = ["apple", "brave", "crane", "dream", "eagle", "flame", "grape", "happy", "ivory", "jolly", "karma", "lemon", "mango", "night", "ocean", "piano", "queen", "river", "solar", "tiger", "ultra", "vivid", "water", "xenon", "yield", "zebra", "amber", "basil", "candy", "delta", "ember", "frost", "globe", "honey", "igloo", "jewel", "koala", "lunar", "maple", "noble", "olive", "pearl", "quilt", "robin", "storm", "tulip", "umbra", "viola", "waltz", "yacht", "zonal", "cloud", "dance", "earth", "flora", "giant", "heart", "input", "jelly", "kitty", "light", "magic", "novel", "orbit", "peach", "quest", "royal", "shine", "toast", "urban", "vocal", "wheat", "young", "zesty", "angel", "bloom", "cider", "drift", "eager", "fancy", "grace", "haven", "ideal", "jumbo", "knack", "lucky", "melon", "ninja", "oasis", "plaza", "quiet", "ranch", "salsa", "tango", "unity", "vapor", "witty", "yummy", "zippy", "abide", "bliss", "coral", "daisy", "elite", "fjord", "gleam", "heron", "inbox", "joker"];
const MAX_GUESSES = 6;
const sessions = new Map();

const fmt = n => Math.floor(n).toLocaleString("en-US");
const frame = (title, lines) => `╭─「 ${title} 」\n${lines.map(l => `│ ${l}`).join("\n")}\n╰───────────✦`;

function feedback(guess, answer) {
	const result = Array(5).fill("⬛");
	const rest = {};
	for (let i = 0; i < 5; i++) {
		if (guess[i] === answer[i]) result[i] = "🟩";
		else rest[answer[i]] = (rest[answer[i]] || 0) + 1;
	}
	for (let i = 0; i < 5; i++) {
		if (result[i] === "🟩") continue;
		if (rest[guess[i]] > 0) {
			result[i] = "🟨";
			rest[guess[i]]--;
		}
	}
	return result.join("");
}

function wordleDraw(game, subtitle) {
	return (ctx, { W, H, base, panel, roundRect }) => {
		base(ctx, "WORDLE", subtitle);
		panel(ctx, 295, 150, 410, 392);
		const tile = 50;
		const gap = 7;
		const startX = (W - (tile * 5 + gap * 4)) / 2;
		const colors = { "🟩": "#22c55e", "🟨": "#eab308", "⬛": "#334155" };
		for (let row = 0; row < MAX_GUESSES; row++) {
			const entry = game.history[row];
			const marks = entry ? Array.from(entry.marks) : [];
			for (let col = 0; col < 5; col++) {
				const x = startX + col * (tile + gap);
				const y = 166 + row * (tile + gap);
				ctx.fillStyle = entry ? colors[marks[col]] || "#334155" : "rgba(255,255,255,0.07)";
				roundRect(ctx, x, y, tile, tile, 10);
				ctx.fill();
				ctx.strokeStyle = entry ? "rgba(255,255,255,0.35)" : "rgba(233,184,255,0.45)";
				ctx.lineWidth = 2;
				ctx.stroke();
				if (entry) {
					ctx.fillStyle = "#ffffff";
					ctx.font = "bold 30px BanglaFont, Sans";
					ctx.textAlign = "center";
					ctx.textBaseline = "middle";
					ctx.fillText(entry.guess[col].toUpperCase(), x + tile / 2, y + tile / 2 + 1);
					ctx.textBaseline = "alphabetic";
				}
			}
		}
		const legend = [["#22c55e", "সঠিক জায়গা"], ["#eab308", "ভুল জায়গা"], ["#334155", "নেই"]];
		ctx.font = "bold 21px BanglaFont, Sans";
		let lx = 330;
		for (const [color, label] of legend) {
			ctx.fillStyle = color;
			roundRect(ctx, lx, 512, 20, 20, 5);
			ctx.fill();
			ctx.fillStyle = "#e9d5ff";
			ctx.textAlign = "left";
			ctx.fillText(label, lx + 27, 529);
			lx += 27 + ctx.measureText(label).width + 22;
		}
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

function tilesOverlay(game) {
	return (ctx, t) => {
		const row = Math.max(0, game.history.length - 1);
		const entry = game.history[row];
		const tile = 50;
		const gap = 7;
		const startX = (W - (tile * 5 + gap * 4)) / 2;
		const colors = { "\uD83D\uDFE9": "#22c55e", "\uD83D\uDFE8": "#eab308", "\u2B1B": "#334155" };
		const marks = entry ? Array.from(entry.marks) : [];
		for (let col = 0; col < 5; col++) {
			const p = clamp01(t * 1.6 - col * 0.13);
			const flip = Math.max(0.06, Math.abs(Math.cos(p * Math.PI)));
			const cx = startX + col * (tile + gap) + tile / 2;
			const y = 166 + row * (tile + gap);
			ctx.save();
			ctx.translate(cx, y + tile / 2);
			ctx.scale(flip, 1);
			ctx.fillStyle = entry && p >= 0.5 ? colors[marks[col]] || "#334155" : "rgba(51,65,85,0.95)";
			roundRect(ctx, -tile / 2, -tile / 2, tile, tile, 10);
			ctx.fill();
			ctx.strokeStyle = "rgba(255,255,255,0.5)";
			ctx.lineWidth = 2;
			ctx.stroke();
			ctx.fillStyle = "#ffffff";
			ctx.font = "bold 30px BanglaFont, Sans";
			ctx.textAlign = "center";
			ctx.textBaseline = "middle";
			ctx.fillText(entry ? entry.guess[col].toUpperCase() : "?", 0, 1);
			ctx.restore();
		}
		ctx.textBaseline = "alphabetic";
	};
}

async function sendBoard(message, commandName, game, extra) {
	const body = frame("🟩 WORDLE", [
		...game.history.map(h => `${h.marks}  ${h.guess.toUpperCase()}`),
		...Array.from({ length: MAX_GUESSES - game.history.length }, () => "⬜⬜⬜⬜⬜"),
		"─────────",
		...(extra || []),
		`🎯 বাকি চেষ্টা: ${MAX_GUESSES - game.history.length}টা`,
		"👉 5 অক্ষরের ইংরেজি শব্দ লিখে reply দাও"
	]);
	return sendGameGif(message, body, "wordle", wordleDraw(game, `বাকি চেষ্টা: ${MAX_GUESSES - game.history.length}টা`), tilesOverlay(game), (err, info) => {
		if (err || !info) return;
		global.GoatBot.onReply.set(info.messageID, { commandName, messageID: info.messageID, author: game.author });
	});
}

module.exports = {
	config: {
		name: "wordle",
		version: "1.0",
		author: "JABED",
		countDown: 3,
		role: 0,
		description: { en: "Guess the 5-letter word in 6 tries and win coins" },
		category: "game",
		guide: { en: "   {pn}: Start a Wordle game, then reply your guesses" }
	},

	onStart: async function ({ message, event, commandName }) {
		try {
			const senderID = event.senderID;
			if (sessions.has(senderID))
				return sendBoard(message, commandName, sessions.get(senderID), ["⚠️ তোমার খেলা ইতিমধ্যে চলছে!"]);
			const game = { author: senderID, answer: WORDS[Math.floor(Math.random() * WORDS.length)], history: [] };
			sessions.set(senderID, game);
			return sendBoard(message, commandName, game, [
				"🤔 আমি একটা 5 অক্ষরের ইংরেজি শব্দ ভেবেছি।",
				"🟩 সঠিক জায়গায় · 🟨 আছে কিন্তু ভুল জায়গায় · ⬛ নেই",
				"🏆 জিতলে পাবে 5000 coin পর্যন্ত!"
			]);
		} catch (e) {
			return message.reply("❌ কিছু একটা ভুল হলো, আবার চেষ্টা করো।");
		}
	},

	onReply: async function ({ message, event, usersData, commandName, api }) {
		try {
			const game = sessions.get(event.senderID);
			if (!game) return;
			const guess = (event.body || "").trim().toLowerCase();
			if (!/^[a-z]{5}$/.test(guess))
				return message.reply("👉 ঠিক 5 অক্ষরের ইংরেজি শব্দ লিখে reply দাও। (উদাহরণ: apple)");
			game.history.push({ guess, marks: feedback(guess, game.answer) });
			if (guess === game.answer) {
				sessions.delete(event.senderID);
				const reward = (MAX_GUESSES - game.history.length + 1) * 1000;
				const user = await usersData.get(event.senderID);
				await usersData.set(event.senderID, { money: (user.money || 0) + reward });
				const body = frame("🎉 WORDLE জিতলে!", [
					...game.history.map(h => `${h.marks}  ${h.guess.toUpperCase()}`),
					"─────────",
					`🏆 শব্দটা ছিল: ${game.answer.toUpperCase()}`,
					`💰 পুরস্কার: ${fmt(reward)} coin (${game.history.length} চেষ্টায়)`
				]);
				return sendGameGif(message, body, "wordle", wordleDraw(game, `জিতলে! শব্দ: ${game.answer.toUpperCase()} · +${fmt(reward)} coin`), tilesOverlay(game), null, { api, unsend: true });
			}
			if (game.history.length >= MAX_GUESSES) {
				sessions.delete(event.senderID);
				const body = frame("😢 WORDLE শেষ!", [
					...game.history.map(h => `${h.marks}  ${h.guess.toUpperCase()}`),
					"─────────",
					`📌 শব্দটা ছিল: ${game.answer.toUpperCase()}`,
					"👉 আবার খেলতে: .wordle"
				]);
				return sendGameGif(message, body, "wordle", wordleDraw(game, `শব্দটা ছিল: ${game.answer.toUpperCase()}`), tilesOverlay(game), null, { api, unsend: true });
			}
			return sendBoard(message, commandName, game);
		} catch (e) {
			return message.reply("❌ কিছু একটা ভুল হলো, আবার চেষ্টা করো।");
		}
	}
};
