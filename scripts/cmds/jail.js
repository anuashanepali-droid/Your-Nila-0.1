const axios = require('axios');
const fs = require('fs-extra');
const path = require('path');

module.exports = {
    config: {
        name: "jail",
        version: "3.0.0",
        author: "JABED",
        countDown: 5,
        role: 0,
        description: "Silent Premium Jail Effect",
        category: "premium",
        guide: "{pn} @tag | reply"
    },

    onStart: async function ({ api, event }) {
        const { threadID, messageID, senderID, mentions, type, messageReply } = event;

        let targetID = (type === "message_reply") ? messageReply.senderID : 
                       (Object.keys(mentions).length > 0) ? Object.keys(mentions)[0] : senderID;

        const cachePath = path.join(__dirname, 'cache', `jail_${targetID}.png`);

        try {
            const avatarUrl = `https://graph.facebook.com/${targetID}/picture?width=1024&height=1024&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;
            
            const jailApi = `https://api.popcat.xyz/jail?image=${encodeURIComponent(avatarUrl)}`;

            const response = await axios.get(jailApi, { 
                responseType: 'arraybuffer',
                timeout: 20000 
            });

            await fs.ensureDir(path.join(__dirname, 'cache'));
            await fs.outputFile(cachePath, Buffer.from(response.data));

            return api.sendMessage({
                body: "Funny Effect: JAIL Successful <🐸",
                attachment: fs.createReadStream(cachePath)
            }, threadID, () => {
                if (fs.existsSync(cachePath)) fs.unlinkSync(cachePath);
            }, messageID);

        } catch (error) {
            console.error(error);
            return api.sendMessage("❌ 𝐏𝐫𝐞𝐦𝐢𝐮𝐦 𝐄𝐫𝐫𝐨𝐫: 𝐔𝐧𝐚𝐛𝐥𝐞 𝐭𝐨 𝐠𝐞𝐧𝐞𝐫𝐚𝐭𝐞 𝐞𝐟𝐟𝐞𝐜𝐭.", threadID, messageID);
        }
    }
};
