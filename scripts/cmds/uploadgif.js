const fs = require("fs");
const path = require("path");

module.exports = {
  config: {
    name: "uploadgif",
    aliases: ["gifupload"],
    version: "1.0.0",
    author: "JABED",
    countDown: 5,
    role: 2,
    shortDescription: "Upload the four Avatar GIFs to Messenger",
    category: "owner",
    guide: "{pn}"
  },

  onStart: async function ({ api, event }) {
    const files = [
      { name: "ANGRY", file: "angry.gif" },
      { name: "LOVE", file: "love.gif" },
      { name: "CRY", file: "cry.gif" },
      { name: "LAUGH", file: "laugh.gif" }
    ];

    const results = [];

    for (const item of files) {
      const filePath = path.join(__dirname, "gifs", item.file);

      if (!fs.existsSync(filePath)) {
        results.push(`${item.name}: file missing (${item.file})`);
        continue;
      }

      try {
        const uploaded = await api.uploadAttachment(
          fs.createReadStream(filePath)
        );

        const first = Array.isArray(uploaded) ? uploaded[0] : uploaded;
        const id =
          first?.image_id ||
          first?.gif_id ||
          first?.attachment_id ||
          (first && typeof first === "object"
            ? Object.values(first).find(value =>
                typeof value === "string" || typeof value === "number"
              )
            : null);

        results.push(
          id
            ? `${item.name}: ${id}`
            : `${item.name}: uploaded, but ID format was not recognized`
        );
      } catch (error) {
        results.push(`${item.name}: upload failed — ${error.message}`);
      }
    }

    return api.sendMessage(
      "Messenger Avatar GIF upload results\n\n" + results.join("\n"),
      event.threadID,
      event.messageID
    );
  }
};
