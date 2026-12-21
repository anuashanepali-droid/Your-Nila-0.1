function formatCode(code) {
	let out = "";
	let depth = 0;
	let inStr = null;
	let escaped = false;
	let lineStart = true;
	const indent = () => "  ".repeat(depth);

	for (let i = 0; i < code.length; i++) {
		const ch = code[i];
		if (inStr) {
			out += ch;
			if (escaped) escaped = false;
			else if (ch === "\\") escaped = true;
			else if (ch === inStr) inStr = null;
			continue;
		}
		if (ch === '"' || ch === "'" || ch === "`") {
			if (lineStart) { out += indent(); lineStart = false; }
			inStr = ch;
			out += ch;
			continue;
		}
		if (ch === "{") {
			out = out.replace(/[ \t]+$/, "");
			out += " {\n";
			depth++;
			lineStart = true;
			continue;
		}
		if (ch === "}") {
			depth = Math.max(0, depth - 1);
			out = out.replace(/[ \t\n]+$/, "");
			out += "\n" + indent() + "}\n";
			lineStart = true;
			continue;
		}
		if (ch === ";") {
			out += ";\n";
			lineStart = true;
			continue;
		}
		if (ch === "\n") {
			out = out.replace(/[ \t]+$/, "");
			if (!out.endsWith("\n")) out += "\n";
			lineStart = true;
			continue;
		}
		if (lineStart && (ch === " " || ch === "\t")) continue;
		if (lineStart) { out += indent(); lineStart = false; }
		out += ch;
	}

	return out
		.split("\n")
		.map((l) => l.replace(/[ \t]+$/, ""))
		.join("\n")
		.replace(/\n{3,}/g, "\n\n")
		.replace(/^\n+/, "")
		.replace(/\n+$/, "")
		.replace(/\}\n(else|catch|finally)\b/g, "} $1");
}

module.exports = {
	config: {
		name: "codeformat",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Format JavaScript or JSON code" },
		category: "developer",
		guide: { en: "   {pn} <code>\n   Example: {pn} {\"a\":1,\"b\":2}" }
	},

	onStart: async function ({ args, message, event }) {
		let code = "";
		const raw = (event && event.body) || "";
		const stripped = raw.replace(/^\S+\s*/, "");
		if (stripped.trim()) code = stripped.trim();
		else if (event && event.messageReply && event.messageReply.body) code = event.messageReply.body.trim();
		else code = args.join(" ").trim();

		if (!code)
			return message.reply("╭─『 🧹 Code Format 』─╮\n│ ⚠️ কোড দাও!\n│ উদাহরণ: .codeformat {\"a\":1}\n│ বা কোডের মেসেজে রিপ্লাই দিয়ে .codeformat লেখো।\n╰───────────────╯");

		if (code.length > 4000)
			return message.reply("╭─『 🧹 Code Format 』─╮\n│ ⚠️ কোড অনেক বড় (সর্বোচ্চ 4000 অক্ষর)।\n│ ছোট অংশ করে পাঠাও।\n╰───────────────╯");

		let formatted;
		let type;
		try {
			formatted = JSON.stringify(JSON.parse(code), null, 2);
			type = "JSON";
		} catch (e) {
			formatted = formatCode(code);
			type = "JavaScript";
		}

		if (formatted.length > 3500) formatted = formatted.slice(0, 3500) + "\n… (কাটা হয়েছে)";

		return message.reply(
			`╭─『 🧹 Code Format 』─╮\n│ ✅ ${type} ফরম্যাট করা হয়েছে\n╰───────────────╯\n${formatted}`
		);
	}
};
