module.exports = {
	config: {
		name: "regextest",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Test a regular expression against text" },
		category: "developer",
		guide: { en: "   {pn} /pattern/flags text\n   {pn} pattern | text\n   Example: {pn} /\\d+/g abc123 def456" }
	},

	onStart: async function ({ args, message, event }) {
		const raw = ((event && event.body) || "").replace(/^\S+\s*/, "").trim() || args.join(" ").trim();
		if (!raw)
			return message.reply("╭─『 🔍 Regex Test 』─╮\n│ ⚠️ প্যাটার্ন ও টেক্সট দাও!\n│ উদাহরণ: .regextest /\\d+/g abc123\n│ বা: .regextest \\d+ | abc123\n╰───────────────╯");

		let pattern = "";
		let flags = "";
		let text = "";

		if (raw.startsWith("/")) {
			let end = -1;
			for (let i = 1; i < raw.length; i++) {
				if (raw[i] === "/" && raw[i - 1] !== "\\") { end = i; break; }
			}
			if (end === -1)
				return message.reply("╭─『 🔍 Regex Test 』─╮\n│ ❌ প্যাটার্নের শেষের / পাওয়া যায়নি।\n│ উদাহরণ: .regextest /\\d+/g abc123\n╰───────────────╯");
			pattern = raw.slice(1, end);
			const rest = raw.slice(end + 1);
			const flagMatch = rest.match(/^[gimsuy]*/);
			flags = flagMatch ? flagMatch[0] : "";
			text = rest.slice(flags.length).trim();
		} else if (raw.includes(" | ")) {
			const idx = raw.indexOf(" | ");
			pattern = raw.slice(0, idx).trim();
			text = raw.slice(idx + 3).trim();
		} else {
			const parts = raw.split(/\s+/);
			pattern = parts[0];
			text = parts.slice(1).join(" ");
		}

		if (!pattern || !text)
			return message.reply("╭─『 🔍 Regex Test 』─╮\n│ ⚠️ প্যাটার্ন আর টেক্সট দুটোই লাগবে!\n│ উদাহরণ: .regextest /\\d+/g abc123 def456\n╰───────────────╯");
		if (pattern.length > 200)
			return message.reply("╭─『 🔍 Regex Test 』─╮\n│ ⚠️ প্যাটার্ন অনেক বড় (সর্বোচ্চ 200 অক্ষর)।\n╰───────────────╯");
		if (text.length > 1000)
			return message.reply("╭─『 🔍 Regex Test 』─╮\n│ ⚠️ টেক্সট অনেক বড় (সর্বোচ্চ 1000 অক্ষর)।\n╰───────────────╯");

		let regex;
		try {
			const useFlags = flags.includes("g") ? flags : flags + "g";
			regex = new RegExp(pattern, useFlags);
		} catch (err) {
			return message.reply(`╭─『 🔍 Regex Test 』─╮\n│ ❌ ভুল Regex প্যাটার্ন!\n│ ${err.message}\n╰───────────────╯`);
		}

		const matches = [];
		let m;
		while ((m = regex.exec(text)) !== null && matches.length < 20) {
			matches.push(m);
			if (m[0] === "") regex.lastIndex++;
		}

		if (!matches.length)
			return message.reply(`╭─『 🔍 Regex Test 』─╮\n│ 🔎 /${pattern}/${flags}\n│ ❌ কোনো ম্যাচ পাওয়া যায়নি।\n╰───────────────╯`);

		let body = `╭─『 🔍 Regex Test 』─╮\n│ 🔎 /${pattern}/${flags}\n│ ✅ মোট ম্যাচ: ${matches.length}${matches.length >= 20 ? "+" : ""}\n│\n`;
		matches.forEach((match, i) => {
			body += `│ ${i + 1}. "${match[0]}" @ index ${match.index}\n`;
			const groups = match.slice(1);
			if (groups.length)
				body += `│    Groups: ${groups.map((g, gi) => `$${gi + 1}=${g === undefined ? "undefined" : `"${g}"`}`).join(", ")}\n`;
			if (match.groups && Object.keys(match.groups).length)
				body += `│    Named: ${Object.entries(match.groups).map(([k, v]) => `${k}="${v}"`).join(", ")}\n`;
		});
		body += "╰───────────────╯";
		return message.reply(body);
	}
};
