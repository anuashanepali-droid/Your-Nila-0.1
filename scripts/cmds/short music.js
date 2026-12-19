const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

module.exports = {
  config: {
    name: "shortmsg",
    aliases: ["smsg"],
    version: "1.0",
    author: "JABED",
    countDown: 5,
    role: 0,
    description: {
      en: "Search and send a song as Messenger audio",
      bn: "গান খুঁজে মেসেঞ্জারে অডিও হিসেবে পাঠান"
    },
    category: "media",
    guide: {
      en: "{pn} <song name>\n   Example: {pn} shape of you",
      bn: "{pn} <গানের নাম>\n   উদাহরণ: {pn} shape of you"
    }
  },

  langs: {
    en: {
      missingQuery: "Please enter a song name.\nExample: %1 shape of you",
      notFound: "Could not find an audio stream for \"%1\".",
      error: "Failed to fetch or send the song. Please try again later."
    },
    bn: {
      missingQuery: "দয়া করে একটি গানের নাম লিখুন।\nউদাহরণ: %1 shape of you",
      notFound: "\"%1\" এর জন্য কোনো অডিও পাওয়া যায়নি।",
      error: "গানটি আনতে বা পাঠাতে সমস্যা হয়েছে। পরে আবার চেষ্টা করুন।"
    }
  },

  onStart: async function ({ api, event, args, message, getLang, commandName }) {
    const query = args.join(" ").trim();
    const prefix = global.utils.getPrefix(event.threadID);

    if (!query) {
      return message.reply(getLang("missingQuery", `${prefix}${commandName}`));
    }

    const cacheDir = path.join(__dirname, "cache");
    const tempFilePath = path.join(
      cacheDir,
      `${event.senderID}_${Date.now()}_${global.utils.randomString(6)}.mp3`
    );

    try {
      await message.reaction("⏳", event.messageID);

      // Search tracks via iTunes Search API (no API key required)
      const searchRes = await axios.get("https://itunes.apple.com/search", {
        params: {
          term: query,
          media: "music",
          entity: "song",
          limit: 5
        },
        timeout: 15000
      });

      const results = Array.isArray(searchRes.data?.results) ? searchRes.data.results : [];
      const track = results.find((item) => typeof item.previewUrl === "string" && item.previewUrl.length > 0);

      if (!track) {
        await message.reaction("❌", event.messageID);
        return message.reply(getLang("notFound", query));
      }

      await fs.ensureDir(cacheDir);

      // Download audio stream and save temporarily as .mp3 for Messenger audio attachment
      const audioRes = await axios.get(track.previewUrl, {
        responseType: "arraybuffer",
        timeout: 20000
      });

      await fs.writeFile(tempFilePath, Buffer.from(audioRes.data));

      const title = track.trackName || query;
      const artist = track.artistName || "Unknown Artist";

      await message.reply({
        body: `🎵 ${title} — ${artist}`,
        attachment: fs.createReadStream(tempFilePath)
      });

      await message.reaction("✅", event.messageID);
    } catch (err) {
      await message.reaction("❌", event.messageID).catch(() => {});
      return message.reply(getLang("error"));
    } finally {
      if (await fs.pathExists(tempFilePath)) {
        await fs.remove(tempFilePath).catch(() => {});
      }
    }
  }
};
