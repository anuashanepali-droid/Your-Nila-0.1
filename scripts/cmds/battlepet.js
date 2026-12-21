const PETS = {
	cat: { emoji: "🐱", name: "বিড়াল", atk: 8, hp: 80 },
	dog: { emoji: "🐶", name: "কুকুর", atk: 10, hp: 100 },
	bird: { emoji: "🦜", name: "পাখি", atk: 7, hp: 60 },
	rabbit: { emoji: "🐰", name: "খরগোশ", atk: 6, hp: 70 },
	fox: { emoji: "🦊", name: "শিয়াল", atk: 12, hp: 90 },
	dragon: { emoji: "🐲", name: "ড্রাগন", atk: 15, hp: 120 }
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

	onStart: async function ({ message, event, usersData }) {
		try {
			const senderID = event.senderID;
			const mentions = Object.keys(event.mentions || {});
			const opponentID = mentions.find(id => id !== senderID);
			if (!opponentID)
				return message.reply(frame("⚔️ PET BATTLE", ["👉 যার পোষা প্রাণীর সাথে যুদ্ধ করবে তাকে mention করো।", "👉 উদাহরণ: .battlepet @friend"]));
			const [me, opponent] = await Promise.all([usersData.get(senderID), usersData.get(opponentID)]);
			me.data = me.data || {};
			opponent.data = opponent.data || {};
			if (!me.data.pet)
				return message.reply(frame("⚔️ PET BATTLE", ["😢 তোমার কোনো পোষা প্রাণী নেই!", "👉 আগে দত্তক নাও: .petcare adopt"]));
			if (!opponent.data.pet)
				return message.reply(frame("⚔️ PET BATTLE", [`😢 ${opponent.name || "ওর"} কোনো পোষা প্রাণী নেই, যুদ্ধ হবে না।`]));
			const a = fighter(me.name || "তুমি", me.data.pet);
			const b = fighter(opponent.name || "প্রতিপক্ষ", opponent.data.pet);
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
				log.push(`⚔️ ${attacker.emoji} ${attacker.name} আঘাত করলো ${damage}${crit ? " 💥CRIT!" : ""} → ${defender.emoji} HP ${defender.hp}/${defender.maxHp}`);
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
			if (!winner)
				return message.reply(frame("⚔️ PET BATTLE", [...log, "─────────", "🤝 ড্র! দুজনেই সমান শক্তিশালী।"]));
			return message.reply(frame("⚔️ PET BATTLE", [
				...log,
				"─────────",
				`🏆 ${winner.emoji} ${winner.name} জিতলো! (${winner.ownerName})`,
				`💰 পুরস্কার: ${fmt(WIN_REWARD)} coin · ⭐ EXP +30`,
				`🥀 ${loser.emoji} ${loser.name} হেরে গেলো, তবু EXP +10 পেলো।`
			]));
		} catch (e) {
			return message.reply("❌ কিছু একটা ভুল হলো, আবার চেষ্টা করো।");
		}
	}
};
