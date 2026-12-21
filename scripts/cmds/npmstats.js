const axios = require("axios");

module.exports = {
	config: {
		name: "npmstats",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Show npm package info and weekly downloads" },
		category: "developer",
		guide: { en: "   {pn} <package>\n   Example: {pn} express" }
	},

	onStart: async function ({ args, message }) {
		const pkg = (args[0] || "").trim();
		if (!pkg)
			return message.reply("╭─『 📦 npm Stats 』─╮\n│ ⚠️ প্যাকেজের নাম দাও!\n│ উদাহরণ: .npmstats express\n╰───────────────╯");

		const encoded = pkg.replace("/", "%2f");
		try {
			const { data: p } = await axios.get(`https://registry.npmjs.org/${encoded}`, { timeout: 15000 });
			const latest = (p["dist-tags"] && p["dist-tags"].latest) || "N/A";
			const latestInfo = (p.versions && p.versions[latest]) || {};
			const author = p.author ? (typeof p.author === "string" ? p.author : p.author.name || "") : "";
			const repo = p.repository ? (typeof p.repository === "string" ? p.repository : p.repository.url || "") : "";
			const modified = p.time && p.time.modified ? new Date(p.time.modified).toLocaleDateString("en-GB") : "N/A";

			let weekly = "N/A";
			try {
				const { data: d } = await axios.get(`https://api.npmjs.org/downloads/point/last-week/${encoded}`, { timeout: 15000 });
				if (typeof d.downloads === "number") weekly = d.downloads.toLocaleString("en-US");
			} catch (e) {}

			return message.reply(
				`╭─『 📦 npm Stats 』─╮\n` +
				`│ 📦 ${p.name} @ ${latest}\n` +
				(p.description ? `│ 📝 ${p.description}\n` : "") +
				(author ? `│ 👤 Author: ${author}\n` : "") +
				`│ 📜 License: ${p.license || latestInfo.license || "N/A"}\n` +
				`│ ⬇️ Downloads (last week): ${weekly}\n` +
				`│ 🔢 Total Versions: ${p.versions ? Object.keys(p.versions).length : "N/A"}\n` +
				(p.keywords && p.keywords.length ? `│ 🏷️ Keywords: ${p.keywords.slice(0, 8).join(", ")}\n` : "") +
				`│ 📅 Last Updated: ${modified}\n` +
				(p.homepage ? `│ 🌐 ${p.homepage}\n` : "") +
				(repo ? `│ 🔗 ${repo.replace(/^git\+/, "").replace(/\.git$/, "")}\n` : "") +
				`│ 📥 npm i ${p.name}\n` +
				`╰───────────────╯`
			);
		} catch (err) {
			if (err.response && err.response.status === 404)
				return message.reply(`╭─『 📦 npm Stats 』─╮\n│ ❌ "${pkg}" নামে কোনো npm প্যাকেজ পাওয়া যায়নি।\n│ বানান ঠিক করে আবার চেষ্টা করো।\n╰───────────────╯`);
			return message.reply("╭─『 📦 npm Stats 』─╮\n│ ❌ তথ্য আনতে সমস্যা হয়েছে।\n│ পরে আবার চেষ্টা করো।\n╰───────────────╯");
		}
	}
};
