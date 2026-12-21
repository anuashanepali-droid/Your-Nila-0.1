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

	onStart: async function ({ message, event, args, usersData, commandName }) {
		try {
			const senderID = event.senderID;
			if (sessions.has(senderID))
				return message.reply(frame("🚀 CRASH", ["⚠️ তোমার একটা খেলা ইতিমধ্যে চলছে!", "👉 তাড়াতাড়ি cashout লিখে reply দাও!"]));
			const bet = Math.floor(Number(args[0]));
			if (!args[0] || !Number.isFinite(bet) || bet < MIN_BET || bet > MAX_BET)
				return message.reply(frame("🚀 CRASH", [`❌ বাজি ${fmt(MIN_BET)} – ${fmt(MAX_BET)} coin এর মধ্যে দাও।`, "👉 উদাহরণ: .crashgame 1000"]));
			const user = await usersData.get(senderID);
			if ((user.money || 0) < bet)
				return message.reply(frame("🚀 CRASH", [`❌ ব্যালেন্স কম! তোমার আছে ${fmt(user.money || 0)} coin।`]));
			await changeMoney(usersData, senderID, -bet);
			const game = { author: senderID, bet, crash: crashPoint(), startedAt: Date.now(), done: false };
			sessions.set(senderID, game);
			const crashInMs = (Math.log(game.crash) / GROWTH_PER_SEC) * 1000;
			game.timer = setTimeout(async () => {
				if (game.done) return;
				game.done = true;
				sessions.delete(senderID);
				try {
					await message.reply(frame("💥 CRASH!", [
						`📉 ${game.crash.toFixed(2)}x এ ক্র্যাশ করেছে!`,
						`😢 হারলে ${fmt(game.bet)} coin।`,
						"👉 পরেরবার আরেকটু তাড়াতাড়ি cashout করো!"
					]));
				} catch (e) {}
			}, Math.max(300, crashInMs));
			return message.reply(frame("🚀 CRASH শুরু!", [
				`🎰 বাজি: ${fmt(bet)} coin`,
				"📈 মাল্টিপ্লায়ার বাড়ছে... 1.00x ⬆️",
				"💥 যেকোনো মুহূর্তে ক্র্যাশ হতে পারে!",
				"👉 এই মেসেজে cashout লিখে reply দিলেই জেতা টাকা তোমার।",
				"⏱️ যত দেরি, তত বেশি লাভ — আবার তত বেশি ঝুঁকি!"
			]), (err, info) => {
				if (err || !info) return;
				global.GoatBot.onReply.set(info.messageID, { commandName, messageID: info.messageID, author: senderID });
			});
		} catch (e) {
			return message.reply("❌ কিছু একটা ভুল হলো, আবার চেষ্টা করো।");
		}
	},

	onReply: async function ({ message, event, usersData }) {
		try {
			const game = sessions.get(event.senderID);
			if (!game || game.done) return;
			const text = (event.body || "").trim().toLowerCase();
			if (!["cashout", "cash", "out"].includes(text))
				return message.reply("👉 cashout লিখে reply দাও, নাহলে ক্র্যাশ হয়ে যাবে!");
			const multi = multiplierAt(game);
			game.done = true;
			clearTimeout(game.timer);
			sessions.delete(event.senderID);
			if (multi >= game.crash)
				return message.reply(frame("💥 CRASH!", [`📉 ${game.crash.toFixed(2)}x এ ক্র্যাশ করেছে!`, `😢 একটু দেরি হয়ে গেল, হারলে ${fmt(game.bet)} coin।`]));
			const payout = Math.floor(game.bet * multi);
			const balance = await changeMoney(usersData, event.senderID, payout);
			return message.reply(frame("💸 CASHOUT সফল!", [
				`📈 মাল্টিপ্লায়ার: ${multi.toFixed(2)}x`,
				`🎉 পেলে: ${fmt(payout)} coin (লাভ ${fmt(payout - game.bet)})`,
				`💰 ব্যালেন্স: ${fmt(balance)} coin`
			]));
		} catch (e) {
			return message.reply("❌ কিছু একটা ভুল হলো, আবার চেষ্টা করো।");
		}
	}
};
