const { sendWithBanner, base, panel, roundRect, W, H } = require("./assets/gameBanner");
const { sendWithGif } = require("./assets/gifMaker");

const PETS = {
	cat: { emoji: "🐱", name: "Cat", atk: 8, hp: 80 },
	dog: { emoji: "🐶", name: "Dog", atk: 10, hp: 100 },
	bird: { emoji: "🦜", name: "Bird", atk: 7, hp: 60 },
	rabbit: { emoji: "🐰", name: "Rabbit", atk: 6, hp: 70 },
	fox: { emoji: "🦊", name: "Fox", atk: 12, hp: 90 },
	dragon: { emoji: "🐲", name: "Dragon", atk: 15, hp: 120 }
};
const WIN_REWARD = 2000;

const fmt = n => Math.floor(n).toLocaleString("en-US");
const frame = (title, lines) => `╭─「 ${title} 」\n${lines.map(l => `│ ${l}`).join("\n")}\n╰───────────✦`;

function fighter(ownerName, pet) {
	const base = PETS[pet.type] || PETS.cat;
	const maxHp = base.hp + pet.level * 10;
	return {
		ownerName,
		pet,
		emoji: base.emoji,
		name: pet.name,
		level: pet.level,
		atk: base.atk + pet.level * 2,
		maxHp,
		hp: maxHp
	};
}

function gainExp(pet, amount) {
	pet.exp = (pet.exp || 0) + amount;
	while (pet.exp >= pet.level * 100) {
		pet.exp -= pet.level * 100;
		pet.level++;
	}
}

const PET_COLORS = { cat: "#f59e0b", dog: "#d97706", bird: "#38bdf8", rabbit: "#f9a8d4", fox: "#f97316", dragon: "#22c55e" };

function fitText(ctx, text, maxWidth) {
	let value = String(text);
	while (value.length > 1 && ctx.measureText(value).width > maxWidth) value = value.slice(0, -1);
	return value === String(text) ? value : value.slice(0, -1) + "…";
}

function drawPetHead(ctx, type, cx, cy, s) {
	const color = PET_COLORS[type] || "#a855f7";
	ctx.fillStyle = color;
	if (type === "rabbit") {
		for (const side of [-1, 1]) {
			ctx.beginPath();
			ctx.ellipse(cx + side * 34 * s, cy - 118 * s, 21 * s, 62 * s, side * 0.18, 0, Math.PI * 2);
			ctx.fill();
		}
	} else if (type === "dog") {
		for (const side of [-1, 1]) {
			ctx.beginPath();
			ctx.ellipse(cx + side * 70 * s, cy - 28 * s, 23 * s, 52 * s, side * 0.25, 0, Math.PI * 2);
			ctx.fill();
		}
	} else if (type !== "bird") {
		for (const side of [-1, 1]) {
			ctx.beginPath();
			ctx.moveTo(cx + side * 62 * s, cy - 52 * s);
			ctx.lineTo(cx + side * 46 * s, cy - 122 * s);
			ctx.lineTo(cx + side * 12 * s, cy - 80 * s);
			ctx.closePath();
			ctx.fill();
		}
	}
	ctx.beginPath();
	ctx.arc(cx, cy, 68 * s, 0, Math.PI * 2);
	ctx.fill();
	if (type === "bird") {
		ctx.strokeStyle = color;
		ctx.lineWidth = 8 * s;
		ctx.lineCap = "round";
		for (const dx of [-20, 0, 20]) {
			ctx.beginPath();
			ctx.moveTo(cx + dx * 0.4 * s, cy - 64 * s);
			ctx.lineTo(cx + dx * s, cy - 98 * s);
			ctx.stroke();
		}
		ctx.fillStyle = "#facc15";
		ctx.beginPath();
		ctx.moveTo(cx - 18 * s, cy + 4 * s);
		ctx.lineTo(cx + 18 * s, cy + 4 * s);
		ctx.lineTo(cx, cy + 32 * s);
		ctx.closePath();
		ctx.fill();
	} else {
		ctx.fillStyle = "rgba(255,255,255,0.55)";
		ctx.beginPath();
		ctx.ellipse(cx, cy + 28 * s, 35 * s, 25 * s, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = "#7c2d12";
		ctx.beginPath();
		ctx.ellipse(cx, cy + 15 * s, 10 * s, 7 * s, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.strokeStyle = "#7c2d12";
		ctx.lineWidth = 4 * s;
		ctx.lineCap = "round";
		ctx.beginPath();
		ctx.arc(cx, cy + 24 * s, 15 * s, 0.15 * Math.PI, 0.85 * Math.PI);
		ctx.stroke();
	}
	ctx.fillStyle = "#1b0533";
	for (const side of [-1, 1]) {
		ctx.beginPath();
		ctx.arc(cx + side * 27 * s, cy - 14 * s, 7.5 * s, 0, Math.PI * 2);
		ctx.fill();
	}
}


const clamp01 = n => Math.max(0, Math.min(1, n));
const easeOut = t => 1 - Math.pow(1 - t, 3);

function sendGameGif(message, body, name, draw, overlay, callback, options) {
	return sendWithGif(message, body, name, (ctx, t, i) => {
		draw(ctx, { W, H, base, panel, roundRect }, t, i);
		if (overlay) overlay(ctx, t, i);
	}, 14, 90, callback, options, cb => sendWithBanner(message, body, name, (ctx, helpers) => draw(ctx, helpers, 1, 0), cb));
}

function impactOverlay(ctx, t) {
	if (t >= 0.98) return;
	ctx.save();
	ctx.translate(W / 2, 330);
	ctx.rotate(t * Math.PI * 1.5);
	ctx.globalAlpha = Math.sin(clamp01(t) * Math.PI) * 0.95;
	for (let k = 0; k < 10; k++) {
		ctx.rotate(Math.PI / 5);
		ctx.fillStyle = k % 2 ? "#facc15" : "#f97316";
		ctx.beginPath();
		ctx.moveTo(0, -58);
		ctx.lineTo(13, -18);
		ctx.lineTo(58, 0);
		ctx.lineTo(13, 18);
		ctx.lineTo(0, 58);
		ctx.lineTo(-13, 18);
		ctx.lineTo(-58, 0);
		ctx.lineTo(-13, -18);
		ctx.closePath();
		ctx.fill();
	}
	ctx.restore();
	ctx.globalAlpha = 1;
}

function battleDraw(a, b, winner, progress = 1) {
	return (ctx, { W, H, base, panel, roundRect }) => {
		base(ctx, "PET BATTLE", winner ? `${winner.name} won!` : "Draw! Both are equally strong");
		const fighters = [
			{ f: a, x: 50 },
			{ f: b, x: 565 }
		];
		for (const { f, x } of fighters) {
			const isWinner = winner === f;
			panel(ctx, x, 170, 385, 345);
			if (isWinner) {
				ctx.strokeStyle = "#facc15";
				ctx.lineWidth = 5;
				ctx.shadowColor = "#facc15";
				ctx.shadowBlur = 18;
				roundRect(ctx, x, 170, 385, 345, 24);
				ctx.stroke();
				ctx.shadowBlur = 0;
				ctx.fillStyle = "#facc15";
				roundRect(ctx, x + 122, 152, 140, 40, 20);
				ctx.fill();
				ctx.fillStyle = "#1b0533";
				ctx.font = "bold 23px BanglaFont, Sans";
				ctx.textAlign = "center";
				ctx.fillText("WINNER", x + 192, 180);
			}
			ctx.globalAlpha = winner && !isWinner ? 0.72 : 1;
			const lunge = (x < W / 2 ? 1 : -1) * Math.max(0, Math.sin(progress * Math.PI * 4 + (x < W / 2 ? 0 : Math.PI))) * 30 * (1 - progress * 0.55);
			drawPetHead(ctx, f.pet.type, x + 192 + lunge, 282 - Math.abs(Math.sin(progress * Math.PI * 4)) * 8, 0.92);
			ctx.textAlign = "center";
			ctx.fillStyle = "#ffffff";
			ctx.font = "bold 36px BanglaFont, Sans";
			ctx.fillText(fitText(ctx, f.name, 345), x + 192, 392);
			ctx.fillStyle = "#e9d5ff";
			ctx.font = "24px BanglaFont, Sans";
			ctx.fillText(fitText(ctx, `${f.ownerName} · Level ${f.level} · ATK ${f.atk}`, 345), x + 192, 428);
			ctx.textAlign = "left";
			ctx.font = "bold 23px BanglaFont, Sans";
			ctx.fillStyle = "#fda4af";
			ctx.fillText("HP", x + 35, 462);
			ctx.textAlign = "right";
			const shownHp = Math.round(f.maxHp * (1 - (1 - (f.maxHp > 0 ? f.hp / f.maxHp : 0)) * easeOut(progress)));
			ctx.fillText(`${shownHp}/${f.maxHp}`, x + 350, 462);
			ctx.fillStyle = "rgba(255,255,255,0.16)";
			roundRect(ctx, x + 35, 474, 315, 24, 12);
			ctx.fill();
			const ratio = 1 - (1 - (f.maxHp > 0 ? f.hp / f.maxHp : 0)) * easeOut(progress);
			if (ratio > 0) {
				ctx.fillStyle = ratio > 0.5 ? "#4ade80" : ratio > 0.25 ? "#facc15" : "#f87171";
				roundRect(ctx, x + 35, 474, Math.max(24, 315 * ratio), 24, 12);
				ctx.fill();
			}
			ctx.globalAlpha = 1;
		}
		ctx.fillStyle = "#db2777";
		ctx.beginPath();
		ctx.arc(W / 2, 330, 47, 0, Math.PI * 2);
		ctx.fill();
		ctx.strokeStyle = "rgba(255,255,255,0.9)";
		ctx.lineWidth = 4;
		ctx.stroke();
		ctx.fillStyle = "#ffffff";
		ctx.font = "bold 36px BanglaFont, Sans";
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.fillText("VS", W / 2, 332);
		ctx.textBaseline = "alphabetic";
		ctx.fillStyle = "#fde68a";
		ctx.font = "bold 26px BanglaFont, Sans";
		ctx.fillText(winner ? `Prize: ${fmt(WIN_REWARD)} coins · EXP +30` : "Both earned EXP", W / 2, 555);
	};
}

module.exports = {
	config: {
		name: "battlepet",
		version: "1.0",
		author: "JABED",
		countDown: 3,
		role: 0,
		description: { en: "Battle your pet against another user's pet" },
		category: "game",
		guide: { en: "   {pn} @mention: Battle pets (adopt one first with .petcare)" }
	},

	onStart: async function ({ message, event, usersData, api }) {
		try {
			const senderID = event.senderID;
			const mentions = Object.keys(event.mentions || {});
			const opponentID = mentions.find(id => id !== senderID);
			if (!opponentID)
				return message.reply(frame("⚔️ PET BATTLE", ["👉 Mention the user whose pet you want to battle.", "👉 Example: .battlepet @friend"]));
			const [me, opponent] = await Promise.all([usersData.get(senderID), usersData.get(opponentID)]);
			me.data = me.data || {};
			opponent.data = opponent.data || {};
			if (!me.data.pet)
				return message.reply(frame("⚔️ PET BATTLE", ["😢 You don't have a pet yet!", "👉 Adopt one first: .petcare adopt"]));
			if (!opponent.data.pet)
				return message.reply(frame("⚔️ PET BATTLE", [`😢 ${opponent.name || "Your opponent"} has no pet, so the battle can't start.`]));
			const a = fighter(me.name || "You", me.data.pet);
			const b = fighter(opponent.name || "Opponent", opponent.data.pet);
			const log = [
				`${a.emoji} ${a.name} (Lv.${a.level} · ❤️${a.maxHp} · ⚔️${a.atk})`,
				"        🆚",
				`${b.emoji} ${b.name} (Lv.${b.level} · ❤️${b.maxHp} · ⚔️${b.atk})`,
				"─────────"
			];
			let attacker = Math.random() < 0.5 ? a : b;
			let defender = attacker === a ? b : a;
			let round = 0;
			while (a.hp > 0 && b.hp > 0 && round < 30) {
				round++;
				const crit = Math.random() < 0.15;
				const damage = Math.max(1, Math.round(attacker.atk * (0.8 + Math.random() * 0.5) * (crit ? 1.8 : 1)));
				defender.hp = Math.max(0, defender.hp - damage);
				log.push(`⚔️ ${attacker.emoji} ${attacker.name} dealt ${damage} damage${crit ? " 💥CRIT!" : ""} → ${defender.emoji} HP ${defender.hp}/${defender.maxHp}`);
				[attacker, defender] = [defender, attacker];
			}
			const winner = a.hp === b.hp ? null : a.hp > b.hp ? a : b;
			const loser = winner === a ? b : a;
			gainExp(me.data.pet, winner === a ? 30 : 10);
			gainExp(opponent.data.pet, winner === b ? 30 : 10);
			if (winner === a) me.money = (me.money || 0) + WIN_REWARD;
			if (winner === b) opponent.money = (opponent.money || 0) + WIN_REWARD;
			await usersData.set(senderID, { money: me.money || 0, data: me.data });
			await usersData.set(opponentID, { money: opponent.money || 0, data: opponent.data });
			const body = !winner ? frame("⚔️ PET BATTLE", [...log, "─────────", "🤝 Draw! Both are equally strong."]) : frame("⚔️ PET BATTLE", [
				...log,
				"─────────",
				`🏆 ${winner.emoji} ${winner.name} won! (${winner.ownerName})`,
				`💰 Prize: ${fmt(WIN_REWARD)} coins · ⭐ EXP +30`,
				`🥀 ${loser.emoji} ${loser.name} lost, but still earned EXP +10.`
			]);
			return sendGameGif(message, body, "battlepet", (ctx, helpers, t) => battleDraw(a, b, winner, t)(ctx, helpers), impactOverlay, null, { api, unsend: true });
		} catch (e) {
			return message.reply("❌ Something went wrong, please try again.");
		}
	}
};
