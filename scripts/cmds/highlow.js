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

async function sendBoard(message, commandName, game, extra) {
	return message.reply(frame("🔢 HIGH-LOW", [
		`🎰 বাজি: ${fmt(game.bet)} coin`,
		`🔥 স্ট্রিক: ${game.streak} · মাল্টিপ্লায়ার: ${game.multi.toFixed(2)}x`,
		`💵 এখন cashout করলে: ${fmt(game.bet * game.multi)} coin`,
		"─────────",
		`🎲 বর্তমান সংখ্যা: ${game.current}`,
		...(extra || []),
		"👉 reply দাও: high (বেশি) / low (কম) / cashout"
	]), (err, info) => {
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

	onReply: async function ({ message, event, usersData, commandName }) {
		try {
			const game = sessions.get(event.senderID);
			if (!game) return;
			const text = (event.body || "").trim().toLowerCase();
			if (["cashout", "cash", "out"].includes(text)) {
				sessions.delete(event.senderID);
				const payout = Math.floor(game.bet * game.multi);
				const balance = await changeMoney(usersData, event.senderID, payout);
				return message.reply(frame("💸 CASHOUT সফল!", [
					`🔥 স্ট্রিক: ${game.streak} · মাল্টিপ্লায়ার: ${game.multi.toFixed(2)}x`,
					`🎉 পেলে: ${fmt(payout)} coin`,
					`💰 ব্যালেন্স: ${fmt(balance)} coin`
				]));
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
				return message.reply(frame("💥 HIGH-LOW শেষ!", [
					`🎲 ${game.current} → ${next} · ${reason}`,
					`😢 হারলে ${fmt(game.bet)} coin (স্ট্রিক ছিল ${game.streak})।`
				]));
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
