const PETS = {
	cat: { emoji: "🐱", name: "বিড়াল", atk: 8, hp: 80 },
	dog: { emoji: "🐶", name: "কুকুর", atk: 10, hp: 100 },
	bird: { emoji: "🦜", name: "পাখি", atk: 7, hp: 60 },
	rabbit: { emoji: "🐰", name: "খরগোশ", atk: 6, hp: 70 },
	fox: { emoji: "🦊", name: "শিয়াল", atk: 12, hp: 90 },
	dragon: { emoji: "🐲", name: "ড্রাগন", atk: 15, hp: 120 }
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
		`🍖 পেট ভরা: ${bar(pet.hunger)} ${clamp(pet.hunger)}%`,
		`😊 খুশি: ${bar(pet.happiness)} ${clamp(pet.happiness)}%`
	];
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
						"👉 কোন পোষা প্রাণী নেবে বেছে নাও:",
						...Object.entries(PETS).map(([id, p]) => `${p.emoji} ${id} (${p.name}) · ⚔️${p.atk} ❤️${p.hp}`),
						`💸 দত্তক নিতে লাগবে ${fmt(ADOPT_COST)} coin`,
						"👉 উদাহরণ: .petcare adopt cat মিনি"
					]));
				if (pet)
					return message.reply(frame("🐾 PET CARE", [`⚠️ তোমার ইতিমধ্যে ${PETS[pet.type].emoji} ${pet.name} আছে!`, "একজনই যথেষ্ট, ওকে ভালোবাসো। 💖"]));
				if ((user.money || 0) < ADOPT_COST)
					return message.reply(frame("🐾 PET CARE", [`❌ ব্যালেন্স কম! লাগবে ${fmt(ADOPT_COST)} coin, তোমার আছে ${fmt(user.money || 0)} coin।`]));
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
				return message.reply(frame("🐾 নতুন বন্ধু!", [
					`🎉 ${PETS[type].emoji} ${pet.name} এখন তোমার পোষা প্রাণী!`,
					...statusLines(pet),
					"👉 খাওয়াতে: .petcare feed · খেলতে: .petcare play",
					"⚔️ যুদ্ধ করতে: .battlepet @mention"
				]));
			}

			if (!pet)
				return message.reply(frame("🐾 PET CARE", ["😢 তোমার কোনো পোষা প্রাণী নেই।", "👉 দত্তক নিতে: .petcare adopt"]));
			applyDecay(pet);

			if (sub === "feed") {
				if ((user.money || 0) < FEED_COST)
					return message.reply(frame("🐾 PET CARE", [`❌ খাবার কিনতে ${fmt(FEED_COST)} coin লাগবে, তোমার আছে ${fmt(user.money || 0)} coin।`]));
				pet.hunger = clamp(pet.hunger + 30);
				pet.happiness = clamp(pet.happiness + 5);
				const leveled = gainExp(pet, 10);
				user.data.pet = pet;
				await usersData.set(senderID, { money: (user.money || 0) - FEED_COST, data: user.data });
				return message.reply(frame("🍖 খাওয়ানো হলো!", [
					`${PETS[pet.type].emoji} ${pet.name} মজা করে খেলো! 😋`,
					...statusLines(pet),
					...(leveled ? [`🎉 Level Up! এখন Level ${pet.level}`] : [])
				]));
			}

			if (sub === "play") {
				if (pet.hunger < 15)
					return message.reply(frame("🐾 PET CARE", [`😢 ${pet.name} খুব ক্ষুধার্ত, খেলতে পারছে না।`, "👉 আগে খাওয়াও: .petcare feed"]));
				pet.happiness = clamp(pet.happiness + 25);
				pet.hunger = clamp(pet.hunger - 10);
				const leveled = gainExp(pet, 15);
				user.data.pet = pet;
				await usersData.set(senderID, { data: user.data });
				return message.reply(frame("🎾 খেলা হলো!", [
					`${PETS[pet.type].emoji} ${pet.name} খুব খুশি! 🥰`,
					...statusLines(pet),
					...(leveled ? [`🎉 Level Up! এখন Level ${pet.level}`] : [])
				]));
			}

			user.data.pet = pet;
			await usersData.set(senderID, { data: user.data });
			const mood = pet.hunger < 30 ? "😢 ও ক্ষুধার্ত, খাওয়াও!" : pet.happiness < 30 ? "🥺 ও মন খারাপ, একটু খেলো!" : "🥰 ও খুব ভালো আছে!";
			return message.reply(frame("🐾 PET STATUS", [...statusLines(pet), mood, "👉 .petcare feed · .petcare play · ⚔️ .battlepet @mention"]));
		} catch (e) {
			return message.reply("❌ কিছু একটা ভুল হলো, আবার চেষ্টা করো।");
		}
	}
};
