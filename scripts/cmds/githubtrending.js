const axios = require("axios");

module.exports = {
	config: {
		name: "githubtrending",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Top trending GitHub repos of last 7 days by language" },
		category: "developer",
		guide: { en: "   {pn} [language]\n   Example: {pn} javascript" }
	},

	onStart: async function ({ args, message }) {
		const lang = (args[0] || "javascript").trim().toLowerCase();
		const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
		const q = `language:${lang} created:>${since}`;

		try {
			const { data } = await axios.get("https://api.github.com/search/repositories", {
				timeout: 15000,
				params: { q, sort: "stars", order: "desc", per_page: 10 },
				headers: { "User-Agent": "Your-Nila-Bot", Accept: "application/vnd.github+json" }
			});

			const items = data.items || [];
			if (!items.length)
				return message.reply(`╭─『 🔥 GitHub Trending 』─╮\n│ ❌ "${lang}" ভাষায় গত ৭ দিনে কোনো নতুন রিপো পাওয়া যায়নি।\n╰───────────────╯`);

			let body = `╭─『 🔥 GitHub Trending 』─╮\n│ 💻 Language: ${lang} | গত ৭ দিন\n│\n`;
			items.forEach((r, i) => {
				const desc = r.description ? (r.description.length > 70 ? r.description.slice(0, 70) + "…" : r.description) : "";
				body += `│ ${i + 1}. ${r.full_name}\n`;
				body += `│    ⭐ ${r.stargazers_count} | 🍴 ${r.forks_count}${desc ? `\n│    ${desc}` : ""}\n`;
				body += `│    🔗 ${r.html_url}\n`;
			});
			body += "╰───────────────╯";
			return message.reply(body);
		} catch (err) {
			if (err.response && err.response.status === 403)
				return message.reply("╭─『 🔥 GitHub Trending 』─╮\n│ ⏳ GitHub API রেট লিমিট শেষ!\n│ কিছুক্ষণ পরে আবার চেষ্টা করো।\n╰───────────────╯");
			if (err.response && err.response.status === 422)
				return message.reply(`╭─『 🔥 GitHub Trending 』─╮\n│ ❌ "${lang}" ভাষার নাম ঠিক মনে হচ্ছে না।\n│ উদাহরণ: javascript, python, java\n╰───────────────╯`);
			return message.reply("╭─『 🔥 GitHub Trending 』─╮\n│ ❌ তথ্য আনতে সমস্যা হয়েছে।\n│ পরে আবার চেষ্টা করো।\n╰───────────────╯");
		}
	}
};
