const axios = require("axios");

module.exports = {
	config: {
		name: "githubrepo",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Show GitHub repository info" },
		category: "developer",
		guide: { en: "   {pn} <owner>/<repo>\n   Example: {pn} facebook/react" }
	},

	onStart: async function ({ args, message }) {
		let input = (args[0] || "").trim();
		if (args[1]) input = `${args[0]}/${args[1]}`;
		input = input.replace(/^https?:\/\/github\.com\//i, "").replace(/\.git$/i, "");
		const parts = input.split("/").filter(Boolean);
		if (parts.length < 2)
			return message.reply("╭─『 📦 GitHub Repo 』─╮\n│ ⚠️ owner/repo আকারে দাও!\n│ উদাহরণ: .githubrepo facebook/react\n╰───────────────╯");

		const [owner, repo] = parts;
		try {
			const { data: r } = await axios.get(
				`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
				{ timeout: 15000, headers: { "User-Agent": "Your-Nila-Bot", Accept: "application/vnd.github+json" } }
			);

			const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("en-GB") : "N/A");
			const sizeKB = r.size || 0;
			const size = sizeKB >= 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`;

			return message.reply(
				`╭─『 📦 GitHub Repo 』─╮\n` +
				`│ 📁 ${r.full_name}\n` +
				(r.description ? `│ 📝 ${r.description}\n` : "") +
				`│ ⭐ Stars: ${r.stargazers_count} | 🍴 Forks: ${r.forks_count}\n` +
				`│ 👀 Watchers: ${r.watchers_count} | 🐛 Open Issues: ${r.open_issues_count}\n` +
				`│ 💻 Language: ${r.language || "N/A"}\n` +
				`│ 📜 License: ${r.license ? r.license.name : "None"}\n` +
				`│ 🌿 Default Branch: ${r.default_branch}\n` +
				`│ 💾 Size: ${size}\n` +
				(r.topics && r.topics.length ? `│ 🏷️ Topics: ${r.topics.slice(0, 8).join(", ")}\n` : "") +
				(r.homepage ? `│ 🌐 Homepage: ${r.homepage}\n` : "") +
				`│ 📅 Created: ${fmtDate(r.created_at)} | Updated: ${fmtDate(r.updated_at)}\n` +
				`│ 🔗 ${r.html_url}\n` +
				`╰───────────────╯`
			);
		} catch (err) {
			if (err.response && err.response.status === 404)
				return message.reply(`╭─『 📦 GitHub Repo 』─╮\n│ ❌ "${owner}/${repo}" রিপো পাওয়া যায়নি।\n│ নাম ঠিক আছে কিনা দেখে আবার চেষ্টা করো।\n╰───────────────╯`);
			if (err.response && err.response.status === 403)
				return message.reply("╭─『 📦 GitHub Repo 』─╮\n│ ⏳ GitHub API রেট লিমিট শেষ!\n│ কিছুক্ষণ পরে আবার চেষ্টা করো।\n╰───────────────╯");
			return message.reply("╭─『 📦 GitHub Repo 』─╮\n│ ❌ তথ্য আনতে সমস্যা হয়েছে।\n│ পরে আবার চেষ্টা করো।\n╰───────────────╯");
		}
	}
};
