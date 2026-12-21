function box(title, lines) {
	return `╭─「 ${title} 」\n${lines.map(line => `│ ${line}`).join("\n")}\n╰───────────────`;
}

async function getTodos(threadsData, threadID) {
	try {
		const todos = await threadsData.get(threadID, "data.todos", []);
		return Array.isArray(todos) ? todos : [];
	} catch (_) {
		return [];
	}
}

function listText(todos) {
	if (!todos.length)
		return box("✅ টু-ডু লিস্ট", ["এই গ্রুপে এখনো কোনো কাজ নেই।", "যোগ করো: .todo add <কাজ>"]);
	const done = todos.filter(item => item.done).length;
	return box(`✅ টু-ডু লিস্ট (${done}/${todos.length} শেষ)`, todos.map((item, i) =>
		`${item.done ? "☑️" : "⬜"} ${i + 1}. ${item.text} — ${item.authorName || ""}`
	));
}

module.exports = {
	config: {
		name: "todo",
		version: "1.0",
		author: "JABED",
		countDown: 3,
		role: 0,
		description: { en: "Shared group to-do list" },
		category: "group",
		guide: {
			en: "   {pn} add <task>: add a task"
				+ "\n   {pn} list: see the list"
				+ "\n   {pn} done <number>: mark a task done"
				+ "\n   {pn} delete <number>: delete a task"
				+ "\n   {pn} clear: remove finished tasks, {pn} clear all: remove everything"
				+ "\n   Example: {pn} add কালকের ম্যাচের টিম বানানো"
		}
	},

	onStart: async function ({ args, message, event, threadsData, usersData }) {
		const { threadID, senderID } = event;
		const sub = (args[0] || "list").toLowerCase();
		const todos = await getTodos(threadsData, threadID);

		if (sub === "add") {
			const text = args.slice(1).join(" ").trim();
			if (!text)
				return message.reply(box("✅ টু-ডু", ["ব্যবহার: .todo add <কাজ>"]));
			if (todos.length >= 100)
				return message.reply(box("✅ টু-ডু", ["⚠️ টু-ডু লিস্টের সীমা (১০০) পূর্ণ। আগে কিছু শেষ/মুছো।"]));
			let authorName = senderID;
			try {
				authorName = (await usersData.getName(senderID)) || senderID;
			} catch (_) {}
			todos.push({
				text: text.slice(0, 300),
				done: false,
				author: senderID,
				authorName,
				time: Date.now()
			});
			await threadsData.set(threadID, todos, "data.todos");
			return message.reply(box("✅ কাজ যোগ হয়েছে", [
				`⬜ ${todos.length}. ${todos[todos.length - 1].text}`,
				`✍️ ${authorName}`
			]));
		}

		if (sub === "list" || sub === "all")
			return message.reply(listText(todos));

		if (sub === "done" || sub === "finish" || sub === "complete") {
			const index = parseInt(args[1], 10) - 1;
			if (isNaN(index) || !todos[index])
				return message.reply(box("✅ টু-ডু", ["ব্যবহার: .todo done <নম্বর>"]));
			if (todos[index].done)
				return message.reply(box("✅ টু-ডু", [`ℹ️ "${todos[index].text}" আগেই শেষ করা হয়েছে।`]));
			todos[index].done = true;
			todos[index].doneBy = senderID;
			await threadsData.set(threadID, todos, "data.todos");
			return message.reply(box("✅ টু-ডু", [`🎉 শেষ হয়েছে: ${todos[index].text}`]));
		}

		if (sub === "delete" || sub === "del" || sub === "remove") {
			const index = parseInt(args[1], 10) - 1;
			if (isNaN(index) || !todos[index])
				return message.reply(box("✅ টু-ডু", ["ব্যবহার: .todo delete <নম্বর>"]));
			const [removed] = todos.splice(index, 1);
			await threadsData.set(threadID, todos, "data.todos");
			return message.reply(box("✅ টু-ডু", [`🗑️ মুছে ফেলা হয়েছে: ${removed.text}`]));
		}

		if (sub === "clear") {
			if ((args[1] || "").toLowerCase() === "all") {
				await threadsData.set(threadID, [], "data.todos");
				return message.reply(box("✅ টু-ডু", ["🧹 পুরো টু-ডু লিস্ট খালি করা হয়েছে।"]));
			}
			const left = todos.filter(item => !item.done);
			await threadsData.set(threadID, left, "data.todos");
			return message.reply(box("✅ টু-ডু", [
				`🧹 শেষ হওয়া ${todos.length - left.length}টা কাজ সরানো হয়েছে।`,
				`বাকি আছে: ${left.length}টা`
			]));
		}

		return message.reply(box("✅ টু-ডু", [
			".todo add <কাজ> • .todo list",
			".todo done <নম্বর> • .todo delete <নম্বর>",
			".todo clear"
		]));
	}
};
