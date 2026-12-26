const { Readable } = require("stream");
const SERVER = "https://pro-vao-server-kchy.onrender.com";
let key, cache = {};

async function gif(name) {
	if (!cache[name]) {
		if (!key) key = (await (await fetch(SERVER + "/v1/register", {
			method: "POST", headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ botName: "teffect" })
		})).json()).apiKey;
		const res = await fetch(SERVER + "/v1/avatar-gif/" + name, { headers: { "x-api-key": key } });
		if (!res.ok) throw new Error("pro-vao server error: " + res.status);
		cache[name] = Buffer.from(await res.arrayBuffer());
	}
	const stream = Readable.from(cache[name]);
	stream.path = name + ".gif";
	return stream;
}

module.exports = {
	config: {
		name: "teffect", aliases: ["teff"], version: "3.3.0", author: "JABED",
		countDown: 3, role: 0, category: "fun",
		description: { en: "Send a message with a Messenger effect" },
		guide: { en: "   {pn} <effect> <message>\n   {pn} list\n   Example: {pn} fire hello\n   Example: {pn} avatar_laugh zehahaha" }
	},
	langs: {
		en: {
			list: "Available effects:\n%1",
			missingText: "Please enter the message to send with the effect",
			unknownEffect: "Unknown effect \"%1\", use {pn} list to view available effects",
			error: "An error occurred: %1"
		}
	},
	onStart: async function ({ api, args, event, message, getLang }) {
		const avatars = { avatar_love: "love", avatar_anger: "angry", avatar_laugh: "laugh", avatar_cry: "cry" };
		const names = ["love", "gift_wrap", "celebration", "fire", ...Object.keys(avatars)];
		let effect = String(args[0] || "").toLowerCase(), rest = args.slice(1);
		if (effect === "avatar" && rest[0]) {
			effect = "avatar_" + (rest[0].toLowerCase() === "angry" ? "anger" : rest[0].toLowerCase());
			rest = rest.slice(1);
		}
		if (!effect || effect === "list") return message.reply(getLang("list", names.join(", ")));
		if (!names.includes(effect)) return message.reply(getLang("unknownEffect", effect));
		const body = rest.join(" "), isAvatar = effect.startsWith("avatar_");
		if (!body && !isAvatar) return message.reply(getLang("missingText"));
		api.setMessageReaction("⏳", event.messageID, () => { }, true);
		try {
			if (isAvatar) {
				const name = avatars[effect], attachment = await gif(name);
				if (api.sendAvatarEffect) await api.sendAvatarEffect({ body: body || " ", attachment }, event.threadID, name === "angry" ? "anger" : name);
				else await api.sendMessage({ body: body || " ", attachment, effect }, event.threadID);
			} else await message.reply({ body, effect });
			api.setMessageReaction("✅", event.messageID, () => { }, true);
		} catch (err) {
			api.setMessageReaction("❌", event.messageID, () => { }, true);
			return message.reply(getLang("error", err.message || JSON.stringify(err)));
		}
	}
};
