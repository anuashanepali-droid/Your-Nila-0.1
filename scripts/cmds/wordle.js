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

async function sendBoard(message, commandName, game, extra) {
	return message.reply(frame("🟩 WORDLE", [
		...game.history.map(h => `${h.marks}  ${h.guess.toUpperCase()}`),
		...Array.from({ length: MAX_GUESSES - game.history.length }, () => "⬜⬜⬜⬜⬜"),
		"─────────",
		...(extra || []),
		`🎯 বাকি চেষ্টা: ${MAX_GUESSES - game.history.length}টা`,
		"👉 5 অক্ষরের ইংরেজি শব্দ লিখে reply দাও"
	]), (err, info) => {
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

	onReply: async function ({ message, event, usersData, commandName }) {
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
				return message.reply(frame("🎉 WORDLE জিতলে!", [
					...game.history.map(h => `${h.marks}  ${h.guess.toUpperCase()}`),
					"─────────",
					`🏆 শব্দটা ছিল: ${game.answer.toUpperCase()}`,
					`💰 পুরস্কার: ${fmt(reward)} coin (${game.history.length} চেষ্টায়)`
				]));
			}
			if (game.history.length >= MAX_GUESSES) {
				sessions.delete(event.senderID);
				return message.reply(frame("😢 WORDLE শেষ!", [
					...game.history.map(h => `${h.marks}  ${h.guess.toUpperCase()}`),
					"─────────",
					`📌 শব্দটা ছিল: ${game.answer.toUpperCase()}`,
					"👉 আবার খেলতে: .wordle"
				]));
			}
			return sendBoard(message, commandName, game);
		} catch (e) {
			return message.reply("❌ কিছু একটা ভুল হলো, আবার চেষ্টা করো।");
		}
	}
};
