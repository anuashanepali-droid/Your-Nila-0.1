const axios = require("axios");

module.exports = {
  config: {
    name: "adduser",
    version: "2.0.0",
    role: 0,
    author: "JABED VAO",
    shortDescription: { en: "Add user to group" },
    longDescription: { en: "Add a user to the group with a Facebook UID or profile link, and see who it is" },
    category: "system",
    guide: { en: "[uid/link]" }
  },

  onStart: async function ({ message, event, args, api, usersData }) {
    const { threadID } = event;

    if (!args || !args[0]) {
      return message.reply("UID বা Link দিন......");
    }

    const input = String(args[0]).trim();

    // 1) a UID given directly
    if (/^\d{5,20}$/.test(input)) {
      return addUser(input, threadID, message, api, usersData);
    }

    // 2) a profile link: the account's own session resolves it (api.getUID), the old page scrape is only the backup
    if (!input.includes("facebook.com") && !input.includes("fb.com")) {
      return message.reply("Facebook link দিন.....");
    }

    let uid = null;
    try {
      uid = await new Promise((resolve, reject) => {
        api.getUID(input, (err, id) => (err ? reject(err) : resolve(id)));
      });
    } catch (e) {
      uid = null;
    }

    if (!uid) {
      try {
        const res = await axios.get(input);
        const match = String(res.data).match(/"userID":"(\d+)"/);
        if (match) uid = match[1];
      } catch (e) {
        uid = null;
      }
    }

    if (!uid) return message.reply("UID পাওয়া যায়নি.....\nপ্রোফাইল Public না হলে লিংক থেকে UID বের হয় না, সরাসরি UID দিন।");
    return addUser(uid, threadID, message, api, usersData);
  }
};

// name, link and photo of the person (never blocks the add)
async function profileOf(uid, api, usersData) {
  const out = { name: null, link: "https://www.facebook.com/" + uid, avatar: null };
  try {
    const info = await api.getUserInfo(uid);
    const u = info && info[uid];
    if (u) {
      out.name = u.name || null;
      if (u.profileUrl) out.link = u.profileUrl;
    }
  } catch (e) { /* ignore */ }
  try {
    if (usersData && typeof usersData.getAvatarUrl === "function" && global.utils && global.utils.getStreamFromURL) {
      const url = await usersData.getAvatarUrl(uid);
      if (url) out.avatar = await global.utils.getStreamFromURL(url);
    }
  } catch (e) { /* ignore */ }
  return out;
}

function card(p, uid) {
  return `\n\n👤 নাম: ${p.name || "পাওয়া যায়নি"}\n🆔 UID: ${uid}\n🔗 ${p.link}`;
}

async function addUser(uid, threadID, message, api, usersData) {
  const p = await profileOf(uid, api, usersData);
  const reply = (text) => message.reply(p.avatar ? { body: text, attachment: p.avatar } : text);

  try {
    const result = await api.addUserToGroup(uid, threadID);

    if (result && result.pending) {
      return reply("Request list এ add হয়েছে ✔️\n(গ্রুপে অনুমোদন চালু আছে, অ্যাডমিন Approve করলে ঢুকবে)" + card(p, uid));
    }
    return reply("Successfully added ✔️" + card(p, uid));
  } catch (err) {
    const code = err && err.code;
    let text;
    if (code === "ALL_ALREADY_IN_GROUP") text = "এই ইউজার গ্রুপে আগেই আছে.....";
    else if (code === "NOT_ADDED") text = "Add করা যায়নি ❌\nএই ইউজারের Privacy সেটিংসে হয়তো শুধু বন্ধুরা গ্রুপে অ্যাড করতে পারে, বা সে বটের আইডিকে Block করেছে।";
    else if (code === "NOT_GROUP") text = "এটা গ্রুপ চ্যাট না, তাই কাউকে add করা যায় না।";
    else if (code === "INVALID_ID") text = "UID ঠিক নেই, শুধু সংখ্যা দিন।";
    else text = "Add করার অনুরোধ পাঠানো যায়নি..!\nকিছুক্ষণ পর আবার চেষ্টা করুন।";
    return reply(text + card(p, uid));
  }
}
