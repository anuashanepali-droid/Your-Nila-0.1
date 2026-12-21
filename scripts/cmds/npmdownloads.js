const axios = require("axios");

module.exports = {
	config: {
		name: "npmdownloads",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "npm package download chart for last month" },
		category: "developer",
		guide: { en: "   {pn} <package>\n   Example: {pn} react" }
	},

	onStart: async function ({ args, message }) {
		const pkg = (args[0] || "").trim();
		if (!pkg)
			return message.reply("╭─『 📊 npm Downloads 』─╮\n│ ⚠️ প্যাকেজের নাম দাও!\n│ উদাহরণ: .npmdownloads react\n╰───────────────╯");

		const encoded = pkg.replace("/", "%2f");
		try {
			const { data } = await axios.get(`https://api.npmjs.org/downloads/range/last-month/${encoded}`, { timeout: 15000 });
			const days = data.downloads || [];
			if (!days.length)
				return message.reply(`╭─『 📊 npm Downloads 』─╮\n│ ❌ "${pkg}" এর ডাউনলোড ডেটা পাওয়া যায়নি।\n╰───────────────╯`);

			const total = days.reduce((s, d) => s + d.downloads, 0);
			const avg = Math.round(total / days.length);
			const best = days.reduce((a, b) => (b.downloads > a.downloads ? b : a), days[0]);
			const last7 = days.slice(-7).reduce((s, d) => s + d.downloads, 0);

			const weeks = [];
			for (let i = 0; i < days.length; i += 7) {
				const chunk = days.slice(i, i + 7);
				weeks.push({
					label: chunk[0].day.slice(5),
					total: chunk.reduce((s, d) => s + d.downloads, 0)
				});
			}
			const maxWeek = Math.max(...weeks.map((w) => w.total), 1);
			const chart = weeks
				.map((w) => `│ ${w.label} ${"█".repeat(Math.max(1, Math.round((w.total / maxWeek) * 15)))} ${w.total.toLocaleString("en-US")}`)
				.join("\n");

			return message.reply(
				`╭─『 📊 npm Downloads 』─╮\n` +
				`│ 📦 ${pkg} (গত ১ মাস)\n` +
				`│ ⬇️ মোট: ${total.toLocaleString("en-US")}\n` +
				`│ 📅 দৈনিক গড়: ${avg.toLocaleString("en-US")}\n` +
				`│ 🔥 সেরা দিন: ${best.day} (${best.downloads.toLocaleString("en-US")})\n` +
				`│ 🗓️ শেষ ৭ দিন: ${last7.toLocaleString("en-US")}\n` +
				`│\n│ 📈 সাপ্তাহিক চার্ট:\n${chart}\n` +
				`╰───────────────╯`
			);
		} catch (err) {
			if (err.response && err.response.status === 404)
				return message.reply(`╭─『 📊 npm Downloads 』─╮\n│ ❌ "${pkg}" নামে কোনো npm প্যাকেজ পাওয়া যায়নি।\n│ বানান ঠিক করে আবার চেষ্টা করো।\n╰───────────────╯`);
			return message.reply("╭─『 📊 npm Downloads 』─╮\n│ ❌ তথ্য আনতে সমস্যা হয়েছে।\n│ পরে আবার চেষ্টা করো।\n╰───────────────╯");
		}
	}
};
