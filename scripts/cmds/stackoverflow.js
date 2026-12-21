const axios = require("axios");

function decodeHtml(str) {
	return String(str || "")
		.replace(/&quot;/g, '"')
		.replace(/&#39;|&apos;/g, "'")
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.replace(/&amp;/g, "&");
}

module.exports = {
	config: {
		name: "stackoverflow",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Search Stack Overflow questions" },
		category: "developer",
		guide: { en: "   {pn} <question>\n   Example: {pn} how to center a div" }
	},

	onStart: async function ({ args, message }) {
		const query = args.join(" ").trim();
		if (!query)
			return message.reply("╭─『 ❓ Stack Overflow 』─╮\n│ ⚠️ প্রশ্ন/কীওয়ার্ড দাও!\n│ উদাহরণ: .stackoverflow center a div css\n╰───────────────╯");

		try {
			const { data } = await axios.get("https://api.stackexchange.com/2.3/search/advanced", {
				timeout: 15000,
				params: { order: "desc", sort: "relevance", q: query, site: "stackoverflow", filter: "withbody", pagesize: 5 }
			});

			const items = (data.items || []).slice(0, 5);
			if (!items.length)
				return message.reply(`╭─『 ❓ Stack Overflow 』─╮\n│ ❌ "${query}" এর জন্য কোনো প্রশ্ন পাওয়া যায়নি।\n│ অন্য কীওয়ার্ড দিয়ে চেষ্টা করো।\n╰───────────────╯`);

			let body = `╭─『 ❓ Stack Overflow 』─╮\n│ 🔍 ${query}\n│\n`;
			items.forEach((item, i) => {
				const title = decodeHtml(item.title);
				body += `│ ${i + 1}. ${title.length > 90 ? title.slice(0, 90) + "…" : title}\n`;
				body += `│    👍 Score: ${item.score} | 💬 Answers: ${item.answer_count}${item.is_answered ? " | ✅ Answered" : ""}\n`;
				if (item.tags && item.tags.length) body += `│    🏷️ ${item.tags.slice(0, 5).join(", ")}\n`;
				body += `│    🔗 ${item.link}\n`;
			});
			body += "╰───────────────╯";
			return message.reply(body);
		} catch (err) {
			return message.reply("╭─『 ❓ Stack Overflow 』─╮\n│ ❌ তথ্য আনতে সমস্যা হয়েছে।\n│ API লিমিট হতে পারে, পরে আবার চেষ্টা করো।\n╰───────────────╯");
		}
	}
};
