const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

module.exports = {
  config: {
    name: "owner",
    version: "1.3.1",
    author: "JABED D KURÕ",
    role: 0,
    shortDescription: "Owner information with image",
    category: "Information",
    guide: {
      en: "owner"
    }
  },

  onStart: async function ({ api, event }) {
    const ownerText = 
`╭─ 👑 Oᴡɴᴇʀ Iɴғᴏ 👑 ─╮
│ 👤 Nᴀᴍᴇ       : RORONOA JABED 
│ 🧸 Nɪᴄᴋ       : JABED 
│ 🎂 Aɢᴇ        : 18+
│ 💘 Rᴇʟᴀᴛɪᴏɴ : Sɪɴɢʟᴇ
│ 🎓 Pʀᴏғᴇssɪᴏɴ : Sᴛᴜᴅᴇɴᴛ
│ 📚 Eᴅᴜᴄᴀᴛɪᴏɴ : Iɴᴛᴇʀ 2ɴᴅ Yᴇᴀʀ
│ 🏡 Lᴏᴄᴀᴛɪᴏɴ : Cox's Bazar 
├─ 🔗 Cᴏɴᴛᴀᴄᴛ ─╮
│ 📘 FB       :  https://m.me/61596723346912 ,
│ 💬 Messenger: m.me/61596723346912 ,
│ 📞 WhatsApp  : wa.me/01840100926
╰────────────────╯`;

    const imgLink = "https://i.postimg.cc/prLHvQ11/1767018171452.jpg"; 

    const cacheDir = path.join(__dirname, "cache");
    const imgPath = path.join(cacheDir, `owner_${Date.now()}.jpg`);

    try {
      await fs.ensureDir(cacheDir);

      const imgRes = await axios.get(imgLink, { responseType: "arraybuffer" });
      await fs.writeFile(imgPath, Buffer.from(imgRes.data));

      api.sendMessage(
        {
          body: ownerText,
          attachment: fs.createReadStream(imgPath)
        },
        event.threadID,
        () => {
          if (fs.existsSync(imgPath)) {
            fs.unlinkSync(imgPath);
          }
        },
        event.messageID
      );
    } catch (error) {
      console.log("Image download error: ", error);
      
      api.sendMessage(ownerText, event.threadID, event.messageID);
    }
  }
};
