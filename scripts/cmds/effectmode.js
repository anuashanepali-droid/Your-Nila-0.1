const fs = require("fs-extra");
const path = require("path");

module.exports = {
	config: {
		name: "effectmode",
		version: "1.0",
		author: "JABED",
		countDown: 3,
		role: 2,
		description: "Turn random message effect on/off for all command replies",
		category: "owner",
		guide: "{pn} on | off"
	},

	onStart: async function ({ message, args }) {
		const arg = (args[0] || "").toLowerCase();
		if (arg !== "on" && arg !== "off")
			return message.reply({ body: `✨ Effect mode is ${global.effectMode === false ? "OFF" : "ON"}\nUse: .effectmode on | off`, noEffect: true });
		global.effectMode = arg === "on";
		try {
			await fs.writeJson(path.join(__dirname, "..", "..", "effectmode.json"), { on: global.effectMode });
		} catch (e) {}
		return message.reply({ body: `✨ Random effect mode ${global.effectMode ? "ON ❤️🔥🎉" : "OFF"}`, noEffect: true });
	}
};
