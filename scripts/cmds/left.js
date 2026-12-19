const { createCanvas, loadImage } = require("canvas");
const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");

/* ══════════════════════════════════════════════════════════════
   🪦 TEMPLATE
   ══════════════════════════════════════════════════════════════ */
const TEMPLATE_URL = "https://files.catbox.moe/ugr1d6.jpg";

/* Messenger আইকনের জায়গা (ছবির মাপের অনুপাতে)
   x, y = কেন্দ্র, size = ব্যাস (width এর অনুপাতে)
   ছবি ঠিক জায়গায় না বসলে শুধু এই তিনটা সংখ্যা বদলাও */
const POS = { x: 0.509, y: 0.514, size: 0.325 };

/* কেউ গ্রুপ থেকে নিজে চলে গেলে অটো কাজ করবে।
   কেউ তাকে কিক করলেও চালাতে চাইলে এটা true করো */
const INCLUDE_KICKED = false;

/* {name} এর জায়গায় লেফট নেওয়া মেম্বারের নাম বসবে (ট্যাগ সহ) */
const FUNNY_LINES = [
  "😹 {name} মেম্বার লেফট নিয়ে পালিয়েছে! গ্রুপের বিল দেওয়ার ভয়ে নাকি?",
  "⚰️ {name} গ্রুপ থেকে লেফট নিয়েছে, সবাই এক মিনিট নীরবতা পালন করো 😭",
  "🏃‍♂️ {name} লেফট নিয়েছে! নিশ্চয়ই আমরা তার স্ট্যান্ডার্ডের না 🤣",
  "😂 {name} চলে গেছে, মনে হয় ডাটা শেষ হয়ে গেছে!",
  "💀 {name} গ্রুপ ছেড়ে দিয়েছে, তার আত্মার শান্তি কামনা করছি 🕯️",
  "🤣 {name} লেফট নিয়েছে! আমাদের মজার জ্বালা সহ্য করতে পারেনি ভাই",
  "😹 {name} গ্রুপ থেকে ভাগলবা! ধরে আনো কেউ, আরও মজা বাকি ছিল",
  "🕯️ {name} মেম্বার লেফট নিয়েছে। আজ থেকে গ্রুপটা একটু শান্ত, একটু ফাঁকা 😔",
  "😆 {name} লেফট! বউ বলেছে নাকি গ্রুপ ছাড়তে নয়তো ঘরে ঢুকতে দেবে না?",
  "🪦 {name} আর নেই (গ্রুপে)! মৃত্যুর কারণ: লেফট নেওয়ার বদ অভ্যাস",
  "😭 {name} চলে গেল, আর কার সাথে গিবত করব এখন?",
  "🤡 {name} লেফট নিয়েছে! আরে ভাই, রাগ করে কি গ্রুপ ছাড়তে হয়?",
  "🚪 {name} দরজা খুলে বেরিয়ে গেছে, আর ফিরবে না মনে হয় 😹",
  "🙏 {name} গ্রুপ ছেড়ে গেছে, ফিরে এসো ভাই, তোমার ছাড়া এই গ্রুপ ভূতের বাড়ি! 👻"
];

const TOKEN = "6628568379%7Cc1e620fa708a1d5696fb991c1bde5662";

let templateCache = null;
let lastLineIndex = -1;
const recentLeaves = new Map();

/* ─────────────────────────────────────────────
   Reaction helper (কখনো error ছুঁড়বে না)
   ───────────────────────────────────────────── */
function react(api, emoji, messageID) {
  return new Promise(resolve => {
    try {
      api.setMessageReaction(emoji, messageID, () => resolve(), true);
    } catch (_) {
      resolve();
    }
  });
}

/* ─────────────────────────────────────────────
   Template loader (একবার নামিয়ে ক্যাশ করে রাখে)
   ───────────────────────────────────────────── */
async function loadTemplate(cacheDir) {
  if (templateCache) return templateCache;

  const file = path.join(cacheDir, "left_template.jpg");
  if (fs.existsSync(file)) {
    try {
      templateCache = await loadImage(file);
      return templateCache;
    } catch (_) {
      try { fs.unlinkSync(file); } catch (_) {}
    }
  }

  const res = await axios.get(TEMPLATE_URL, {
    responseType: "arraybuffer",
    timeout: 20000
  });
  fs.writeFileSync(file, Buffer.from(res.data));
  templateCache = await loadImage(file);
  return templateCache;
}

/* ─────────────────────────────────────────────
   Avatar loader (একাধিক URL, একটা কাজ করলেই হবে)
   ───────────────────────────────────────────── */
async function loadAvatar(uid) {
  const urls = [
    `https://graph.facebook.com/${uid}/picture?width=512&height=512&access_token=${TOKEN}`,
    `https://graph.facebook.com/${uid}/picture?type=large&access_token=${TOKEN}`,
    `https://graph.facebook.com/${uid}/picture?width=512&height=512`,
    `https://graph.facebook.com/${uid}/picture?type=large`
  ];
  for (const url of urls) {
    try {
      const img = await loadImage(url);
      if (img && img.width >= 80) return img;
    } catch (_) {}
  }
  return null;
}

/* ─────────────────────────────────────────────
   ছবি বানানো (ফেল করলে error ছুঁড়ে)
   ───────────────────────────────────────────── */
async function makeImage(targetID) {
  const cacheDir = path.join(__dirname, "cache");
  fs.ensureDirSync(cacheDir);
  const outPath = path.join(cacheDir, `left_${targetID}_${Date.now()}.png`);

  const [base, avatar] = await Promise.all([
    loadTemplate(cacheDir),
    loadAvatar(targetID)
  ]);
  if (!avatar) throw new Error("avatar");

  const W = base.width;
  const H = base.height;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(base, 0, 0, W, H);

  const size = Math.floor(W * POS.size);
  const cx = Math.floor(W * POS.x);
  const cy = Math.floor(H * POS.y);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(avatar, cx - size / 2, cy - size / 2, size, size);
  ctx.restore();

  fs.writeFileSync(outPath, canvas.toBuffer("image/png"));
  return outPath;
}

/* পরপর একই লাইন যেন না আসে */
function pickLine() {
  let i;
  do {
    i = Math.floor(Math.random() * FUNNY_LINES.length);
  } while (FUNNY_LINES.length > 1 && i === lastLineIndex);
  lastLineIndex = i;
  return FUNNY_LINES[i];
}

/* ══════════════════════════════════════════════════════════════
   🚀 COMMAND
   ══════════════════════════════════════════════════════════════ */
module.exports = {
  config: {
    name: "left",
    version: "1.1.0",
    author: "JABED VAO",
    countDown: 5,
    role: 0,
    shortDescription: { en: "RIP tombstone: a member has left gc" },
    longDescription: { en: "Puts the replied or tagged person's profile picture on the RIP tombstone. Also runs automatically when someone leaves the group." },
    category: "fun",
    guide: { en: "{pn} (reply to someone | @mention)" }
  },

  /* ─── ম্যানুয়াল: রিপ্লাই বা ট্যাগ দিয়ে ─── */
  onStart: async function ({ api, event, message }) {
    const { messageID, mentions, messageReply } = event;

    let targetID = null;
    if (messageReply && messageReply.senderID) {
      targetID = messageReply.senderID;
    } else if (mentions && Object.keys(mentions).length > 0) {
      targetID = Object.keys(mentions)[0];
    }

    if (!targetID) {
      await react(api, "❌", messageID);
      return;
    }

    react(api, "⏳", messageID);

    let outPath = null;
    try {
      outPath = await makeImage(targetID);
      await message.reply(
        { attachment: fs.createReadStream(outPath) },
        () => { try { fs.unlinkSync(outPath); } catch (_) {} }
      );
      await react(api, "✅", messageID);
    } catch (e) {
      try { if (outPath && fs.existsSync(outPath)) fs.unlinkSync(outPath); } catch (_) {}
      await react(api, "❌", messageID);
    }
  },

  /* ─── অটো: কেউ গ্রুপ ছাড়লে সাথে সাথে ─── */
  onEvent: async function ({ api, event, message, usersData }) {
    if (event.logMessageType !== "log:unsubscribe") return;

    const leftID = String(event.logMessageData?.leftParticipantFbId || "");
    if (!leftID) return;

    /* বট নিজে বের হলে বা বটকে বের করলে কিছু করবে না */
    let botID = "";
    try { botID = String(api.getCurrentUserID()); } catch (_) {}
    if (leftID === botID) return;

    /* কিক খেলে চালাবে কিনা */
    const kicked = String(event.author) !== leftID;
    if (kicked && !INCLUDE_KICKED) return;

    /* একই ঘটনায় দুইবার না চলার জন্য */
    const key = `${event.threadID}_${leftID}`;
    const now = Date.now();
    if (recentLeaves.has(key) && now - recentLeaves.get(key) < 15000) return;
    recentLeaves.set(key, now);
    for (const [k, t] of recentLeaves) {
      if (now - t > 60000) recentLeaves.delete(k);
    }

    let outPath = null;
    try {
      let name = leftID;
      try { name = (await usersData.getName(leftID)) || leftID; } catch (_) {}
      const tag = `@${name}`;
      const body = pickLine().replace(/\{name\}/g, tag);

      outPath = await makeImage(leftID);
      await message.send(
        {
          body,
          mentions: [{ id: leftID, tag }],
          attachment: fs.createReadStream(outPath)
        },
        () => { try { fs.unlinkSync(outPath); } catch (_) {} }
      );
    } catch (e) {
      /* ফেল হলে চুপ থাকবে */
      try { if (outPath && fs.existsSync(outPath)) fs.unlinkSync(outPath); } catch (_) {}
    }
  }
};
                            
