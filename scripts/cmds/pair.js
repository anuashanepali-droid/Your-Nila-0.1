const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

let createCanvas, loadImage;
try {
  const canvas = require("canvas");
  createCanvas = canvas.createCanvas;
  loadImage = canvas.loadImage;
} catch (e) {
  console.warn("[pair] 'canvas' module not available, image mode disabled:", e.message);
}

const CACHE_DIR = path.join(__dirname, "cache");
const BEST_FILE = path.join(CACHE_DIR, "best_match.json");

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

const TEMPLATES = [
  { url: "https://files.catbox.moe/xmsmrt.jpeg", maleSide: "left",  left: { x: 0.22, y: 0.48, size: 0.26 }, right: { x: 0.72, y: 0.48, size: 0.26 } },
  { url: "https://files.catbox.moe/dkbxze.jpeg", maleSide: "left",  left: { x: 0.28, y: 0.28, size: 0.24 }, right: { x: 0.68, y: 0.30, size: 0.24 } },
  { url: "https://files.catbox.moe/c5syq8.jpeg", maleSide: "right", left: { x: 0.25, y: 0.18, size: 0.22 }, right: { x: 0.68, y: 0.16, size: 0.22 } },
  { url: "https://files.catbox.moe/awasn6.jpeg", maleSide: "right", left: { x: 0.28, y: 0.35, size: 0.24 }, right: { x: 0.65, y: 0.38, size: 0.24 } },
  { url: "https://files.catbox.moe/voo30r.jpeg", maleSide: "right", left: { x: 0.22, y: 0.32, size: 0.22 }, right: { x: 0.68, y: 0.30, size: 0.22 } }
];

const RANDOM_GIFS = [
  "https://files.catbox.moe/i9yxez.gif",
  "https://files.catbox.moe/a3r48n.gif",
  "https://files.catbox.moe/6lnz86.gif",
  "https://files.catbox.moe/u3ip3u.gif",
  "https://files.catbox.moe/ydl2aq.gif",
  "https://files.catbox.moe/gp5ulj.gif"
];

const TITLES = [
  "💘 Perfect Match",
  "💞 Soulmates",
  "✨ Destiny Pair",
  "🌌 Cosmic Love",
  "💓 Heart Sync",
  "👑 Ultimate Couple",
  "🔒 Love Locked",
  "🌹 Made For Each Other"
];

const FALLBACK_TEXT = {
  waiting: "💘 Finding your perfect match...",
  noMembers: "❌ | No suitable match found in this group!",
  selfPair: "❌ | You cannot pair with yourself!",
  botPair: "❌ | I can't be paired 😅 Tag a real member!",
  noBest: "❌ | No best match recorded today yet.",
  bestTitle: "🏆 Today's Best Match",
  error: "❌ | Something went wrong. Try again."
};

function T(getLang, key) {
  try {
    const t = getLang(key);
    if (typeof t === "string" && t && !t.startsWith("Can't find text")) return t;
  } catch (e) {}
  return FALLBACK_TEXT[key] || key;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const todayDhaka = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });

function getBadge(p) {
  if (p >= 95) return "🏆 LEGENDARY";
  if (p >= 88) return "💯 PERFECT";
  if (p >= 78) return "🔥 GREAT";
  if (p >= 68) return "😊 GOOD";
  return "🙂 NICE";
}

function makeCaption(percent, title) {
  return pick([
    `${title}\n\n💓 দুজনের মিল: ${percent}%`,
    `${title}\n\n💘 Love Score: ${percent}%`,
    `${title}\n\n✨ Compatibility: ${percent}%`
  ]);
}

function normGender(g) {
  if (g === undefined || g === null) return null;
  if (g === 1 || g === "1") return "FEMALE";
  if (g === 2 || g === "2") return "MALE";
  const s = String(g).trim().toUpperCase();
  if (s === "FEMALE" || s === "F" || s === "GIRL") return "FEMALE";
  if (s === "MALE" || s === "M" || s === "BOY") return "MALE";
  return null;
}

function sendAsync(api, form, threadID, replyTo) {
  return new Promise((resolve, reject) => {
    let done = false;
    const finish = (err, info) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      err ? reject(err) : resolve(info);
    };
    const timer = setTimeout(() => finish(new Error("sendMessage timeout")), 90000);
    try {
      const ret = api.sendMessage(form, threadID, (err, info) => finish(err, info), replyTo);
      if (ret && typeof ret.then === "function") {
        ret.then(info => finish(null, info), err => finish(err));
      }
    } catch (e) {
      finish(e);
    }
  });
}

async function fetchBuffer(url, timeout = 12000) {
  try {
    const res = await axios.get(url, {
      responseType: "arraybuffer",
      timeout,
      maxRedirects: 5,
      headers: { "User-Agent": UA, Accept: "image/*,*/*;q=0.8" },
      validateStatus: s => s >= 200 && s < 300
    });
    const buf = Buffer.from(res.data);
    return buf.length > 300 ? buf : null;
  } catch (e) {
    return null;
  }
}

async function bufferToImage(buf) {
  if (!buf || !loadImage) return null;
  try {
    return await loadImage(buf);
  } catch (e) {
    return null;
  }
}

const templateCache = new Map();
async function getTemplateImage(tpl) {
  if (templateCache.has(tpl.url)) return templateCache.get(tpl.url);
  const img = await bufferToImage(await fetchBuffer(tpl.url, 15000));
  if (img) templateCache.set(tpl.url, img);
  return img;
}

const avatarCache = new Map();
const AVATAR_TTL = 10 * 60 * 1000;

async function getAvatarImage(api, usersData, uid, thumb) {
  const cached = avatarCache.get(String(uid));
  if (cached && Date.now() - cached.at < AVATAR_TTL) return cached.img;

  const sources = [
    async () => (usersData && usersData.getAvatarUrl ? await usersData.getAvatarUrl(uid) : null),
    async () => {
      const d = usersData && usersData.get ? await usersData.get(uid) : null;
      return d ? d.avatarUrl || d.avatar || null : null;
    },
    async () => `https://graph.facebook.com/${uid}/picture?width=512&height=512`,
    async () => thumb || null,
    async () => {
      const info = await api.getUserInfo(uid);
      return info && info[uid] ? info[uid].thumbSrc || null : null;
    }
  ];

  for (const getUrl of sources) {
    try {
      const url = await getUrl();
      if (!url || typeof url !== "string" || !/^https?:\/\//i.test(url)) continue;
      const img = await bufferToImage(await fetchBuffer(url, 10000));
      if (img && img.width >= 50) {
        avatarCache.set(String(uid), { img, at: Date.now() });
        return img;
      }
    } catch (e) {}
  }
  return null;
}

function heartPath(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, -0.3);
  ctx.bezierCurveTo(0, -0.9, -1, -0.9, -1, -0.3);
  ctx.bezierCurveTo(-1, 0.2, -0.4, 0.5, 0, 0.9);
  ctx.bezierCurveTo(0.4, 0.5, 1, 0.2, 1, -0.3);
  ctx.bezierCurveTo(1, -0.9, 0, -0.9, 0, -0.3);
  ctx.closePath();
  ctx.restore();
}

function drawAvatar(ctx, img, cx, cy, size) {
  const r = size / 2;

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = size * 0.06;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  if (img) {
    const side = Math.min(img.width, img.height);
    const sx = (img.width - side) / 2;
    const sy = (img.height - side) / 2;
    ctx.drawImage(img, sx, sy, side, side, cx - r, cy - r, size, size);
  } else {
    const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    g.addColorStop(0, "#c9a0dc");
    g.addColorStop(1, "#ff8fb1");
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, size, size);
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.18, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.78, r * 0.62, r * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(4, size * 0.04);
  ctx.stroke();
}

function drawFallbackScene(ctx, W, H, leftImg, rightImg, percent) {
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#ff758c");
  bg.addColorStop(0.5, "#c471ed");
  bg.addColorStop(1, "#6a82fb");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 26; i++) {
    const x = ((i * 137) % 100) / 100 * W;
    const y = ((i * 71 + 13) % 100) / 100 * H;
    const s = 10 + ((i * 29) % 26);
    ctx.fillStyle = `rgba(255,255,255,${0.08 + ((i * 7) % 12) / 100})`;
    heartPath(ctx, x, y, s);
    ctx.fill();
  }

  const size = H * 0.46;
  drawAvatar(ctx, leftImg, W * 0.24, H * 0.46, size);
  drawAvatar(ctx, rightImg, W * 0.76, H * 0.46, size);

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.3)";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "#ff3b6b";
  heartPath(ctx, W * 0.5, H * 0.44, H * 0.2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `bold ${Math.round(H * 0.1)}px sans-serif`;
  ctx.fillText(`${percent}%`, W * 0.5, H * 0.43);
}

const BACKGROUNDS = [
  "https://i.imgur.com/0aEluTM.jpeg",
  "https://i.imgur.com/0geTIBC.jpeg",
  "https://i.imgur.com/3Y3C1Yr.jpeg",
  "https://i.imgur.com/2zz53lV.jpeg",
  "https://i.imgur.com/S1hIuc7.jpeg",
  "https://i.imgur.com/2lDJNM3.jpeg",
  "https://i.imgur.com/2PrkMNy.jpeg",
  "https://i.imgur.com/TF9diX2.jpeg",
  "https://i.imgur.com/fK7OtYq.jpeg",
  "https://i.imgur.com/5OO802y.jpeg"
];

function truncateName(ctx, name, maxWidth) {
  let text = String(name || "User");
  if (ctx.measureText(text).width <= maxWidth) return text;
  while (text.length > 1 && ctx.measureText(text + "…").width > maxWidth) text = text.slice(0, -1);
  return text + "…";
}

function drawCircleProfile(ctx, img, cx, cy, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  if (img) {
    const side = Math.min(img.width, img.height);
    ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, cx - r, cy - r, r * 2, r * 2);
  } else {
    const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    g.addColorStop(0, "#c9a0dc");
    g.addColorStop(1, "#ff8fb1");
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = "#d4af37";
  ctx.lineWidth = 4;
  ctx.stroke();
}

async function drawBackgroundScene(ctx, W, H, maleImg, femaleImg, maleName, femaleName) {
  const urls = BACKGROUNDS.slice().sort(() => Math.random() - 0.5).slice(0, 3);
  let bg = null;
  for (const url of urls) {
    bg = await bufferToImage(await fetchBuffer(url, 15000));
    if (bg) break;
  }
  if (!bg) return false;
  ctx.drawImage(bg, 0, 0, W, H);
  const radius = W * 0.14;
  const cy = H * 0.55;
  drawCircleProfile(ctx, maleImg, W * 0.2, cy, radius);
  drawCircleProfile(ctx, femaleImg, W * 0.8, cy, radius);
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.font = `bold ${Math.round(W * 0.035)}px 'Segoe UI', 'Arial'`;
  ctx.fillStyle = "#ffffff";
  ctx.shadowBlur = 15;
  ctx.shadowColor = "rgba(0,0,0,0.8)";
  ctx.fillText(truncateName(ctx, maleName, W * 0.2), W * 0.2, cy + radius + 16);
  ctx.fillText(truncateName(ctx, femaleName, W * 0.2), W * 0.8, cy + radius + 16);
  ctx.shadowBlur = 0;
  return true;
}

function drawCuteFrame(ctx, img, x, y) {
  const size = 260;
  ctx.shadowColor = "#ff69b4";
  ctx.shadowBlur = 30;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x - 14, y - 14, size + 28, size + 28);
  ctx.strokeStyle = "#ff8dc7";
  ctx.lineWidth = 10;
  ctx.strokeRect(x - 6, y - 6, size + 12, size + 12);
  if (img) {
    const side = Math.min(img.width, img.height);
    ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, x, y, size, size);
  } else {
    const g = ctx.createLinearGradient(x, y, x + size, y + size);
    g.addColorStop(0, "#ffb6d9");
    g.addColorStop(1, "#ff8fb1");
    ctx.fillStyle = g;
    ctx.fillRect(x, y, size, size);
  }
  ctx.shadowBlur = 0;
  ctx.font = "35px sans-serif";
  ctx.fillText("🎀", x - 18, y - 18);
  ctx.fillText("🎀", x + size - 5, y - 18);
  ctx.fillText("💖", x - 10, y + size + 28);
  ctx.fillText("💖", x + size - 5, y + size + 28);
}

function drawCuteScene(ctx, maleImg, femaleImg, maleName, femaleName, percent) {
  const gradient = ctx.createLinearGradient(0, 0, 1200, 700);
  gradient.addColorStop(0, "#ffe6f2");
  gradient.addColorStop(1, "#fff0f7");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1200, 700);
  for (let i = 0; i < 50; i++) {
    ctx.font = `${20 + Math.random() * 35}px sans-serif`;
    ctx.fillStyle = "rgba(255,105,180,0.15)";
    ctx.fillText("💖", Math.random() * 1200, Math.random() * 700);
  }
  ctx.strokeStyle = "#ffb6d9";
  ctx.lineWidth = 16;
  ctx.strokeRect(12, 12, 1176, 676);
  ctx.font = "55px sans-serif";
  for (let i = 0; i < 6; i++) ctx.fillText("🎀", 80 + i * 190, 65);
  drawCuteFrame(ctx, maleImg, 120, 200);
  drawCuteFrame(ctx, femaleImg, 820, 200);
  ctx.font = "130px sans-serif";
  ctx.fillText("💗", 515, 355);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ff1493";
  ctx.font = "bold 48px Sans";
  ctx.fillText(`${percent}% MATCH`, 600, 520);
  ctx.fillStyle = "#d63384";
  ctx.font = "bold 32px Sans";
  ctx.fillText(truncateName(ctx, maleName, 300), 250, 585);
  ctx.fillText(truncateName(ctx, femaleName, 300), 950, 585);
  ctx.font = "28px Sans";
  ctx.fillStyle = "#ff69b4";
  ctx.fillText("Made with Love 💕", 600, 650);
}

async function createPairImage(api, usersData, male, female, percent, maleName, femaleName) {
  if (!createCanvas || !loadImage) return null;
  try {
    const design = pick(["template", "background", "cute"]);
    const tplOrder = TEMPLATES.slice().sort(() => Math.random() - 0.5).slice(0, 2);
    const [maleImg, femaleImg, ...tplImgs] = await Promise.all([
      getAvatarImage(api, usersData, male.id, male.thumb),
      getAvatarImage(api, usersData, female.id, female.thumb),
      ...(design === "template" ? tplOrder.map(t => getTemplateImage(t)) : [])
    ]);

    let tpl = null, bg = null;
    for (let i = 0; i < tplOrder.length; i++) {
      if (tplImgs[i]) { tpl = tplOrder[i]; bg = tplImgs[i]; break; }
    }

    let canvas, ctx;
    if (design === "cute") {
      canvas = createCanvas(1200, 700);
      ctx = canvas.getContext("2d");
      drawCuteScene(ctx, maleImg, femaleImg, maleName, femaleName, percent);
    } else if (design === "background") {
      canvas = createCanvas(1200, 800);
      ctx = canvas.getContext("2d");
      const done = await drawBackgroundScene(ctx, 1200, 800, maleImg, femaleImg, maleName, femaleName);
      if (!done) drawFallbackScene(ctx, 1200, 800, maleImg, femaleImg, percent);
    } else if (tpl && bg) {
      const scale = Math.min(1, 1280 / Math.max(bg.width, bg.height));
      const W = Math.round(bg.width * scale);
      const H = Math.round(bg.height * scale);
      canvas = createCanvas(W, H);
      ctx = canvas.getContext("2d");
      ctx.drawImage(bg, 0, 0, W, H);

      const leftImg = tpl.maleSide === "left" ? maleImg : femaleImg;
      const rightImg = tpl.maleSide === "left" ? femaleImg : maleImg;

      const m = Math.min(W, H);
      drawAvatar(ctx, leftImg, tpl.left.x * W, tpl.left.y * H, tpl.left.size * m);
      drawAvatar(ctx, rightImg, tpl.right.x * W, tpl.right.y * H, tpl.right.size * m);
    } else {
      const W = 1000, H = 560;
      canvas = createCanvas(W, H);
      ctx = canvas.getContext("2d");
      drawFallbackScene(ctx, W, H, maleImg, femaleImg, percent);
    }

    try {
      return { buffer: canvas.toBuffer("image/jpeg", { quality: 0.92 }), ext: "jpg" };
    } catch (e) {
      return { buffer: canvas.toBuffer("image/png"), ext: "png" };
    }
  } catch (e) {
    console.error("[pair] createPairImage:", e.message);
    return null;
  }
}

async function downloadRandomGif() {
  const urls = RANDOM_GIFS.slice().sort(() => Math.random() - 0.5).slice(0, 3);
  for (const url of urls) {
    const buf = await fetchBuffer(url, 15000);
    if (buf) return { buffer: buf, ext: "gif" };
  }
  return null;
}

function dbUser(uid) {
  try {
    const list = global.db && global.db.allUserData;
    return Array.isArray(list) ? list.find(u => String(u.userID) === String(uid)) : null;
  } catch (e) {
    return null;
  }
}

async function collectMembers(api, threadID) {
  const members = new Map();

  let thread = {};
  try {
    thread = (await api.getThreadInfo(threadID)) || {};
  } catch (e) {
    console.error("[pair] getThreadInfo failed:", e.message || e);
  }

  const userInfo = Array.isArray(thread.userInfo) ? thread.userInfo : [];
  for (const u of userInfo) {
    if (!u || !u.id) continue;
    members.set(String(u.id), {
      id: String(u.id),
      name: u.name || "",
      gender: normGender(u.gender),
      thumb: u.thumbSrc || null
    });
  }
  for (const id of thread.participantIDs || []) {
    if (!members.has(String(id))) {
      members.set(String(id), { id: String(id), name: "", gender: null, thumb: null });
    }
  }

  for (const m of members.values()) {
    if (m.gender && m.name) continue;
    const d = dbUser(m.id);
    if (d) {
      if (!m.gender) m.gender = normGender(d.gender);
      if (!m.name && d.name) m.name = d.name;
    }
  }

  const missing = [...members.values()].filter(m => !m.gender || !m.name).map(m => m.id);
  for (let i = 0; i < missing.length; i += 40) {
    const chunk = missing.slice(i, i + 40);
    try {
      const info = await api.getUserInfo(chunk);
      for (const id of chunk) {
        const d = info && info[id];
        if (!d) continue;
        const m = members.get(id);
        if (!m.gender) m.gender = normGender(d.gender);
        if (!m.name && d.name) m.name = d.name;
        if (!m.thumb && d.thumbSrc) m.thumb = d.thumbSrc;
      }
    } catch (e) {}
  }

  return members;
}

async function getSingleUser(api, uid) {
  try {
    const info = await api.getUserInfo(uid);
    const d = info && info[uid];
    if (d) {
      return { id: String(uid), name: d.name || "", gender: normGender(d.gender), thumb: d.thumbSrc || null };
    }
  } catch (e) {}
  return { id: String(uid), name: "", gender: null, thumb: null };
}

async function finalName(usersData, member) {
  if (member.name) return member.name;
  try {
    const n = await usersData.getName(member.id);
    if (n) return n;
  } catch (e) {}
  return "Facebook User";
}

async function readBest() {
  try {
    return await fs.readJson(BEST_FILE);
  } catch (e) {
    return null;
  }
}

async function saveBestIfHigher(data) {
  try {
    const prev = await readBest();
    if (!prev || prev.date !== data.date || data.percent > prev.percent) {
      await fs.ensureDir(CACHE_DIR);
      await fs.writeJson(BEST_FILE, data);
    }
  } catch (e) {
    console.error("[pair] save best failed:", e.message);
  }
}

module.exports = {
  config: {
    name: "pair",
    version: "3.2.0",
    author: "JABED",
    countDown: 5,
    role: 0,
    description: {
      en: "Find random couple with opposite gender (boy↔girl)",
      bn: "ছেলে-মেয়ে মিলিয়ে random জুটি খোঁজো"
    },
    category: "fun",
    guide: {
      en: "{pn}\n{pn} @tag\n{pn} (reply)\n{pn} best\n{pn} gif",
      bn: "{pn}\n{pn} @ট্যাগ\n{pn} (রিপ্লাই)\n{pn} best\n{pn} gif"
    }
  },

  langs: {
    en: {
      waiting: "💘 Finding your perfect match...",
      noMembers: "❌ | No suitable match found in this group!",
      selfPair: "❌ | You cannot pair with yourself!",
      botPair: "❌ | I can't be paired 😅 Tag a real member!",
      noBest: "❌ | No best match recorded today yet.",
      bestTitle: "🏆 Today's Best Match",
      error: "❌ | Something went wrong. Try again."
    },
    bn: {
      waiting: "💘 তোমার পারফেক্ট ম্যাচ খোঁজা হচ্ছে...",
      noMembers: "❌ | গ্রুপে উপযুক্ত ম্যাচ পাওয়া যায়নি!",
      selfPair: "❌ | নিজের সাথে পেয়ার করা যাবে না!",
      botPair: "❌ | আমাকে পেয়ার করা যাবে না 😅 অন্য কাউকে ট্যাগ করো!",
      noBest: "❌ | আজকের বেস্ট ম্যাচ এখনো হয়নি।",
      bestTitle: "🏆 আজকের বেস্ট ম্যাচ",
      error: "❌ | কিছু সমস্যা হয়েছে। আবার চেষ্টা করো।"
    }
  },

  onStart: async function ({ api, event, args, message, usersData, getLang }) {
    const { threadID, messageID, messageReply, mentions } = event;
    const senderID = String(event.senderID);
    const botID = String(api.getCurrentUserID());
    const firstArg = (args[0] || "").toLowerCase();
    const wantGif = args.some(a => String(a).toLowerCase() === "gif");

    let waiting = null;
    let tmpFile = null;
    const streams = [];
    const openStream = () => {
      const st = fs.createReadStream(tmpFile);
      st.on("error", () => {});
      streams.push(st);
      return st;
    };

    try {
      try { await api.setMessageReaction("😍", messageID, () => {}, true); } catch (e) {}

      if (firstArg === "best") {
        const best = await readBest();
        if (!best || best.date !== todayDhaka()) {
          return message.reply(T(getLang, "noBest"));
        }
        return message.reply(
          T(getLang, "bestTitle") +
          "\n\n💞 " + best.senderName + " + " + best.targetName +
          "\n⭐ Score: " + best.percent + "%\n" + best.badge
        );
      }

      let targetID = null;
      if (messageReply && messageReply.senderID) {
        targetID = String(messageReply.senderID);
      } else if (mentions && Object.keys(mentions).length) {
        targetID = String(Object.keys(mentions)[0]);
      }

      if (targetID === senderID) return message.reply(T(getLang, "selfPair"));
      if (targetID === botID) return message.reply(T(getLang, "botPair"));

      try { waiting = await message.reply(T(getLang, "waiting")); } catch (e) {}

      const members = await collectMembers(api, threadID);

      let me = members.get(senderID) || (await getSingleUser(api, senderID));
      let partner = null;

      if (targetID) {
        partner = members.get(targetID) || (await getSingleUser(api, targetID));
      } else {
        const myGender = me.gender;
        const others = [...members.values()].filter(m => m.id !== senderID && m.id !== botID);

        let candidates = [];
        if (myGender) {
          const want = myGender === "MALE" ? "FEMALE" : "MALE";
          candidates = others.filter(m => m.gender === want);
        }
        if (!candidates.length) candidates = others;

        if (!candidates.length) {
          if (waiting) try { await api.unsendMessage(waiting.messageID); } catch (e) {}
          waiting = null;
          return message.reply(T(getLang, "noMembers"));
        }
        partner = pick(candidates);
      }

      const senderName = await finalName(usersData, me);
      const targetName = await finalName(usersData, partner);
      let sg = me.gender;
      if (!sg && partner.gender) sg = partner.gender === "MALE" ? "FEMALE" : "MALE";
      const senderGender = sg === "FEMALE" ? "female" : "male";

      const percent = Math.floor(Math.random() * 36) + 65;
      const badge = getBadge(percent);
      const title = pick(TITLES);
      const caption = makeCaption(percent, title);

      let body = caption + "\n\n👤 ";
      const senderIdx = body.length;
      body += senderName;
      body += "\n💑 ";
      const targetIdx = body.length;
      body += targetName;
      body += "\n" + badge;

      const msgMentions = [
        { tag: senderName, id: senderID, fromIndex: senderIdx },
        { tag: targetName, id: partner.id, fromIndex: targetIdx }
      ];

      await saveBestIfHigher({
        date: todayDhaka(),
        senderName,
        targetName,
        senderID,
        targetID: partner.id,
        percent,
        badge
      });

      let media = null;
      if (wantGif) {
        media = await downloadRandomGif();
      } else {
        const senderIsMale = senderGender === "male";
        const maleObj = senderIsMale ? me : partner;
        const femaleObj = senderIsMale ? partner : me;
        media = await createPairImage(api, usersData, maleObj, femaleObj, percent, senderIsMale ? senderName : targetName, senderIsMale ? targetName : senderName);
        if (!media) media = await downloadRandomGif();
      }

      if (waiting) {
        try { await api.unsendMessage(waiting.messageID); } catch (e) {}
        waiting = null;
      }

      if (media && media.buffer) {
        await fs.ensureDir(CACHE_DIR);
        tmpFile = path.join(CACHE_DIR, `pair_${Date.now()}_${Math.floor(Math.random() * 1e6)}.${media.ext}`);
        await fs.writeFile(tmpFile, media.buffer);
      }

      const attempts = [];
      if (tmpFile) {
        attempts.push(() => ({ body, mentions: msgMentions, attachment: openStream() }));
        attempts.push(() => ({ body, attachment: openStream() }));
      }
      attempts.push(() => ({ body, mentions: msgMentions }));

      for (const make of attempts) {
        try {
          await sendAsync(api, make(), threadID, messageID);
          return;
        } catch (e) {
          console.error("[pair] send attempt failed:", (e && (e.message || e.error)) || e);
          await sleep(500);
        }
      }

      return message.reply(body);

    } catch (err) {
      console.error("[pair] Error:", err);
      if (waiting) try { await api.unsendMessage(waiting.messageID); } catch (e) {}
      return message.reply(T(getLang, "error"));
    } finally {
      for (const st of streams) { try { st.destroy(); } catch (e) {} }
      if (tmpFile) fs.remove(tmpFile).catch(() => {});
    }
  }
};
