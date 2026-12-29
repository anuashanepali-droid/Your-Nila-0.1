const axios = require("axios");

async function askGemini(prompt) {
        let lastError = null;
        for (let i = 0; i < 3; i++) {
                try {
                        const response = await axios.post("https://jabed-mini.vercel.app/v1/responses", {
                                model: "gemini-3.5-flash-lite",
                                input: prompt
                        }, { timeout: 60000 });
                        const data = response.data || {};
                        let reply = data.output_text || "";
                        if (!reply && Array.isArray(data.output)) {
                                for (const item of data.output) {
                                        for (const part of item.content || []) {
                                                if (part.text) reply += part.text;
                                        }
                                }
                        }
                        reply = String(reply).trim();
                        if (reply) return reply;
                        lastError = new Error("empty response");
                } catch (err) {
                        lastError = err;
                }
        }
        throw lastError || new Error("empty response");
}

module.exports = {
        config: {
                name: "gemini",
                version: "3.8",
                author: "JABED",
                countDown: 10,
                role: 0,
                category: "ai",
                guide: {
                        vi: "   {pn} <câu hỏi>: Hỏi bất cứ điều gì với AI",
                        en: "   {pn} <prompt>: Ask anything to AI"
                }
        },

        langs: {
                en: {
                        noPrompt: "• Baby, please provide a question\n\nExample: {pn} Who are you?",
                        noResponse: "× No response received from AI.",
                        error: "× API error: %1"
                },
                vi: {
                        noPrompt: "• Cưng ơi, vui lòng nhập câu hỏi! Ví dụ: {pn} Bạn là ai?",
                        noResponse: "× Không nhận được phản hồi từ AI.",
                        error: "× Lỗi API: %1"
                }
        },

        onStart: async function ({ api, event, args, message, getLang }) {
                const prompt = args.join(" ");
                if (!prompt) return message.reply(getLang("noPrompt"));
                return await handleGemini(api, event, prompt, [], this.config.name, getLang);
        },

        onReply: async function ({ api, event, Reply, args, getLang }) {
                if (Reply.author !== event.senderID) return;
                const prompt = args.join(" ");
                if (!prompt) return;
                return await handleGemini(api, event, prompt, Reply.history || [], this.config.name, getLang);
        }
};

async function handleGemini(api, event, prompt, history, commandName, getLang) {
        try {
                let input = prompt;
                if (history.length > 0) {
                        input = history.map(item => `User: ${item.q}\nAI: ${item.a}`).join("\n")
                                + `\nUser: ${prompt}`;
                }
                const replyText = await askGemini(input) || getLang("noResponse");
                const newHistory = history.concat({ q: prompt, a: replyText }).slice(-3);

                api.sendMessage(replyText, event.threadID, (error, info) => {
                        if (!error) {
                                global.GoatBot.onReply.set(info.messageID, {
                                        commandName: commandName,
                                        author: event.senderID,
                                        messageID: info.messageID,
                                        history: newHistory,
                                        type: "reply"
                                });
                        }
                }, event.messageID);

        } catch (err) {
                api.sendMessage(getLang("error", err.message), event.threadID, event.messageID);
        }
}

module.exports.askGemini = askGemini;
