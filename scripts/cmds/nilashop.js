const { sendWithBanner, base, panel, roundRect, W, H } = require("./assets/gameBanner");
const { sendWithGif } = require("./assets/gifMaker");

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

const ITEM_COLORS = { charm: "#38bdf8", shield: "#818cf8", ticket: "#f472b6", crown: "#facc15", gem: "#a855f7", flower: "#fb7185", star: "#fbbf24", rocket: "#fb923c" };

function fitText(ctx, text, maxWidth) {
	let value = String(text);
	while (value.length > 1 && ctx.measureText(value).width > maxWidth) value = value.slice(0, -1);
	return value === String(text) ? value : value.slice(0, -1) + "…";
}

function drawItemIcon(ctx, item, cx, cy, r) {
	ctx.fillStyle = ITEM_COLORS[item.id] || "#a855f7";
	ctx.beginPath();
	ctx.arc(cx, cy, r, 0, Math.PI * 2);
	ctx.fill();
	ctx.strokeStyle = "rgba(255,255,255,0.85)";
	ctx.lineWidth = 3;
	ctx.stroke();
	ctx.fillStyle = "#1b0533";
	ctx.font = `bold ${Math.round(r * 1.05)}px BanglaFont, Sans`;
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	ctx.fillText(item.name[0], cx, cy + 2);
	ctx.textBaseline = "alphabetic";
}

function shopDraw(user, inv) {
	return (ctx, { W, H, base, panel, roundRect }) => {
		base(ctx, "NILA SHOP", `তোমার ব্যালেন্স: ${fmt(user.money || 0)} coin`);
		ITEMS.forEach((item, idx) => {
			const x = 50 + (idx % 4) * 226;
			const y = 165 + Math.floor(idx / 4) * 172;
			panel(ctx, x, y, 210, 156);
			ctx.fillStyle = "rgba(255,255,255,0.65)";
			ctx.font = "bold 20px BanglaFont, Sans";
			ctx.textAlign = "left";
			ctx.fillText(String(idx + 1), x + 16, y + 30);
			if (inv[item.id]) {
				ctx.fillStyle = "#4ade80";
				ctx.textAlign = "right";
				ctx.fillText(`× ${inv[item.id]}`, x + 194, y + 30);
			}
			drawItemIcon(ctx, item, x + 105, y + 58, 31);
			ctx.fillStyle = "#ffffff";
			ctx.font = "bold 25px BanglaFont, Sans";
			ctx.textAlign = "center";
			ctx.fillText(fitText(ctx, item.name, 192), x + 105, y + 112);
			ctx.fillStyle = "#fde68a";
			ctx.font = "bold 23px BanglaFont, Sans";
			ctx.fillText(`${fmt(item.price)} coin`, x + 105, y + 142);
		});
		ctx.fillStyle = "#e9d5ff";
		ctx.font = "24px BanglaFont, Sans";
		ctx.textAlign = "center";
		ctx.fillText("কিনতে: .nilashop buy <নাম/নম্বর> [পরিমাণ]", W / 2, 548);
	};
}

function tradeDraw(item, qty, amount, balance, isBuy) {
	return (ctx, { W, H, base, panel, roundRect }) => {
		base(ctx, isBuy ? "কেনা হলো!" : "বিক্রি হলো!", item.name);
		panel(ctx, 250, 175, 500, 345);
		drawItemIcon(ctx, item, W / 2, 285, 62);
		ctx.textAlign = "center";
		ctx.fillStyle = "#ffffff";
		ctx.font = "bold 38px BanglaFont, Sans";
		ctx.fillText(fitText(ctx, `${item.name} × ${qty}`, 450), W / 2, 395);
		ctx.fillStyle = isBuy ? "#fda4af" : "#4ade80";
		ctx.font = "bold 32px BanglaFont, Sans";
		ctx.fillText(isBuy ? `খরচ: ${fmt(amount)} coin` : `পেলে: ${fmt(amount)} coin`, W / 2, 450);
		ctx.fillStyle = "#fde68a";
		ctx.font = "bold 30px BanglaFont, Sans";
		ctx.fillText(`ব্যালেন্স: ${fmt(balance)} coin`, W / 2, 498);
	};
}

function inventoryDraw(owned, inv, total) {
	return (ctx, { W, H, base, panel, roundRect }) => {
		base(ctx, "INVENTORY", owned.length ? `মোট মূল্য: ${fmt(total)} coin` : "তোমার কাছে এখনো কিছু নেই");
		if (!owned.length) {
			panel(ctx, 220, 220, 560, 220);
			ctx.fillStyle = "#ffffff";
			ctx.font = "bold 34px BanglaFont, Sans";
			ctx.textAlign = "center";
			ctx.fillText("ব্যাগটা এখনো খালি!", W / 2, 315);
			ctx.fillStyle = "#e9d5ff";
			ctx.font = "26px BanglaFont, Sans";
			ctx.fillText("কেনাকাটা করতে: .nilashop", W / 2, 370);
			return;
		}
		owned.forEach((item, idx) => {
			const x = 55 + (idx % 2) * 465;
			const y = 165 + Math.floor(idx / 2) * 92;
			panel(ctx, x, y, 425, 80);
			drawItemIcon(ctx, item, x + 48, y + 40, 27);
			ctx.textAlign = "left";
			ctx.fillStyle = "#ffffff";
			ctx.font = "bold 27px BanglaFont, Sans";
			ctx.fillText(fitText(ctx, `${item.name} × ${inv[item.id]}`, 320), x + 92, y + 38);
			ctx.fillStyle = "#fde68a";
			ctx.font = "23px BanglaFont, Sans";
			ctx.fillText(`${fmt(item.price * inv[item.id])} coin`, x + 92, y + 68);
		});
		ctx.fillStyle = "#e9d5ff";
		ctx.font = "24px BanglaFont, Sans";
		ctx.textAlign = "center";
		ctx.fillText("বিক্রি করতে: .nilashop sell <নাম> (অর্ধেক দামে)", W / 2, 548);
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

function sparkleOverlay(ctx, t) {
	for (let k = 0; k < 28; k++) {
		const x = 55 + ((k * 173) % 890);
		const y = 150 + ((k * 97) % 385);
		const phase = Math.sin(t * Math.PI * 4 + k * 1.7);
		const s = 5 + Math.max(0, phase) * 11;
		ctx.save();
		ctx.translate(x, y);
		ctx.rotate(t * Math.PI + k);
		ctx.globalAlpha = 0.25 + Math.max(0, phase) * 0.75;
		ctx.fillStyle = k % 3 ? "#fde68a" : "#f0abfc";
		ctx.beginPath();
		ctx.moveTo(0, -s);
		ctx.lineTo(s * 0.28, -s * 0.28);
		ctx.lineTo(s, 0);
		ctx.lineTo(s * 0.28, s * 0.28);
		ctx.lineTo(0, s);
		ctx.lineTo(-s * 0.28, s * 0.28);
		ctx.lineTo(-s, 0);
		ctx.lineTo(-s * 0.28, -s * 0.28);
		ctx.closePath();
		ctx.fill();
		ctx.restore();
	}
	ctx.globalAlpha = 1;
}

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

	onStart: async function ({ message, event, args, usersData, api }) {
		try {
			const senderID = event.senderID;
			const user = await usersData.get(senderID);
			user.data = user.data || {};
			user.data.inventory = user.data.inventory || {};
			const inv = user.data.inventory;
			const sub = (args[0] || "list").toLowerCase();

			if (sub === "inventory" || sub === "inv") {
				const owned = ITEMS.filter(i => (inv[i.id] || 0) > 0);
				if (!owned.length) {
					const body = frame("🎒 INVENTORY", ["😢 তোমার কাছে এখনো কিছু নেই।", "👉 কেনাকাটা করতে: .nilashop"]);
					return sendGameGif(message, body, "nilashop", inventoryDraw([], inv, 0), sparkleOverlay);
				}
				const total = owned.reduce((s, i) => s + i.price * inv[i.id], 0);
				const body = frame("🎒 INVENTORY", [
					...owned.map(i => `${i.emoji} ${i.name} × ${inv[i.id]} (${fmt(i.price * inv[i.id])} coin)`),
					"─────────",
					`💎 মোট মূল্য: ${fmt(total)} coin`,
					"👉 বিক্রি করতে: .nilashop sell <নাম> (অর্ধেক দামে)"
				]);
				return sendGameGif(message, body, "nilashop", inventoryDraw(owned, inv, total), sparkleOverlay);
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
					const body = frame("🛍️ কেনা হলো!", [
						`${item.emoji} ${item.name} × ${qty}`,
						`💸 খরচ: ${fmt(cost)} coin`,
						`💰 ব্যালেন্স: ${fmt((user.money || 0) - cost)} coin`,
						"🎒 দেখতে: .nilashop inventory"
					]);
					return sendGameGif(message, body, "nilashop", tradeDraw(item, qty, cost, (user.money || 0) - cost, true), sparkleOverlay, null, { api, unsend: true });
				}
				if ((inv[item.id] || 0) < qty)
					return message.reply(frame("🛍️ NILA SHOP", [`❌ তোমার কাছে ${item.emoji} ${item.name} আছে মাত্র ${inv[item.id] || 0}টা।`]));
				const gain = Math.floor(item.price * qty * 0.5);
				inv[item.id] -= qty;
				if (inv[item.id] <= 0) delete inv[item.id];
				await usersData.set(senderID, { money: (user.money || 0) + gain, data: user.data });
				const body = frame("💸 বিক্রি হলো!", [
					`${item.emoji} ${item.name} × ${qty}`,
					`🎉 পেলে: ${fmt(gain)} coin (অর্ধেক দামে)`,
					`💰 ব্যালেন্স: ${fmt((user.money || 0) + gain)} coin`
				]);
				return sendGameGif(message, body, "nilashop", tradeDraw(item, qty, gain, (user.money || 0) + gain, false), sparkleOverlay, null, { api, unsend: true });
			}

			const body = frame("🛍️ NILA SHOP", [
				`💰 তোমার ব্যালেন্স: ${fmt(user.money || 0)} coin`,
				"─────────",
				...ITEMS.map((i, idx) => `${idx + 1}. ${i.emoji} ${i.name} — ${fmt(i.price)} coin\n│    ${i.desc}${inv[i.id] ? ` (তোমার আছে ${inv[i.id]}টা)` : ""}`),
				"─────────",
				"👉 কিনতে: .nilashop buy <নাম/নম্বর> [পরিমাণ]",
				"👉 বিক্রি: .nilashop sell <নাম> · 🎒 .nilashop inventory"
			]);
			return sendGameGif(message, body, "nilashop", shopDraw(user, inv), sparkleOverlay);
		} catch (e) {
			return message.reply("❌ কিছু একটা ভুল হলো, আবার চেষ্টা করো।");
		}
	}
};
