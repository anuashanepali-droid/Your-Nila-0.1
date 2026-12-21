
module.exports = {
	config: {
		name: "effect",
		version: "1.1",
		author: "JABED VAO",
		countDown: 5,
		role: 0,
		description: {
			en: "Send a message with a Messenger effect"
		},
		category: "fun",
		guide: {
			en: "   {pn} <effect> <message>"
				+ "\n   {pn} list: show all available effects"
				+ "\n   Example: {pn} fire hello"
		}
	},

	langs: {
		en: {
			list: "Available effects (* = not verified yet):\n%1",
			missingText: "Please enter the message to send with the effect",
			unknownEffect: "Unknown effect \"%1\", use {pn} list to view available effects",
			notSent: "The message was not sent (the effect may not be supported right now)",
			error: "An error occurred: %1"
		}
	},

	onStart: async function ({ api, args, event, message, getLang }) {
		// the effects the installed fca really knows (love, gift_wrap, celebration, fire verified; avatar_* not verified)
		const known = typeof api.listEffects === "function"
			? api.listEffects()
			: [
				{ name: "love", verified: true }, { name: "gift_wrap", verified: true },
				{ name: "celebration", verified: true }, { name: "fire", verified: true }
			];
		const effectNames = known.map(e => e.name);

		if (!args[0] || args[0] == "list")
			return message.reply({ body: getLang("list", known.map(e => e.name + (e.verified ? "" : " *")).join(", ")), noEffect: true });

		const effect = args[0].toLowerCase();
		if (!effectNames.includes(effect))
			return message.reply({ body: getLang("unknownEffect", effect), noEffect: true });

		const isAvatar = effect.startsWith("avatar_");
		const body = args.slice(1).join(" ");
		if (!body && !isAvatar)
			return message.reply({ body: getLang("missingText"), noEffect: true });

		api.setMessageReaction("⏳", event.messageID, () => { }, true);
		try {
			const info = await message.reply({ body: body || " ", effect });
			// message.reply keeps quiet when sending fails and then returns nothing: do not claim success
			if (!info) throw new Error(getLang("notSent"));
			api.setMessageReaction("✅", event.messageID, () => { }, true);
		}
		catch (err) {
			api.setMessageReaction("❌", event.messageID, () => { }, true);
			return message.reply({ body: getLang("error", err.message || JSON.stringify(err)), noEffect: true });
		}
	}
};
        
