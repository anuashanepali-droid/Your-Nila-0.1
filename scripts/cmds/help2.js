const CATEGORIES = {
	ai: {
		emoji: "🤖",
		title: "AI স্মার্ট টুলস",
		commands: [
			["ocrtext", "ছবি থেকে লেখা বের করে", "{p}ocrtext (ছবিতে রিপ্লাই)"],
			["ocrtranslate", "ছবির লেখা বের করে অনুবাদ করে", "{p}ocrtranslate bn (ছবিতে রিপ্লাই)"],
			["voicetotext", "ভয়েস মেসেজকে লেখায় রূপান্তর করে", "{p}voicetotext (ভয়েসে রিপ্লাই)"],
			["voicegen", "লেখা থেকে ভয়েস বানায়", "{p}voicegen হ্যালো বন্ধু"],
			["imagetoprompt", "ছবি দেখে AI প্রম্পট বানিয়ে দেয়", "{p}imagetoprompt (ছবিতে রিপ্লাই)"],
			["aicode", "AI দিয়ে কোড লিখিয়ে নেয়", "{p}aicode python দিয়ে ক্যালকুলেটর"],
			["aidebate", "AI-এর সাথে যুক্তিতর্ক করে", "{p}aidebate অনলাইন শিক্ষা ভালো"],
			["storycontinue", "গল্পের পরের অংশ AI দিয়ে লেখায়", "{p}storycontinue এক ছিল রাজা…"],
			["chatsummary", "গ্রুপের সাম্প্রতিক চ্যাটের সারসংক্ষেপ দেয়", "{p}chatsummary 50"]
		]
	},
	developer: {
		emoji: "💻",
		title: "ডেভেলপার টুলস",
		commands: [
			["githubuser", "GitHub ইউজারের প্রোফাইল দেখায়", "{p}githubuser torvalds"],
			["githubrepo", "GitHub রিপোর তথ্য দেখায়", "{p}githubrepo facebook/react"],
			["githubtrending", "আজকের ট্রেন্ডিং GitHub রিপো দেখায়", "{p}githubtrending javascript"],
			["npmstats", "npm প্যাকেজের তথ্য দেখায়", "{p}npmstats axios"],
			["npmdownloads", "npm প্যাকেজের ডাউনলোড সংখ্যা দেখায়", "{p}npmdownloads express"],
			["pypisearch", "PyPI প্যাকেজ খুঁজে তথ্য দেয়", "{p}pypisearch requests"],
			["stackoverflow", "Stack Overflow-তে প্রশ্ন খোঁজে", "{p}stackoverflow javascript async error"],
			["codeformat", "কোড সুন্দরভাবে ফরম্যাট করে", "{p}codeformat const x=1;"],
			["regextest", "Regex প্যাটার্ন টেস্ট করে", "{p}regextest ^\\d+$ | 12345"]
		]
	},
	live: {
		emoji: "📡",
		title: "লাইভ ডেটা",
		commands: [
			["crypto", "ক্রিপ্টোকারেন্সির লাইভ দাম দেখায়", "{p}crypto btc"],
			["cryptochart", "ক্রিপ্টোর দামের চার্ট বানায়", "{p}cryptochart eth 7d"],
			["earthquake", "সাম্প্রতিক ভূমিকম্পের খবর দেয়", "{p}earthquake"],
			["isslive", "ISS মহাকাশ স্টেশনের লাইভ অবস্থান দেখায়", "{p}isslive"],
			["spacelaunch", "আসন্ন রকেট লঞ্চের তথ্য দেয়", "{p}spacelaunch"],
			["airquality", "শহরের বাতাসের মান (AQI) দেখায়", "{p}airquality Dhaka"],
			["sunriseset", "সূর্যোদয় ও সূর্যাস্তের সময় দেখায়", "{p}sunriseset Dhaka"],
			["goldprice", "সোনার বর্তমান দাম দেখায়", "{p}goldprice"],
			["ipinfo", "IP ঠিকানার তথ্য ও অবস্থান দেখায়", "{p}ipinfo 8.8.8.8"],
			["domaininfo", "ডোমেইনের WHOIS তথ্য দেখায়", "{p}domaininfo example.com"]
		]
	},
	group: {
		emoji: "👥",
		title: "গ্রুপ ফিচার",
		commands: [
			["poll", "গ্রুপে ভোটের পোল তৈরি করে", "{p}poll চা নাকি কফি? | চা | কফি"],
			["giveaway", "গ্রুপে গিভঅ্যাওয়ে চালু করে", "{p}giveaway 10m 100 টাকা"],
			["reminder", "নির্দিষ্ট সময়ে রিমাইন্ডার দেয়", "{p}reminder 30m মিটিং আছে"],
			["notes", "গ্রুপের নোট সংরক্ষণ ও দেখায়", "{p}notes add নিয়ম: স্প্যাম নয়"],
			["todo", "নিজের কাজের তালিকা রাখে", "{p}todo add বাজার করা"],
			["confession", "নাম গোপন রেখে কনফেশন পাঠায়", "{p}confession আমার গোপন কথা…"],
			["starboard", "সেরা মেসেজগুলো স্টারবোর্ডে তোলে", "{p}starboard (মেসেজে রিপ্লাই)"],
			["kudos", "কাউকে ধন্যবাদ/প্রশংসা পয়েন্ট দেয়", "{p}kudos @বন্ধু দারুণ সাহায্য!"],
			["reputation", "নিজের বা অন্যের রেপুটেশন দেখায়", "{p}reputation @বন্ধু"],
			["birthdaylist", "গ্রুপের জন্মদিনের তালিকা দেখায়", "{p}birthdaylist add 15-08"],
			["joinquiz", "নতুন মেম্বারের জন্য যোগদান কুইজ", "{p}joinquiz on"]
		]
	},
	game: {
		emoji: "🎮",
		title: "Games & Economy",
		commands: [
			["blackjack", "Play the blackjack card game", "{p}blackjack 100"],
			["crashgame", "Bet on the crash game", "{p}crashgame 100"],
			["plinko", "Drop a ball on the Plinko board to win", "{p}plinko 100"],
			["highlow", "Guess whether the next number is higher or lower", "{p}highlow 100"],
			["loan", "Take out or repay a loan from the bot bank", "{p}loan 500"],
			["nilashop", "Buy items from Nila's shop", "{p}nilashop"],
			["petcare", "Take care of your virtual pet", "{p}petcare feed"],
			["wordle", "Wordle word-guessing game", "{p}wordle"],
			["tictactoe", "Play tic-tac-toe", "{p}tictactoe @friend"],
			["battlepet", "Battle with your pet", "{p}battlepet @friend"]
		]
	},
	media: {
		emoji: "🛡️",
		title: "মিডিয়া ও সিকিউরিটি",
		commands: [
			["qrcode", "টেক্সট/লিংক থেকে QR কোড বানায়", "{p}qrcode https://example.com"],
			["quotecard", "মেসেজকে সুন্দর কোট কার্ড বানায়", "{p}quotecard (মেসেজে রিপ্লাই)"],
			["collage", "একাধিক ছবি এক ফ্রেমে জোড়া দেয়", "{p}collage (২+ ছবি একসাথে)"],
			["imagecompress", "ছবির সাইজ ছোট করে", "{p}imagecompress 50 (ছবিতে রিপ্লাই)"],
			["videotogif", "ভিডিওকে GIF বানায়", "{p}videotogif (ভিডিওতে রিপ্লাই)"],
			["linkscan", "লিংক নিরাপদ কিনা যাচাই করে", "{p}linkscan https://example.com"],
			["sslcheck", "ওয়েবসাইটের SSL সার্টিফিকেট যাচাই করে", "{p}sslcheck example.com"],
			["websitecheck", "ওয়েবসাইট চালু আছে কিনা ও গতি দেখে", "{p}websitecheck example.com"]
		]
	}
};

const SYNONYMS = {
	games: "game", dev: "developer", developers: "developer",
	ai: "ai", live: "live", group: "group", groups: "group",
	game: "game", media: "media", security: "media", developer: "developer"
};

function totalCount() {
	return Object.values(CATEGORIES).reduce((sum, c) => sum + c.commands.length, 0);
}

module.exports = {
	config: {
		name: "help2",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Help menu for the 57 new advanced commands" },
		category: "info",
		guide: { en: "   {pn} — ক্যাটাগরি মেনু\n   {pn} -c game — ক্যাটাগরির কমান্ড\n   {pn} qrcode — একটি কমান্ডের বিস্তারিত" }
	},

	onStart: async function ({ args, message, event }) {
		let prefix = ".";
		try {
			if (global.utils && global.utils.getPrefix) prefix = global.utils.getPrefix(event.threadID) || ".";
		} catch (e) {}
		const fill = text => text.split("{p}").join(prefix);
		const input = (args[0] || "").toLowerCase();

		if (!input) {
			const lines = [
				"╭─『 ✨ Your Nila — নতুন কমান্ড মেনু 』",
				"│ 🚀 মোট " + totalCount() + "টি নতুন অ্যাডভান্সড কমান্ড!",
				"│"
			];
			for (const [key, cat] of Object.entries(CATEGORIES))
				lines.push("│ " + cat.emoji + " " + key + " — " + cat.title + " (" + cat.commands.length + "টি)");
			lines.push("│");
			lines.push("│ 📝 ক্যাটাগরি দেখতে: " + prefix + "help2 -c game");
			lines.push("│ 🔎 একটি কমান্ড জানতে: " + prefix + "help2 qrcode");
			lines.push("╰───────────────");
			return message.reply(lines.join("\n"));
		}

		if (input === "-c" || input === "category" || SYNONYMS[input]) {
			const key = SYNONYMS[(args[1] || input).toLowerCase()];
			if (!key)
				return message.reply("╭─『 ✨ ক্যাটাগরি বেছে নাও 』\n│ 🤖 ai  💻 developer  📡 live\n│ 👥 group  🎮 game  🛡️ media\n│ 📝 উদাহরণ: " + prefix + "help2 -c game\n╰───────────────");
			const cat = CATEGORIES[key];
			const lines = [
				"╭─『 " + cat.emoji + " " + cat.title + " (" + cat.commands.length + "টি) 』"
			];
			for (const [name, desc, usage] of cat.commands) {
				lines.push("│ " + prefix + name + " — " + desc);
				lines.push("│    └ " + fill(usage));
			}
			lines.push("╰───────────────");
			return message.reply(lines.join("\n"));
		}

		for (const [key, cat] of Object.entries(CATEGORIES)) {
			const found = cat.commands.find(c => c[0] === input);
			if (found) {
				return message.reply([
					"╭─『 " + cat.emoji + " " + prefix + found[0] + " 』",
					"│ 📂 ক্যাটাগরি: " + cat.title + " (" + key + ")",
					"│ 📖 কাজ: " + found[1],
					"│ 📝 ব্যবহার: " + fill(found[2]),
					"╰───────────────"
				].join("\n"));
			}
		}

		const all = Object.values(CATEGORIES).flatMap(c => c.commands.map(x => x[0]));
		const suggestions = all.filter(name => name.includes(input) || input.includes(name)).slice(0, 5);
		const lines = [
			"╭─『 ❓ কমান্ড পাওয়া যায়নি 』",
			"│ \"" + input + "\" নামে নতুন কমান্ড নেই।"
		];
		if (suggestions.length) lines.push("│ 💡 হয়তো খুঁজছিলে: " + suggestions.map(s => prefix + s).join(", "));
		lines.push("│ 📝 সব দেখতে: " + prefix + "help2");
		lines.push("╰───────────────");
		return message.reply(lines.join("\n"));
	}
};
