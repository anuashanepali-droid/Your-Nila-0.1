const fs = require("fs");

function isAllowed(senderID) {
	const config = global.GoatBot.config || {};
	const ids = [...(config.adminBot || []), ...(config.devUsers || [])];
	return ids.some(id => String(id) === String(senderID));
}

function makeGetLang(command, langCode, prefix) {
	const commandName = command.config.name;
	let customLang = {};
	try {
		const langPath = `${process.cwd()}/languages/cmds/${langCode}.js`;
		if (fs.existsSync(langPath))
			customLang = require(langPath)[commandName]?.text || {};
	} catch (e) { }
	return function (key, ...args) {
		let text = command.langs?.[langCode]?.[key] || command.langs?.en?.[key] || customLang[key] || "";
		text = text
			.replace(/\{(?:p|prefix)\}/g, prefix)
			.replace(/\{(?:n|name)\}/g, commandName)
			.replace(/\{pn\}/g, `${prefix}${commandName}`);
		for (let i = args.length - 1; i >= 0; i--)
			text = text.replace(new RegExp(`%${i + 1}`, "g"), args[i]);
		return text || `❌ Can't find text on language "${langCode}" for command "${commandName}" with key "${key}"`;
	};
}

module.exports = {
	config: {
		name: "noprefix",
		version: "1.2.0",
		author: "JABED",
		countDown: 0,
		role: 2,
		description: "Bot admins and developers can use commands without prefix",
		category: "owner",
		guide: { en: "Just type the command name without prefix. Only bot admins and developers (config adminBot / devUsers) can use this." }
	},

	onStart: async function ({ message, prefix }) {
		return message.reply(
			"✨ No-prefix is on for bot admins and developers.\n" +
			"Anyone in the config adminBot or devUsers list can type any command without prefix, for example: ping\n" +
			`Everyone else uses commands with prefix as usual, for example: ${prefix || "."}ping`
		);
	},

	onChat: async function (ctx) {
		const { api, event, message, threadsData, role, isUserCallCommand } = ctx;
		if (!event || !event.body || typeof event.body !== "string")
			return;
		if (isUserCallCommand)
			return;
		const senderID = event.senderID || event.userID || event.author;
		if (!senderID || !isAllowed(senderID))
			return;
		try {
			if (api.getCurrentUserID && String(api.getCurrentUserID()) === String(senderID))
				return;
		} catch (e) { }

		const prefix = ctx.prefix || global.GoatBot.config.prefix || ".";
		const body = event.body.trim();
		if (!body || body.startsWith(prefix))
			return;

		const parts = body.split(/\s+/);
		const firstWord = parts[0].toLowerCase();
		const args = parts.slice(1);

		let threadData = null;
		try {
			threadData = await threadsData.get(event.threadID);
		} catch (e) { }

		let command = global.GoatBot.commands.get(firstWord)
			|| global.GoatBot.commands.get(global.GoatBot.aliases?.get(firstWord));
		if (!command && threadData?.data?.aliases) {
			for (const cmdName in threadData.data.aliases) {
				if (threadData.data.aliases[cmdName].includes(firstWord)) {
					command = global.GoatBot.commands.get(cmdName);
					break;
				}
			}
		}
		if (!command || typeof command.onStart !== "function")
			return;

		const commandName = command.config.name;
		let needRole = 0;
		if (typeof command.config.role === "number")
			needRole = command.config.role;
		else if (command.config.role && typeof command.config.role === "object")
			needRole = command.config.role.onStart || 0;
		if (event.isGroup && threadData?.data?.setRole?.[commandName] !== undefined)
			needRole = threadData.data.setRole[commandName];
		if (needRole > role)
			return message.reply(`❌ You don't have permission to use "${commandName}".`);

		const countDown = global.client?.countDown;
		let coolDown = command.config.countDown;
		if ((!coolDown && coolDown !== 0) || isNaN(coolDown))
			coolDown = 1;
		if (countDown && coolDown > 0) {
			if (!countDown[commandName])
				countDown[commandName] = {};
			const last = countDown[commandName][senderID] || 0;
			const wait = last + coolDown * 1000 - Date.now();
			if (wait > 0)
				return message.reply(`⏳ Please wait ${(wait / 1000).toFixed(1)}s before using "${commandName}" again.`);
		}

		const langCode = threadData?.data?.lang || global.GoatBot.config.language || "en";
		if (message) {
			message.SyntaxError = async function () {
				return message.reply(`❌ Wrong syntax. Type ${prefix}help ${commandName} to see how to use it.`);
			};
		}

		function removeCommandNameFromBody(body_, prefix_, commandName_) {
			if (arguments.length)
				return String(body_).replace(new RegExp(`^${prefix_}(\\s+|)${commandName_}`, "i"), "").trim();
			return body.replace(new RegExp(`^${firstWord}`, "i"), "").trim();
		}

		try {
			await command.onStart({
				...ctx,
				args,
				commandName,
				getLang: makeGetLang(command, langCode, prefix),
				removeCommandNameFromBody
			});
			if (countDown && coolDown > 0)
				countDown[commandName][senderID] = Date.now();
		} catch (err) {
			console.error(`[NoPrefix] ${commandName}:`, err);
			return message.reply(`❌ "${commandName}" failed: ${err.message || "unknown error"}`);
		}
	}
};
