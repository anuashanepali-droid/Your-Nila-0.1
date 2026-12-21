const ITEMS = [
	{ id: "charm", emoji: "🧿", name: "Lucky Charm", price: 5000, desc: "ভাগ্যের তাবিজ (সাজের জিনিস)" },
	{ id: "shield", emoji: "🛡️", name: "Nila Shield", price: 20000, desc: "নীলার ঢাল (সাজের জিনিস)" },
	{ id: "ticket", emoji: "🎟️", name: "Lucky Ticket", price: 2000, desc: "ভাগ্যবান টিকিট (সংগ্রহের জিনিস)" },
	{ id: "crown", emoji: "👑", name: "Golden Crown", price: 100000, desc: "সোনার মুকুট (রাজকীয় সাজ)" },
	{ id: "gem", emoji: "💎", name: "Nila Gem", price: 50000, desc: "ঝলমলে নীলা রত্ন" },
	{ id: "flower", emoji: "🌸", name: "Sakura Flower", price: 1000, desc: "মিষ্টি সাকুরা ফুল" },
	{ id: "star", emoji: "⭐", name: "Wish Star", price: 15000, desc: "ইচ্ছাপূরণের তারা" },
	{ id: "rocket", emoji: "🚀", name: "Mini Rocket", price: 75000, desc: "খেলনা রকেট, চাঁদে যাওয়ার স্বপ্ন" }
];

const fmt = n => Math.floor(n).toLocaleString("en-US");
const frame = (title, lines) => `╭─「 ${title} 」\n${lines.map(l => `│ ${l}`).join("\n")}\n╰───────────✦`;
const findItem = key => ITEMS.find(i => i.id === key) || ITEMS[parseInt(key) - 1];

module.exports = {
	config: {
		name: "nilashop",
		version: "1.0",
		author: "JABED",
		countDown: 3,
		role: 0,
		description: { en: "Buy and sell collectible items with coins" },
		category: "game",
		guide: { en: "   {pn}: View shop\n   {pn} buy <item> [qty]: Buy item\n   {pn} sell <item> [qty]: Sell back at 50%\n   {pn} inventory: Your items" }
	},

	onStart: async function ({ message, event, args, usersData }) {
		try {
			const senderID = event.senderID;
			const user = await usersData.get(senderID);
			user.data = user.data || {};
			user.data.inventory = user.data.inventory || {};
			const inv = user.data.inventory;
			const sub = (args[0] || "list").toLowerCase();

			if (sub === "inventory" || sub === "inv") {
				const owned = ITEMS.filter(i => (inv[i.id] || 0) > 0);
				if (!owned.length)
					return message.reply(frame("🎒 INVENTORY", ["😢 তোমার কাছে এখনো কিছু নেই।", "👉 কেনাকাটা করতে: .nilashop"]));
				const total = owned.reduce((s, i) => s + i.price * inv[i.id], 0);
				return message.reply(frame("🎒 INVENTORY", [
					...owned.map(i => `${i.emoji} ${i.name} × ${inv[i.id]} (${fmt(i.price * inv[i.id])} coin)`),
					"─────────",
					`💎 মোট মূল্য: ${fmt(total)} coin`,
					"👉 বিক্রি করতে: .nilashop sell <নাম> (অর্ধেক দামে)"
				]));
			}

			if (sub === "buy" || sub === "sell") {
				const item = findItem((args[1] || "").toLowerCase());
				const qty = Math.floor(Number(args[2] || 1));
				if (!item || !Number.isFinite(qty) || qty < 1 || qty > 100)
					return message.reply(frame("🛍️ NILA SHOP", ["❌ সঠিক জিনিসের নাম/নম্বর আর পরিমাণ (1-100) দাও।", `👉 উদাহরণ: .nilashop ${sub} charm 2`]));
				if (sub === "buy") {
					const cost = item.price * qty;
					if ((user.money || 0) < cost)
						return message.reply(frame("🛍️ NILA SHOP", [`❌ ব্যালেন্স কম! লাগবে ${fmt(cost)} coin, তোমার আছে ${fmt(user.money || 0)} coin।`]));
					inv[item.id] = (inv[item.id] || 0) + qty;
					await usersData.set(senderID, { money: (user.money || 0) - cost, data: user.data });
					return message.reply(frame("🛍️ কেনা হলো!", [
						`${item.emoji} ${item.name} × ${qty}`,
						`💸 খরচ: ${fmt(cost)} coin`,
						`💰 ব্যালেন্স: ${fmt((user.money || 0) - cost)} coin`,
						"🎒 দেখতে: .nilashop inventory"
					]));
				}
				if ((inv[item.id] || 0) < qty)
					return message.reply(frame("🛍️ NILA SHOP", [`❌ তোমার কাছে ${item.emoji} ${item.name} আছে মাত্র ${inv[item.id] || 0}টা।`]));
				const gain = Math.floor(item.price * qty * 0.5);
				inv[item.id] -= qty;
				if (inv[item.id] <= 0) delete inv[item.id];
				await usersData.set(senderID, { money: (user.money || 0) + gain, data: user.data });
				return message.reply(frame("💸 বিক্রি হলো!", [
					`${item.emoji} ${item.name} × ${qty}`,
					`🎉 পেলে: ${fmt(gain)} coin (অর্ধেক দামে)`,
					`💰 ব্যালেন্স: ${fmt((user.money || 0) + gain)} coin`
				]));
			}

			return message.reply(frame("🛍️ NILA SHOP", [
				`💰 তোমার ব্যালেন্স: ${fmt(user.money || 0)} coin`,
				"─────────",
				...ITEMS.map((i, idx) => `${idx + 1}. ${i.emoji} ${i.name} — ${fmt(i.price)} coin\n│    ${i.desc}${inv[i.id] ? ` (তোমার আছে ${inv[i.id]}টা)` : ""}`),
				"─────────",
				"👉 কিনতে: .nilashop buy <নাম/নম্বর> [পরিমাণ]",
				"👉 বিক্রি: .nilashop sell <নাম> · 🎒 .nilashop inventory"
			]));
		} catch (e) {
			return message.reply("❌ কিছু একটা ভুল হলো, আবার চেষ্টা করো।");
		}
	}
};
