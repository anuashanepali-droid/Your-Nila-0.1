module.exports = {
  config: {
    name: "spam",
    version: "1.0.0",
    role: 2,
    author: "JABED D KURÕ",
    shortDescription: { en: "Spam a message multiple times" },
    longDescription: { en: "Send a specific message multiple times in the chat" },
    category: "spam",
    guide: { en: "{pn} [message] [amount]" }
  },

  onStart: async function ({ message, event, args }) {
    if (!args || args.length < 2) {
      return message.reply("Invalid syntax. Usage: spam [message] [amount]");
    }

    const count = parseInt(args[args.length - 1]);
    const msg = args.slice(0, -1).join(" ");

    if (isNaN(count) || count <= 0) {
      return message.reply("Please provide a valid amount (number greater than 0)");
    }

    if (count > 50) {
      return message.reply("Maximum spam limit is 50 to prevent Facebook account block!");
    }

    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        message.reply(msg);
      }, i * 300);
    }
  }
};
