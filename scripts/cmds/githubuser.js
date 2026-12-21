const axios = require("axios");
const fs = require("fs");
const os = require("os");
const path = require("path");

module.exports = {
	config: {
		name: "githubuser",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Show GitHub user profile info" },
		category: "developer",
		guide: { en: "   {pn} <username>\n   Example: {pn} torvalds" }
	},

	onStart: async function ({ args, message }) {
		const username = (args[0] || "").trim();
		if (!username)
			return message.reply("╭─『 🐙 GitHub User 』─╮\n│ ⚠️ ইউজারনেম দাও!\n│ উদাহরণ: .githubuser torvalds\n╰───────────────╯");

		try {
			const { data: u } = await axios.get(`https://api.github.com/users/${encodeURIComponent(username)}`, {
				timeout: 15000,
				headers: { "User-Agent": "Your-Nila-Bot", Accept: "application/vnd.github+json" }
			});

			const created = u.created_at ? new Date(u.created_at).toLocaleDateString("en-GB") : "N/A";
			const body =
				`╭─『 🐙 GitHub User 』─╮\n` +
				`│ 👤 Name: ${u.name || u.login}\n` +
				`│ 🔖 Username: @${u.login}\n` +
				(u.bio ? `│ 📝 Bio: ${u.bio}\n` : "") +
				`│ 👥 Followers: ${u.followers} | Following: ${u.following}\n` +
				`│ 📦 Public Repos: ${u.public_repos}\n` +
				`│ 📄 Public Gists: ${u.public_gists}\n` +
				(u.company ? `│ 🏢 Company: ${u.company}\n` : "") +
				(u.location ? `│ 📍 Location: ${u.location}\n` : "") +
				(u.blog ? `│ 🌐 Website: ${u.blog}\n` : "") +
				`│ 📅 Joined: ${created}\n` +
				`│ 🔗 ${u.html_url}\n` +
				`╰───────────────╯`;

			if (u.avatar_url) {
				try {
					const tmp = path.join(os.tmpdir(), `gh_${u.login}_${Date.now()}.png`);
					const res = await axios.get(u.avatar_url, { timeout: 15000, responseType: "arraybuffer" });
					fs.writeFileSync(tmp, Buffer.from(res.data));
					await message.reply({ body, attachment: fs.createReadStream(tmp) });
					setTimeout(() => { try { fs.unlinkSync(tmp); } catch (e) {} }, 10000);
					return;
				} catch (e) {}
			}
			return message.reply(body + `\n🖼️ Avatar: ${u.avatar_url || "N/A"}`);
		} catch (err) {
			if (err.response && err.response.status === 404)
				return message.reply(`╭─『 🐙 GitHub User 』─╮\n│ ❌ "${username}" নামে কোনো GitHub ইউজার পাওয়া যায়নি।\n│ বানান ঠিক করে আবার চেষ্টা করো।\n╰───────────────╯`);
			if (err.response && err.response.status === 403)
				return message.reply("╭─『 🐙 GitHub User 』─╮\n│ ⏳ GitHub API রেট লিমিট শেষ!\n│ কিছুক্ষণ পরে আবার চেষ্টা করো।\n╰───────────────╯");
			return message.reply("╭─『 🐙 GitHub User 』─╮\n│ ❌ তথ্য আনতে সমস্যা হয়েছে।\n│ ইন্টারনেট/API সমস্যা হতে পারে, পরে আবার চেষ্টা করো।\n╰───────────────╯");
		}
	}
};
