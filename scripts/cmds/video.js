const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const yts = require("yt-search");

module.exports = {
  config: {
    name: "video",
    aliases: ["v", "ytv"],
    version: "1.1.0",
    author: "JABED",
    countDown: 5,
    role: 0,
    shortDescription: "YouTube video and audio downloader",
    longDescription: "Search YouTube and download videos or audio using reply.",
    category: "media",
    guide: {
      en: "{pn} [search query]\n{pn} -a [search query]"
    }
  },

  onStart: async function ({ api, event, args }) {
    // পুরো মেসেজ থেকে কমান্ড বাদ দিয়ে সার্চ টেক্সট নেওয়া
    const body = (event.body || "").trim();

    let query = body
      ? body.replace(/^\S+\s*/, "").trim()
      : args.join(" ").trim();

    let isAudio = false;

    // Audio mode
    if (/^-a(?:\s+|$)/i.test(query)) {
      isAudio = true;
      query = query.replace(/^-a\s*/i, "").trim();
    }

    if (!query) {
      return api.sendMessage(
        "❌ Please enter a search query.\n\nExample:\n.video sigma aura edit\n.video -a night changes",
        event.threadID,
        event.messageID
      );
    }

    try {
      // YouTube search: পুরো query ব্যবহার করা হচ্ছে
      const search = await yts(query);

      if (!search || !search.videos || !search.videos.length) {
        throw new Error("No YouTube results found.");
      }

      // ১০ মিনিটের কম ভিডিও অগ্রাধিকার
      let filteredVideos = search.videos.filter(
        video => video.seconds > 0 && video.seconds <= 600
      );

      if (!filteredVideos.length) {
        filteredVideos = search.videos;
      }

      const results = filteredVideos.slice(0, 6);

      let msgBody =
        `🔎 Found ${results.length} results for "${query}".\n` +
        `Reply with the number to download:\n` +
        `(Reply "1 -a" for audio)\n\n`;

      const listData = [];
      const thumbnails = [];

      // Search results তৈরি
      for (let i = 0; i < results.length; i++) {
        const video = results[i];

        const views = Number(video.views || 0).toLocaleString();

        msgBody +=
          `${i + 1}. ${video.title}\n` +
          `Time: ${video.timestamp || "Unknown"}\n` +
          `Channel: ${video.author?.name || "Unknown"}\n` +
          `Views: ${views}\n\n`;

        listData.push({
          title: video.title,
          url: video.url,
          channel: video.author?.name || "Unknown",
          views: views
        });

        // Thumbnail
        if (video.thumbnail) {
          try {
            const img = await global.utils.getStreamFromURL(
              video.thumbnail
            );
            thumbnails.push(img);
          } catch (e) {
            // Thumbnail unavailable হলে search বন্ধ হবে না
          }
        }
      }

      // Results পাঠানো
      const sentMsg = await api.sendMessage(
        {
          body: msgBody,
          attachment: thumbnails
        },
        event.threadID
      );

      // Reply data save
      global.GoatBot.onReply.set(sentMsg.messageID, {
        commandName: this.config.name,
        author: event.senderID,
        videos: listData,
        isAudio: isAudio,
        listMessageID: sentMsg.messageID
      });

    } catch (err) {
      console.error("[VIDEO SEARCH ERROR]", err);

      api.sendMessage(
        `❌ Error: YouTube search failed.\n${err.message}`,
        event.threadID,
        event.messageID
      );
    }
  },

  onReply: async function ({ api, event, Reply }) {
    if (event.senderID !== Reply.author) return;

    const input = (event.body || "").trim();

    // Audio reply support: 1 -a
    const audioMatch = input.match(/^(\d+)\s*-a$/i);
    const numberMatch = input.match(/^(\d+)$/);

    const choice = audioMatch
      ? parseInt(audioMatch[1], 10)
      : numberMatch
        ? parseInt(numberMatch[1], 10)
        : NaN;

    if (
      isNaN(choice) ||
      choice < 1 ||
      choice > Reply.videos.length
    ) {
      return api.sendMessage(
        "❌ Invalid selection.\nPlease reply with a valid number.",
        event.threadID,
        event.messageID
      );
    }

    // Audio mode: original mode অথবা reply-তে -a
    const isAudio = Reply.isAudio || !!audioMatch;

    const selectedVideo = Reply.videos[choice - 1];
    const videoUrl = selectedVideo.url;

    // Valid choice হওয়ার পর list delete
    if (Reply.listMessageID) {
      try {
        await api.unsendMessage(Reply.listMessageID);
      } catch (e) {}
    }

    const cacheDir = path.join(__dirname, "cache");
    let filePath;

    try {
      api.setMessageReaction(
        "⏳",
        event.messageID,
        () => {},
        true
      );

      api.sendMessage(
        `⬇️ Downloading ${isAudio ? "Audio 🎧" : "Video 🎥"}...\nPlease wait.`,
        event.threadID
      );

      // Downloader API
      const apiUrl =
        `https://toshiro-editz-api.vercel.app/downloader/alldl?url=${encodeURIComponent(videoUrl)}`;

      const res = await axios.get(apiUrl, {
        timeout: 60000
      });

      const data = res.data?.result || res.data;

      const downloadUrl =
        data?.high_quality ||
        data?.video ||
        data?.url ||
        res.data?.url;

      if (
        !downloadUrl ||
        typeof downloadUrl !== "string"
      ) {
        throw new Error("Download link not found from API.");
      }

      // Cache directory
      await fs.ensureDir(cacheDir);

      const extension = isAudio ? "m4a" : "mp4";

      filePath = path.join(
        cacheDir,
        `yt_${Date.now()}_${Math.floor(Math.random() * 10000)}.${extension}`
      );

      // Download file
      const downloadResponse = await axios.get(downloadUrl, {
        responseType: "arraybuffer",
        timeout: 120000,
        maxContentLength: 100 * 1024 * 1024,
        maxBodyLength: 100 * 1024 * 1024
      });

      const buffer = Buffer.from(downloadResponse.data);

      if (!buffer.length) {
        throw new Error("Downloaded file is empty.");
      }

      await fs.writeFile(filePath, buffer);

      // Caption
      const caption = isAudio
        ? `🎧 Audio: ${selectedVideo.title}\n👤 Channel: ${selectedVideo.channel}`
        : `🎬 Title: ${selectedVideo.title}\n👤 Channel: ${selectedVideo.channel}\n👁 Views: ${selectedVideo.views}`;

      // Send downloaded file
      await new Promise((resolve, reject) => {
        api.sendMessage(
          {
            body: caption,
            attachment: fs.createReadStream(filePath)
          },
          event.threadID,
          (err, info) => {
            if (err) return reject(err);
            resolve(info);
          },
          event.messageID
        );
      });

      api.setMessageReaction(
        "✅",
        event.messageID,
        () => {},
        true
      );

    } catch (err) {
      console.error("[VIDEO DOWNLOAD ERROR]", err);

      api.setMessageReaction(
        "❌",
        event.messageID,
        () => {},
        true
      );

      api.sendMessage(
        `❌ Download failed.\n${err.message}`,
        event.threadID,
        event.messageID
      );

    } finally {
      // Cache cleanup
      if (filePath) {
        try {
          await fs.remove(filePath);
        } catch (e) {
          console.error("Cache cleanup error:", e);
        }
      }
    }
  }
};
