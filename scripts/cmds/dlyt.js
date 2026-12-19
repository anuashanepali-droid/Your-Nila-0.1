const axios = require("axios");
const fs = require("fs");
const path = require("path");

const API = "https://jabed-youtube-music-api-2.onrender.com";

function getVideoId(url) {
  try {
    const parsed = new URL(url);

    if (parsed.hostname === "youtu.be") {
      return parsed.pathname.slice(1).split("/")[0];
    }

    if (
      parsed.hostname === "youtube.com" ||
      parsed.hostname === "www.youtube.com" ||
      parsed.hostname === "m.youtube.com" ||
      parsed.hostname === "music.youtube.com"
    ) {
      if (parsed.pathname === "/watch") {
        return parsed.searchParams.get("v");
      }

      const match = parsed.pathname.match(
        /^\/(?:shorts|embed|live)\/([a-zA-Z0-9_-]{11})/
      );

      return match ? match[1] : null;
    }

    return null;
  } catch {
    return null;
  }
}

module.exports = {
  config: {
    name: "dlyt",
    aliases: ["dt"],
    version: "1.0.0",
    author: "JABED",
    countDown: 15,
    role: 0,
    description: {
      en: "Download YouTube videos",
      bn: "YouTube ভিডিও ডাউনলোড করুন"
    },
    category: "media",
    guide: {
      en: "{pn} <YouTube URL>",
      bn: "{pn} <YouTube লিংক>"
    }
  },

  langs: {
    en: {
      noLink: "❌ Please provide a YouTube video link.",
      invalid: "❌ Invalid YouTube link.",
      downloading: "⏳ Downloading your YouTube video...",
      success: "✅ Your video is ready!",
      error: "❌ Download failed: %1",
      tooLarge: "❌ Video exceeds the 30 MB API limit."
    },
    bn: {
      noLink: "❌ একটি YouTube ভিডিও লিংক দিন।",
      invalid: "❌ সঠিক YouTube ভিডিও লিংক দিন।",
      downloading: "⏳ আপনার YouTube ভিডিও ডাউনলোড হচ্ছে...",
      success: "✅ আপনার ভিডিও তৈরি!",
      error: "❌ ডাউনলোড ব্যর্থ: %1",
      tooLarge: "❌ ভিডিওটি API-এর ৩০ MB সীমা অতিক্রম করেছে।"
    }
  },

  onStart: async function ({ api, message, args, event, getLang }) {
    const input = args[0] || event.messageReply?.body;

    if (!input) {
      return message.reply(getLang("noLink"));
    }

    const videoId = getVideoId(input);

    if (!videoId) {
      return message.reply(getLang("invalid"));
    }

    const cacheFolder = path.join(__dirname, "cache");

    if (!fs.existsSync(cacheFolder)) {
      fs.mkdirSync(cacheFolder, { recursive: true });
    }

    const filePath = path.join(
      cacheFolder,
      `dlyt_${videoId}_${Date.now()}.mp4`
    );

    try {
      api.setMessageReaction("⏳", event.messageID, () => {}, true);

      const info = await axios.get(`${API}/api/info`, {
        params: { v: videoId },
        timeout: 30000
      });

      if (info.data?.ok === false) {
        throw new Error(info.data.error || "Video information unavailable");
      }

      await message.reply(getLang("downloading"));

      const response = await axios.get(`${API}/api/stream`, {
        params: {
          v: videoId,
          type: "video"
        },
        responseType: "arraybuffer",
        timeout: 120000,
        maxContentLength: 30 * 1024 * 1024,
        maxBodyLength: 30 * 1024 * 1024
      });

      const contentType = response.headers["content-type"] || "";

      if (
        contentType.includes("application/json") ||
        contentType.includes("text/html")
      ) {
        const body = Buffer.from(response.data).toString("utf8");

        let errorMessage = body;

        try {
          const json = JSON.parse(body);
          errorMessage = json.error || json.message || body;
        } catch {}

        throw new Error(errorMessage.slice(0, 300));
      }

      const buffer = Buffer.from(response.data);

      if (!buffer.length) {
        throw new Error("Downloaded video is empty.");
      }

      if (buffer.length > 30 * 1024 * 1024) {
        throw new Error("VIDEO_TOO_LARGE");
      }

      fs.writeFileSync(filePath, buffer);

      api.setMessageReaction("✅", event.messageID, () => {}, true);

      return message.reply(
        {
          body: getLang("success"),
          attachment: fs.createReadStream(filePath)
        },
        () => {
          setTimeout(() => {
            try {
              if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
              }
            } catch (e) {
              console.error("[dlyt] Cleanup:", e.message);
            }
          }, 5000);
        }
      );

    } catch (err) {
      console.error("[dlyt] Error:", err.message);

      api.setMessageReaction("❎", event.messageID, () => {}, true);

      try {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      } catch {}

      let error = err.message;

      if (error === "VIDEO_TOO_LARGE" ||
          err.response?.status === 413) {
        error = getLang("tooLarge");
      } else if (err.code === "ECONNABORTED") {
        error = "Request timeout. Please try again.";
      } else if (err.response?.status === 404) {
        error = "Video not found.";
      } else if (err.response?.status === 429) {
        error = "Too many requests. Try again later.";
      }

      return message.reply(getLang("error", error));
    }
  }
};
