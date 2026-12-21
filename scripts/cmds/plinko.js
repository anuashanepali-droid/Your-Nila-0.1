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

	onStart: async function ({ message, event, args, usersData }) {
		try {
			const senderID = event.senderID;
			const bet = Math.floor(Number(args[0]));
			const risk = ["low", "mid", "high"].includes((args[1] || "").toLowerCase()) ? args[1].toLowerCase() : "mid";
			if (!args[0] || !Number.isFinite(bet) || bet < MIN_BET || bet > MAX_BET)
				return message.reply(frame("🎯 PLINKO", [
					`❌ বাজি ${fmt(MIN_BET)} – ${fmt(MAX_BET)} coin এর মধ্যে দাও।`,
					"👉 উদাহরণ: .plinko 1000 high",
					"🟢 low = কম ঝুঁকি · 🟡 mid = মাঝারি · 🔴 high = বেশি ঝুঁকি, বেশি লাভ"
				]));
			const user = await usersData.get(senderID);
			if ((user.money || 0) < bet)
				return message.reply(frame("🎯 PLINKO", [`❌ ব্যালেন্স কম! তোমার আছে ${fmt(user.money || 0)} coin।`]));
			await changeMoney(usersData, senderID, -bet);
			let slot = 0;
			const board = [];
			for (let row = 0; row < ROWS; row++) {
				if (Math.random() < 0.5) slot++;
				const pegs = Array.from({ length: row + 2 }, (_, i) => i === slot ? "🔴" : "⚪").join(" ");
				board.push(" ".repeat(ROWS - row) + pegs);
			}
			const multi = TABLES[risk][slot];
			const payout = Math.floor(bet * multi);
			const balance = payout > 0 ? await changeMoney(usersData, senderID, payout) : (await usersData.get(senderID)).money || 0;
			const slots = TABLES[risk].map((m, i) => i === slot ? `[${m}x]` : `${m}x`).join(" ");
			const result = payout > bet ? `🎉 জিতলে! পেলে ${fmt(payout)} coin (লাভ ${fmt(payout - bet)})`
				: payout === bet ? "🤝 বাজি ফেরত পেলে।"
				: `😢 পেলে মাত্র ${fmt(payout)} coin (ক্ষতি ${fmt(bet - payout)})`;
			return message.reply(frame("🎯 PLINKO", [
				`🎰 বাজি: ${fmt(bet)} coin · ঝুঁকি: ${risk.toUpperCase()}`,
				...board,
				slots,
				"─────────",
				`🎯 বল পড়লো ${multi}x স্লটে!`,
				result,
				`💰 ব্যালেন্স: ${fmt(balance)} coin`
			]));
		} catch (e) {
			return message.reply("❌ কিছু একটা ভুল হলো, আবার চেষ্টা করো।");
		}
	}
};
