const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");

module.exports = {
  config: {
    name: "story",
    aliases: ["st", "poststory", "upstory"],
    version: "1.0.6",
    author: "Jabed",
    countDown: 10,
    role: 0,
    description: { en: "Post an image as Facebook story" },
    category: "media",
    guide: { en: "{pn} — reply to a photo" }
  },

  onStart: async function ({ api, event, message }) {
    const { messageReply, messageID } = event;

    if (!messageReply?.attachments?.length)
      return message.reply("ছবিতে রিপ্লাই দিয়ে story কমান্ড দাও।");

    const att = messageReply.attachments[0];
    if (att.type !== "photo" && att.type !== "animated_image")
      return message.reply("শুধু ছবি দিয়ে স্টোরি করা যাবে।");

    if (typeof api.storyManager !== "function")
      return message.reply("তোমার FCA-তে storyManager নেই।");

    api.setMessageReaction("⏳", messageID, () => {}, true);

    const cacheDir = path.join(__dirname, "cache");
    fs.ensureDirSync(cacheDir);
    const filePath = path.join(cacheDir, `story_${Date.now()}.jpg`);

    try {
      // ১) ছবি ডাউনলোড
      const res = await axios.get(att.url, { responseType: "stream", timeout: 60000 });
      await new Promise((ok, bad) => {
        const w = fs.createWriteStream(filePath);
        res.data.pipe(w);
        w.on("finish", ok);
        w.on("error", bad);
      });

      // ২) storyManager দিয়ে আপলোড
      const result = await api.storyManager({
        action: "add",
        attachment: fs.createReadStream(filePath)
      });

      try { fs.unlinkSync(filePath); } catch {}

      // ৩) check-এর ওপর ভরসা না করে response-এর ভেতর থেকেই যাচাই
      const bucket = result?.full_response?.data?.story_create?.viewer?.actor?.story_bucket?.nodes?.[0];
      const storyId = result?.story_id || bucket?.first_story_to_show?.id;
      const loggingToken = result?.logging_token || result?.full_response?.data?.story_create?.logging_token;
      const photoID = result?.photoID;

      const verified = !!(result?.success && (storyId || loggingToken) && photoID);

      if (verified) {
        api.setMessageReaction("✅", messageID, () => {}, true);
        return message.reply("Story posted ✅");
      }

      api.setMessageReaction("❌", messageID, () => {}, true);
      return message.reply("Story post হয়েছে কিনা যাচাই করা যায়নি — Facebook রেসপন্স অসম্পূর্ণ।");

    } catch (e) {
      console.error("story error:", e.message);
      api.setMessageReaction("❌", messageID, () => {}, true);
      try { if (fs.existsSync(filePath)) fs.unlinkSync(filePath); } catch {}
      return message.reply("Story post করা যায়নি: " + (e.message || e));
    }
  }
};
