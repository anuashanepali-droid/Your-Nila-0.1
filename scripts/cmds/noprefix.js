module.exports = {
  config: {
    name: "noprefix",
    version: "1.1.0",
    author: "JABED D KURÕ",
    countDown: 0,
    role: 2,
    description: "Allows specific owners to use commands without any prefix",
    category: "owner",
    guide: { en: "Just type command name without prefix (Owner Only)" }
  },

  onStart: async function ({ api, event }) {
    return api.sendMessage("✨ No-Prefix mode আপনার দেওয়া আইডিগুলোর জন্য সচল আছে।", event.threadID);
  },

  onChat: async function ({ api, event, threadsData, usersData, dashBoardData, message }) {
    const ALLOWED_IDS = ["61576355017916", "100059794962025", "61591169410501", "100005916361710", "61596723346912"];

    if (!ALLOWED_IDS.includes(event.senderID)) return;
    if (!event.body) return;

    const body = event.body.trim();
    const firstWord = body.split(" ")[0].toLowerCase();
    
    const allCommands = Array.from(global.GoatBot.commands.keys());

    if (allCommands.includes(firstWord)) {
      const command = global.GoatBot.commands.get(firstWord);
      
      const threadData = await threadsData.get(event.threadID);
      const prefix = threadData.data.prefix || global.GoatBot.config.prefix;

      if (body.startsWith(prefix)) return;

      const args = body.split(" ").slice(1);

      try {
        await command.onStart({
          api,
          event,
          args,
          message,
          usersData,
          threadsData,
          dashBoardData,
          role: 2,
          commandName: firstWord,
          getLang: (key, ...args) => key
        });
      } catch (error) {
        console.error(`[NoPrefix Error] Command: ${firstWord}`, error);
      }
    }
  }
};
