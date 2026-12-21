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
const ADOPT_COST = 1000;
const FEED_COST = 100;
const HOUR = 60 * 60 * 1000;

const fmt = n => Math.floor(n).toLocaleString("en-US");
const frame = (title, lines) => `╭─「 ${title} 」\n${lines.map(l => `│ ${l}`).join("\n")}\n╰───────────✦`;
const clamp = n => Math.max(0, Math.min(100, Math.round(n)));
const bar = n => "█".repeat(Math.round(clamp(n) / 10)) + "░".repeat(10 - Math.round(clamp(n) / 10));

function applyDecay(pet) {
	const hours = (Date.now() - (pet.lastCare || Date.now())) / HOUR;
	if (hours > 0) {
		pet.hunger = clamp(pet.hunger - hours * 4);
		pet.happiness = clamp(pet.happiness - hours * 3);
		pet.lastCare = Date.now();
	}
	return pet;
}

function gainExp(pet, amount) {
	pet.exp = (pet.exp || 0) + amount;
	let leveled = false;
	while (pet.exp >= pet.level * 100) {
		pet.exp -= pet.level * 100;
		pet.level++;
		leveled = true;
	}
	return leveled;
}

function statusLines(pet) {
	const base = PETS[pet.type] || PETS.cat;
	return [
		`${base.emoji} ${pet.name} (${base.name}) · Level ${pet.level}`,
		`⭐ EXP: ${pet.exp}/${pet.level * 100}`,
		`❤️ HP: ${base.hp + pet.level * 10} · ⚔️ ATK: ${base.atk + pet.level * 2}`,
		`🍖 Fullness: ${bar(pet.hunger)} ${clamp(pet.hunger)}%`,
		`😊 Happiness: ${bar(pet.happiness)} ${clamp(pet.happiness)}%`
	];
}

const PET_COLORS = { cat: "#f59e0b", dog: "#d97706", bird: "#38bdf8", rabbit: "#f9a8d4", fox: "#f97316", dragon: "#22c55e" };

function fitText(ctx, text, maxWidth) {
	let value = String(text);
	while (value.length > 1 && ctx.measureText(value).width > maxWidth) value = value.slice(0, -1);
	return value === String(text) ? value : value.slice(0, -1) + "…";
}

function drawPet(ctx, type, cx, cy, s) {
	const color = PET_COLORS[type] || "#a855f7";
	ctx.fillStyle = color;
	if (type === "rabbit") {
		for (const side of [-1, 1]) {
			ctx.beginPath();
			ctx.ellipse(cx + side * 38 * s, cy - 150 * s, 24 * s, 72 * s, side * 0.18, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = "#fbcfe8";
			ctx.beginPath();
			ctx.ellipse(cx + side * 38 * s, cy - 150 * s, 11 * s, 48 * s, side * 0.18, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = color;
		}
	} else if (type === "dog") {
		for (const side of [-1, 1]) {
			ctx.beginPath();
			ctx.ellipse(cx + side * 78 * s, cy - 55 * s, 26 * s, 58 * s, side * 0.25, 0, Math.PI * 2);
			ctx.fill();
		}
	} else if (type === "bird") {
		ctx.strokeStyle = color;
		ctx.lineWidth = 9 * s;
		ctx.lineCap = "round";
		for (const dx of [-24, 0, 24]) {
			ctx.beginPath();
			ctx.moveTo(cx + dx * 0.4 * s, cy - 112 * s);
			ctx.lineTo(cx + dx * s, cy - 152 * s);
			ctx.stroke();
		}
	} else {
		for (const side of [-1, 1]) {
			ctx.beginPath();
			ctx.moveTo(cx + side * 68 * s, cy - 78 * s);
			ctx.lineTo(cx + side * 52 * s, cy - 148 * s);
			ctx.lineTo(cx + side * 14 * s, cy - 104 * s);
			ctx.closePath();
			ctx.fill();
			if (type === "dragon") {
				ctx.fillStyle = "#fde68a";
				ctx.beginPath();
				ctx.moveTo(cx + side * 58 * s, cy - 92 * s);
				ctx.lineTo(cx + side * 48 * s, cy - 140 * s);
				ctx.lineTo(cx + side * 30 * s, cy - 100 * s);
				ctx.closePath();
				ctx.fill();
				ctx.fillStyle = color;
			}
		}
	}
	ctx.beginPath();
	ctx.ellipse(cx, cy + 52 * s, 92 * s, 74 * s, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = "rgba(255,255,255,0.4)";
	ctx.beginPath();
	ctx.ellipse(cx, cy + 66 * s, 52 * s, 46 * s, 0, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = color;
	ctx.beginPath();
	ctx.arc(cx, cy - 48 * s, 74 * s, 0, Math.PI * 2);
	ctx.fill();
	if (type === "bird") {
		ctx.fillStyle = "rgba(255,255,255,0.45)";
		ctx.beginPath();
		ctx.ellipse(cx - 62 * s, cy + 42 * s, 30 * s, 52 * s, 0.5, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = "#facc15";
		ctx.beginPath();
		ctx.moveTo(cx - 20 * s, cy - 42 * s);
		ctx.lineTo(cx + 20 * s, cy - 42 * s);
		ctx.lineTo(cx, cy - 12 * s);
		ctx.closePath();
		ctx.fill();
	} else {
		ctx.fillStyle = "rgba(255,255,255,0.55)";
		ctx.beginPath();
		ctx.ellipse(cx, cy - 20 * s, 38 * s, 27 * s, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = "#7c2d12";
		ctx.beginPath();
		ctx.ellipse(cx, cy - 34 * s, 11 * s, 8 * s, 0, 0, Math.PI * 2);
		ctx.fill();
		ctx.strokeStyle = "#7c2d12";
		ctx.lineWidth = 4 * s;
		ctx.lineCap = "round";
		ctx.beginPath();
		ctx.arc(cx, cy - 24 * s, 16 * s, 0.15 * Math.PI, 0.85 * Math.PI);
		ctx.stroke();
	}
	ctx.fillStyle = "#1b0533";
	for (const side of [-1, 1]) {
		ctx.beginPath();
		ctx.arc(cx + side * 30 * s, cy - 62 * s, 8 * s, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = "rgba(244,114,182,0.65)";
		ctx.beginPath();
		ctx.arc(cx + side * 52 * s, cy - 34 * s, 11 * s, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = "#1b0533";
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

function heartsOverlay(ctx, t) {
	for (let k = 0; k < 9; k++) {
		const x = 105 + ((k * 61) % 270) + Math.sin(t * Math.PI * 2 + k) * 12;
		const y = 455 - ((t * 300 + k * 57) % 300);
		const s = 9 + (k % 3) * 4;
		ctx.save();
		ctx.translate(x, y);
		ctx.globalAlpha = 0.25 + 0.7 * Math.sin(clamp01((455 - y) / 300) * Math.PI);
		ctx.fillStyle = k % 2 ? "#f472b6" : "#fb7185";
		ctx.beginPath();
		ctx.moveTo(0, s * 0.9);
		ctx.bezierCurveTo(-s * 1.5, -s * 0.2, -s * 0.7, -s * 1.3, 0, -s * 0.45);
		ctx.bezierCurveTo(s * 0.7, -s * 1.3, s * 1.5, -s * 0.2, 0, s * 0.9);
		ctx.fill();
		ctx.restore();
	}
	ctx.globalAlpha = 1;
}

function sendPet(message, body, pet, subtitle) {
	const basePet = PETS[pet.type] || PETS.cat;
	const hp = basePet.hp + pet.level * 10;
	const atk = basePet.atk + pet.level * 2;
	return sendGameGif(message, body, "petcare", (ctx, { W, H, base, panel, roundRect }, t = 1) => {
		base(ctx, "PET CARE", subtitle);
		panel(ctx, 55, 165, 365, 375);
		drawPet(ctx, pet.type, 237, 335 - Math.abs(Math.sin(t * Math.PI * 2)) * 22, 0.95);
		ctx.textAlign = "center";
		ctx.fillStyle = "#ffffff";
		ctx.font = "bold 38px BanglaFont, Sans";
		ctx.fillText(fitText(ctx, pet.name, 330), 237, 505);
		panel(ctx, 450, 165, 495, 375);
		ctx.textAlign = "left";
		ctx.fillStyle = "#ffffff";
		ctx.font = "bold 36px BanglaFont, Sans";
		ctx.fillText(fitText(ctx, `${pet.name} (${basePet.name})`, 420), 490, 225);
		ctx.font = "bold 30px BanglaFont, Sans";
		ctx.fillStyle = "#fde68a";
		ctx.fillText(`Level ${pet.level}`, 490, 272);
		ctx.fillStyle = "#fda4af";
		ctx.fillText(`HP ${hp}`, 660, 272);
		ctx.fillStyle = "#93c5fd";
		ctx.fillText(`ATK ${atk}`, 800, 272);
		const bars = [
			["EXP", clamp((pet.exp / (pet.level * 100)) * 100), "#c084fc", `${pet.exp}/${pet.level * 100}`],
			["Fullness", clamp(pet.hunger), "#4ade80", `${clamp(pet.hunger)}%`],
			["Happiness", clamp(pet.happiness), "#f472b6", `${clamp(pet.happiness)}%`]
		];
		bars.forEach(([label, value, color, text], idx) => {
			const y = 305 + idx * 78;
			ctx.fillStyle = "#e9d5ff";
			ctx.font = "bold 25px BanglaFont, Sans";
			ctx.textAlign = "left";
			ctx.fillText(label, 490, y);
			ctx.textAlign = "right";
			ctx.fillText(text, 905, y);
			ctx.fillStyle = "rgba(255,255,255,0.16)";
			roundRect(ctx, 490, y + 12, 415, 24, 12);
			ctx.fill();
			if (value > 0) {
				ctx.fillStyle = color;
				roundRect(ctx, 490, y + 12, Math.max(24, 415 * value / 100), 24, 12);
				ctx.fill();
			}
		});
	}, heartsOverlay);
}

module.exports = {
	config: {
		name: "petcare",
		version: "1.0",
		author: "JABED",
		countDown: 3,
		role: 0,
		description: { en: "Adopt and care for a virtual pet" },
		category: "game",
		guide: { en: "   {pn} adopt <cat|dog|bird|rabbit|fox|dragon> [name]: Adopt a pet\n   {pn} feed: Feed your pet\n   {pn} play: Play with your pet\n   {pn} status: Pet status" }
	},

	onStart: async function ({ message, event, args, usersData }) {
		try {
			const senderID = event.senderID;
			const user = await usersData.get(senderID);
			user.data = user.data || {};
			const sub = (args[0] || "status").toLowerCase();
			let pet = user.data.pet || null;

			if (sub === "adopt") {
				const type = (args[1] || "").toLowerCase();
				if (!PETS[type])
					return message.reply(frame("🐾 PET CARE", [
						"👉 Choose a pet to adopt:",
						...Object.entries(PETS).map(([id, p]) => `${p.emoji} ${id} (${p.name}) · ⚔️${p.atk} ❤️${p.hp}`),
						`💸 Adoption cost: ${fmt(ADOPT_COST)} coins`,
						"👉 Example: .petcare adopt cat Mini"
					]));
				if (pet)
					return message.reply(frame("🐾 PET CARE", [`⚠️ You already have ${PETS[pet.type].emoji} ${pet.name}!`, "One pet is enough — give them all your love. 💖"]));
				if ((user.money || 0) < ADOPT_COST)
					return message.reply(frame("🐾 PET CARE", [`❌ Not enough balance! You need ${fmt(ADOPT_COST)} coins, you have ${fmt(user.money || 0)} coins.`]));
				pet = {
					type,
					name: args.slice(2).join(" ").slice(0, 20) || PETS[type].name,
					level: 1,
					exp: 0,
					hunger: 80,
					happiness: 80,
					lastCare: Date.now()
				};
				user.data.pet = pet;
				await usersData.set(senderID, { money: (user.money || 0) - ADOPT_COST, data: user.data });
				const body = frame("🐾 New Friend!", [
					`🎉 ${PETS[type].emoji} ${pet.name} is now your pet!`,
					...statusLines(pet),
					"👉 Feed: .petcare feed · Play: .petcare play",
					"⚔️ Battle: .battlepet @mention"
				]);
				return sendPet(message, body, pet, "New Friend!");
			}

			if (!pet)
				return message.reply(frame("🐾 PET CARE", ["😢 You don't have a pet yet.", "👉 Adopt one: .petcare adopt"]));
			applyDecay(pet);

			if (sub === "feed") {
				if ((user.money || 0) < FEED_COST)
					return message.reply(frame("🐾 PET CARE", [`❌ Food costs ${fmt(FEED_COST)} coins, you have ${fmt(user.money || 0)} coins.`]));
				pet.hunger = clamp(pet.hunger + 30);
				pet.happiness = clamp(pet.happiness + 5);
				const leveled = gainExp(pet, 10);
				user.data.pet = pet;
				await usersData.set(senderID, { money: (user.money || 0) - FEED_COST, data: user.data });
				const body = frame("🍖 Fed!", [
					`${PETS[pet.type].emoji} ${pet.name} enjoyed the meal! 😋`,
					...statusLines(pet),
					...(leveled ? [`🎉 Level Up! Now Level ${pet.level}`] : [])
				]);
				return sendPet(message, body, pet, "Fed!");
			}

			if (sub === "play") {
				if (pet.hunger < 15)
					return message.reply(frame("🐾 PET CARE", [`😢 ${pet.name} is too hungry to play.`, "👉 Feed first: .petcare feed"]));
				pet.happiness = clamp(pet.happiness + 25);
				pet.hunger = clamp(pet.hunger - 10);
				const leveled = gainExp(pet, 15);
				user.data.pet = pet;
				await usersData.set(senderID, { data: user.data });
				const body = frame("🎾 Play Time!", [
					`${PETS[pet.type].emoji} ${pet.name} is very happy! 🥰`,
					...statusLines(pet),
					...(leveled ? [`🎉 Level Up! Now Level ${pet.level}`] : [])
				]);
				return sendPet(message, body, pet, "Play Time!");
			}

			user.data.pet = pet;
			await usersData.set(senderID, { data: user.data });
			const mood = pet.hunger < 30 ? "😢 Your pet is hungry — feed them!" : pet.happiness < 30 ? "🥺 Your pet is feeling down — play a little!" : "🥰 Your pet is doing great!";
			const body = frame("🐾 PET STATUS", [...statusLines(pet), mood, "👉 .petcare feed · .petcare play · ⚔️ .battlepet @mention"]);
			return sendPet(message, body, pet, "Your Pet");
		} catch (e) {
			return message.reply("❌ Something went wrong, please try again.");
		}
	}
};
