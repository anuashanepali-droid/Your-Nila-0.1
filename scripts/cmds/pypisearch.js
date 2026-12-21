const axios = require("axios");

module.exports = {
	config: {
		name: "pypisearch",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Show PyPI (Python) package info" },
		category: "developer",
		guide: { en: "   {pn} <package>\n   Example: {pn} requests" }
	},

	onStart: async function ({ args, message }) {
		const pkg = (args[0] || "").trim();
		if (!pkg)
			return message.reply("╭─『 🐍 PyPI Package 』─╮\n│ ⚠️ প্যাকেজের নাম দাও!\n│ উদাহরণ: .pypisearch requests\n╰───────────────╯");

		try {
			const { data } = await axios.get(`https://pypi.org/pypi/${encodeURIComponent(pkg)}/json`, { timeout: 15000 });
			const info = data.info || {};
			const urls = data.urls || [];
			const uploaded = urls.length && urls[0].upload_time ? new Date(urls[0].upload_time).toLocaleDateString("en-GB") : "N/A";
			const projectUrl =
				info.home_page ||
				(info.project_urls && (info.project_urls.Homepage || info.project_urls.Source || info.project_urls.Repository)) ||
				`https://pypi.org/project/${info.name}/`;

			return message.reply(
				`╭─『 🐍 PyPI Package 』─╮\n` +
				`│ 📦 ${info.name} @ ${info.version}\n` +
				(info.summary ? `│ 📝 ${info.summary}\n` : "") +
				(info.author ? `│ 👤 Author: ${info.author}\n` : "") +
				`│ 📜 License: ${info.license || "N/A"}\n` +
				(info.requires_python ? `│ 🐍 Requires Python: ${info.requires_python}\n` : "") +
				`│ 🔢 Total Releases: ${data.releases ? Object.keys(data.releases).length : "N/A"}\n` +
				(info.keywords ? `│ 🏷️ Keywords: ${String(info.keywords).split(/[,\s]+/).filter(Boolean).slice(0, 8).join(", ")}\n` : "") +
				`│ 📅 Latest Upload: ${uploaded}\n` +
				`│ 🌐 ${projectUrl}\n` +
				`│ 📥 pip install ${info.name}\n` +
				`╰───────────────╯`
			);
		} catch (err) {
			if (err.response && err.response.status === 404)
				return message.reply(`╭─『 🐍 PyPI Package 』─╮\n│ ❌ "${pkg}" নামে কোনো PyPI প্যাকেজ পাওয়া যায়নি।\n│ বানান ঠিক করে আবার চেষ্টা করো।\n╰───────────────╯`);
			return message.reply("╭─『 🐍 PyPI Package 』─╮\n│ ❌ তথ্য আনতে সমস্যা হয়েছে।\n│ পরে আবার চেষ্টা করো।\n╰───────────────╯");
		}
	}
};
