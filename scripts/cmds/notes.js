function box(title, lines) {
	return `╭─「 ${title} 」\n${lines.map(line => `│ ${line}`).join("\n")}\n╰───────────────`;
}

async function getNotes(threadsData, threadID) {
	try {
		const notes = await threadsData.get(threadID, "data.notes", []);
		return Array.isArray(notes) ? notes : [];
	} catch (_) {
		return [];
	}
}

module.exports = {
	config: {
		name: "notes",
		version: "1.0",
		author: "JABED",
		countDown: 3,
		role: 0,
		description: { en: "Save and read group notes" },
		category: "group",
		guide: {
			en: "   {pn} add <title> | <text>: add a note (title optional)"
				+ "\n   {pn} list: list all notes"
				+ "\n   {pn} get <number or title>: read a note"
				+ "\n   {pn} delete <number>: delete a note"
				+ "\n   {pn} search <word>: search notes"
				+ "\n   Example: {pn} add মিটিং | শুক্রবার রাত ৯টায় মিটিং"
		}
	},

	onStart: async function ({ args, message, event, threadsData, usersData }) {
		const { threadID, senderID } = event;
		const sub = (args[0] || "list").toLowerCase();
		const notes = await getNotes(threadsData, threadID);

		if (sub === "add") {
			const raw = args.slice(1).join(" ").trim();
			if (!raw)
				return message.reply(box("📝 নোট", ["ব্যবহার: .notes add <শিরোনাম> | <লেখা>"]));
			if (notes.length >= 100)
				return message.reply(box("📝 নোট", ["⚠️ এই গ্রুপে নোটের সীমা (১০০) পূর্ণ হয়ে গেছে। আগে কিছু মুছো।"]));
			let title;
			let text;
			if (raw.includes("|")) {
				const [first, ...rest] = raw.split("|");
				title = first.trim().slice(0, 60);
				text = rest.join("|").trim();
			} else {
				text = raw;
				title = raw.slice(0, 40);
			}
			if (!text)
				return message.reply(box("📝 নোট", ["⚠️ নোটের লেখাটা খালি রাখা যাবে না।"]));
			let authorName = senderID;
			try {
				authorName = (await usersData.getName(senderID)) || senderID;
			} catch (_) {}
			notes.push({
				title: title || "নোট",
				text: text.slice(0, 1000),
				author: senderID,
				authorName,
				time: Date.now()
			});
			await threadsData.set(threadID, notes, "data.notes");
			return message.reply(box("📝 নোট যোগ হয়েছে", [
				`#${notes.length} • ${notes[notes.length - 1].title}`,
				`✍️ ${authorName}`
			]));
		}

		if (sub === "list" || sub === "all") {
			if (!notes.length)
				return message.reply(box("📝 নোট", ["এই গ্রুপে এখনো কোনো নোট নেই।", "যোগ করো: .notes add <শিরোনাম> | <লেখা>"]));
			return message.reply(box(`📝 গ্রুপের নোট (${notes.length})`,
				notes.map((note, i) => `${i + 1}. ${note.title} — ${note.authorName || ""}`)));
		}

		if (sub === "get" || sub === "view" || sub === "read") {
			const query = args.slice(1).join(" ").trim();
			if (!query)
				return message.reply(box("📝 নোট", ["ব্যবহার: .notes get <নম্বর বা শিরোনাম>"]));
			let index = parseInt(query, 10) - 1;
			if (isNaN(index) || !notes[index])
				index = notes.findIndex(note => note.title.toLowerCase().includes(query.toLowerCase()));
			if (index < 0 || !notes[index])
				return message.reply(box("📝 নোট", ["⚠️ এই নোটটা পাওয়া যায়নি। তালিকা দেখো: .notes list"]));
			const note = notes[index];
			return message.reply(box(`📝 ${note.title}`, [
				...note.text.split("\n"),
				"",
				`✍️ ${note.authorName || note.author} • #${index + 1}`
			]));
		}

		if (sub === "delete" || sub === "del" || sub === "remove") {
			const index = parseInt(args[1], 10) - 1;
			if (isNaN(index) || !notes[index])
				return message.reply(box("📝 নোট", ["ব্যবহার: .notes delete <নম্বর>"]));
			const [removed] = notes.splice(index, 1);
			await threadsData.set(threadID, notes, "data.notes");
			return message.reply(box("📝 নোট", [`🗑️ মুছে ফেলা হয়েছে: ${removed.title}`]));
		}

		if (sub === "search" || sub === "find") {
			const query = args.slice(1).join(" ").trim().toLowerCase();
			if (!query)
				return message.reply(box("📝 নোট", ["ব্যবহার: .notes search <শব্দ>"]));
			const found = notes
				.map((note, i) => ({ note, i }))
				.filter(({ note }) => note.title.toLowerCase().includes(query) || note.text.toLowerCase().includes(query));
			if (!found.length)
				return message.reply(box("📝 নোট", [`🔍 "${query}" দিয়ে কোনো নোট পাওয়া যায়নি।`]));
			return message.reply(box("📝 খোঁজার ফলাফল",
				found.map(({ note, i }) => `${i + 1}. ${note.title}`)));
		}

		return message.reply(box("📝 নোট", [
			".notes add <শিরোনাম> | <লেখা>",
			".notes list • .notes get <নম্বর>",
			".notes delete <নম্বর> • .notes search <শব্দ>"
		]));
	}
};
