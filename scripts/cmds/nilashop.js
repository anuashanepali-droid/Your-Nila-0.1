const { sendWithBanner, base, panel, roundRect, W, H } = require("./assets/gameBanner");
const { sendWithGif } = require("./assets/gifMaker");

const ITEMS = [
	{ id: "charm", emoji: "🧿", name: "Lucky Charm", price: 5000, desc: "A lucky charm (collectible)" },
	{ id: "shield", emoji: "🛡️", name: "Nila Shield", price: 20000, desc: "Nila's shield (collectible)" },
	{ id: "ticket", emoji: "🎟️", name: "Lucky Ticket", price: 2000, desc: "A lucky ticket (collectible)" },
	{ id: "crown", emoji: "👑", name: "Golden Crown", price: 100000, desc: "A golden crown (royal collectible)" },
	{ id: "gem", emoji: "💎", name: "Nila Gem", price: 50000, desc: "A sparkling Nila gem" },
	{ id: "flower", emoji: "🌸", name: "Sakura Flower", price: 1000, desc: "A sweet sakura flower" },
	{ id: "star", emoji: "⭐", name: "Wish Star", price: 15000, desc: "A wish-granting star" },
	{ id: "rocket", emoji: "🚀", name: "Mini Rocket", price: 75000, desc: "A toy rocket, dream of going to the moon" }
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
		base(ctx, "NILA SHOP", `Your balance: ${fmt(user.money || 0)} coin`);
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
		ctx.fillText("Buy: .nilashop buy <name/number> [qty]", W / 2, 548);
	};
}

function tradeDraw(item, qty, amount, balance, isBuy) {
	return (ctx, { W, H, base, panel, roundRect }) => {
		base(ctx, isBuy ? "PURCHASED!" : "SOLD!", item.name);
		panel(ctx, 250, 175, 500, 345);
		drawItemIcon(ctx, item, W / 2, 285, 62);
		ctx.textAlign = "center";
		ctx.fillStyle = "#ffffff";
		ctx.font = "bold 38px BanglaFont, Sans";
		ctx.fillText(fitText(ctx, `${item.name} × ${qty}`, 450), W / 2, 395);
		ctx.fillStyle = isBuy ? "#fda4af" : "#4ade80";
		ctx.font = "bold 32px BanglaFont, Sans";
		ctx.fillText(isBuy ? `Cost: ${fmt(amount)} coin` : `You received: ${fmt(amount)} coin`, W / 2, 450);
		ctx.fillStyle = "#fde68a";
		ctx.font = "bold 30px BanglaFont, Sans";
		ctx.fillText(`Balance: ${fmt(balance)} coin`, W / 2, 498);
	};
}

function inventoryDraw(owned, inv, total) {
	return (ctx, { W, H, base, panel, roundRect }) => {
		base(ctx, "INVENTORY", owned.length ? `Total value: ${fmt(total)} coin` : "You don't own anything yet");
		if (!owned.length) {
			panel(ctx, 220, 220, 560, 220);
			ctx.fillStyle = "#ffffff";
			ctx.font = "bold 34px BanglaFont, Sans";
			ctx.textAlign = "center";
			ctx.fillText("Your bag is still empty!", W / 2, 315);
			ctx.fillStyle = "#e9d5ff";
			ctx.font = "26px BanglaFont, Sans";
			ctx.fillText("Shop now: .nilashop", W / 2, 370);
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
		ctx.fillText("Sell: .nilashop sell <name> (at half price)", W / 2, 548);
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
					const body = frame("🎒 INVENTORY", ["😢 You don't own anything yet.", "👉 Shop now: .nilashop"]);
					return sendGameGif(message, body, "nilashop", inventoryDraw([], inv, 0), sparkleOverlay);
				}
				const total = owned.reduce((s, i) => s + i.price * inv[i.id], 0);
				const body = frame("🎒 INVENTORY", [
					...owned.map(i => `${i.emoji} ${i.name} × ${inv[i.id]} (${fmt(i.price * inv[i.id])} coin)`),
					"─────────",
					`💎 Total value: ${fmt(total)} coin`,
					"👉 Sell: .nilashop sell <name> (at half price)"
				]);
				return sendGameGif(message, body, "nilashop", inventoryDraw(owned, inv, total), sparkleOverlay);
			}

			if (sub === "buy" || sub === "sell") {
				const item = findItem((args[1] || "").toLowerCase());
				const qty = Math.floor(Number(args[2] || 1));
				if (!item || !Number.isFinite(qty) || qty < 1 || qty > 100)
					return message.reply(frame("🛍️ NILA SHOP", ["❌ Enter a valid item name/number and quantity (1-100).", `👉 Example: .nilashop ${sub} charm 2`]));
				if (sub === "buy") {
					const cost = item.price * qty;
					if ((user.money || 0) < cost)
						return message.reply(frame("🛍️ NILA SHOP", [`❌ Not enough balance! You need ${fmt(cost)} coin, you have ${fmt(user.money || 0)} coin.`]));
					inv[item.id] = (inv[item.id] || 0) + qty;
					await usersData.set(senderID, { money: (user.money || 0) - cost, data: user.data });
					const body = frame("🛍️ PURCHASED!", [
						`${item.emoji} ${item.name} × ${qty}`,
						`💸 Cost: ${fmt(cost)} coin`,
						`💰 Balance: ${fmt((user.money || 0) - cost)} coin`,
						"🎒 View: .nilashop inventory"
					]);
					return sendGameGif(message, body, "nilashop", tradeDraw(item, qty, cost, (user.money || 0) - cost, true), sparkleOverlay, null, { api, unsend: true });
				}
				if ((inv[item.id] || 0) < qty)
					return message.reply(frame("🛍️ NILA SHOP", [`❌ You only have ${inv[item.id] || 0} × ${item.emoji} ${item.name}.`]));
				const gain = Math.floor(item.price * qty * 0.5);
				inv[item.id] -= qty;
				if (inv[item.id] <= 0) delete inv[item.id];
				await usersData.set(senderID, { money: (user.money || 0) + gain, data: user.data });
				const body = frame("💸 SOLD!", [
					`${item.emoji} ${item.name} × ${qty}`,
					`🎉 You received: ${fmt(gain)} coin (at half price)`,
					`💰 Balance: ${fmt((user.money || 0) + gain)} coin`
				]);
				return sendGameGif(message, body, "nilashop", tradeDraw(item, qty, gain, (user.money || 0) + gain, false), sparkleOverlay, null, { api, unsend: true });
			}

			const body = frame("🛍️ NILA SHOP", [
				`💰 Your balance: ${fmt(user.money || 0)} coin`,
				"─────────",
				...ITEMS.map((i, idx) => `${idx + 1}. ${i.emoji} ${i.name} — ${fmt(i.price)} coin\n│    ${i.desc}${inv[i.id] ? ` (you own ${inv[i.id]})` : ""}`),
				"─────────",
				"👉 Buy: .nilashop buy <name/number> [qty]",
				"👉 Sell: .nilashop sell <name> · 🎒 .nilashop inventory"
			]);
			return sendGameGif(message, body, "nilashop", shopDraw(user, inv), sparkleOverlay);
		} catch (e) {
			return message.reply("❌ Something went wrong, please try again.");
		}
	}
};
