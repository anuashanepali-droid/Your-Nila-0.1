"use strict";
/**
 * Gstudio.js — control Goat Studio from your GoatBot V2 chat, through its API.
 * Put this file in  scripts/cmds/  and restart the bot.
 *
 * What it does (bot admin / developer only):
 *   1. {pn} <what the command should do>   → the AI writes a GoatBot V2 command
 *   2. …and saves it to the Store (Draft)
 *   3. Same name + same author already in the Store → only the version goes up (1.0 → 1.1 → 1.2)
 *   4. Send  raw   → raw link (+ ready "cmd install" line)
 *   5. Send  file  → the .js file itself
 *   6. Nobody except the bot's admin / developer can use it
 * Extras: improve · tested · list · status
 *
 * SET UP (once):  Goat Studio → Admin → API keys → create a key with  generate + read + write
 * then paste it into API_KEY below (or into configCommands.json → envCommands.gstudio.apiKey).
 */
const axios = require("axios");
const fs = require("fs");
const path = require("path");

/* ============================== SETTINGS ============================== */
const BASE_URL = "https://jabed-all-server-production.up.railway.app/apps/aura";   // your Goat Studio address (no trailing slash)
const API_KEY = "";                                    // gcs_…  (needs generate + read + write)
const AUTHOR = "Jabed";                                // every command made here gets this author
/* ====================================================================== */

const RECENT_MS = 60 * 60 * 1000;                      // "raw" / "file" without a name work for 1 hour
const SUBS = ["help", "list", "raw", "file", "improve", "tested", "status"];

const results = new Map();        // bot messageID -> { id, name }
const lastByThread = new Map();   // threadID      -> { id, name, at }

/* ------------------------------ helpers ------------------------------ */

function cfg() {
  const env = (global.GoatBot && global.GoatBot.configCommands && global.GoatBot.configCommands.envCommands && global.GoatBot.configCommands.envCommands.gstudio) || {};
  return {
    base: String(env.baseUrl || BASE_URL).replace(/\/+$/, ""),
    key: String(env.apiKey || API_KEY || "").trim(),
    author: String(env.author || AUTHOR || "Gstudio").replace(/[^\w .\-]/g, "").trim() || "Gstudio"
  };
}

function isOwner(uid) {
  const c = (global.GoatBot && global.GoatBot.config) || {};
  const all = [].concat(c.adminBot || [], c.devUsers || [], c.developer || [], c.developers || []).map(String);
  return all.includes(String(uid));
}

function prefixOf(event, prefix) {
  if (typeof prefix === "string" && prefix) return prefix;
  try { if (global.utils && typeof global.utils.getPrefix === "function") return global.utils.getPrefix(event.threadID); } catch (_) {}
  return (global.GoatBot && global.GoatBot.config && global.GoatBot.config.prefix) || "/";
}

/** One call to Goat Studio. Throws Error with .status and a readable message. */
async function api(method, url, { body, timeout = 30000, text = false } = {}) {
  const c = cfg();
  const headers = {};
  if (c.key) headers["x-api-key"] = c.key;
  let res;
  try {
    res = await axios({ method, url: c.base + url, data: body, headers, timeout, validateStatus: () => true, responseType: text ? "text" : "json", transformResponse: text ? [d => d] : undefined });
  } catch (e) {
    const err = new Error(`Cannot reach Goat Studio (${e.code || e.message}). If it is on Render Free it may be waking up — try again in a minute.`);
    err.network = true;
    throw err;
  }
  if (res.status >= 400) {
    const msg = (res.data && typeof res.data === "object" && res.data.error) || `Server answered ${res.status}`;
    const err = new Error(msg); err.status = res.status; err.data = res.data;
    throw err;
  }
  if (!text && (res.data === null || typeof res.data !== "object")) {
    const err = new Error("Goat Studio did not answer with JSON (is BASE_URL right? or the server is still waking up)."); err.network = true;
    throw err;
  }
  return res.data;
}

/** Render Free sleeps when idle: ping first so the long AI request does not hit a cold server. */
async function wake() {
  for (let i = 0; i < 2; i++) { try { return await api("GET", "/api/health", { timeout: 70000 }); } catch (e) { if (e.status) return null; } }
  return null;
}

/* versions: "1.0" → "1.1" → "1.2" … ("1.9" → "1.10") */
const parseVer = v => String(v || "0").split(".").map(n => parseInt(n, 10) || 0);
function cmpVer(a, b) {
  const x = parseVer(a), y = parseVer(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0 ? 1 : -1; }
  return 0;
}
function bumpVer(v) { const p = parseVer(v); if (p.length < 2) p.push(0); p[p.length - 1]++; return p.join("."); }

/** Replace the first `field: "value"` (the one in config) in the code. */
function setField(code, field, value) {
  const re = new RegExp("(\\b" + field + "\\s*:\\s*)([\"'`])[^\"'`\\n]*\\2");
  return re.test(code) ? code.replace(re, (m, a, q) => a + q + value + q) : code;
}

function extractFlags(text) {
  const options = {};
  const clean = text.replace(/--(name|category|cat|role|lang)\s+(\S+)/gi, (m, k, v) => {
    k = k.toLowerCase(); if (k === "cat") k = "category";
    options[k] = k === "name" ? v.toLowerCase().replace(/[^\w.\-]/g, "").slice(0, 40) : v;
    return "";
  }).replace(/\s+/g, " ").trim();
  return { text: clean, options };
}

async function findExact(name) {
  const r = await api("GET", "/api/store?limit=50&q=" + encodeURIComponent(name));
  return (r.items || []).find(i => String(i.name).toLowerCase() === String(name).toLowerCase()) || null;
}

async function resolve(name, event) {
  if (!name) {
    const last = lastByThread.get(event.threadID);
    return last && Date.now() - last.at < RECENT_MS ? last : null;
  }
  const exact = await findExact(name);
  if (exact) return exact;
  const r = await api("GET", "/api/store?limit=5&q=" + encodeURIComponent(name));
  return r.items && r.items.length === 1 ? r.items[0] : null;
}

async function rawUrl(id) {
  const c = cfg();
  let url = `${c.base}/api/store/${id}/raw`;
  try { const info = await api("GET", "/api/info"); if (info.publicStore === false && c.key) url += "?key=" + encodeURIComponent(c.key); } catch (_) {}
  return url;
}

function remember(event, sent, rec) {
  const v = { id: rec.id, name: rec.name, version: rec.version, at: Date.now() };
  lastByThread.set(event.threadID, v);
  if (sent && sent.messageID) results.set(String(sent.messageID), v);
  if (results.size > 200) for (const k of [...results.keys()].slice(0, 100)) results.delete(k);
  return v;
}

/* --------------------------- the main flow --------------------------- */

/**
 * generate → check → save.
 * New name → create. Same name + same author → same command, version +1. Same name, other author → stop.
 */
async function generateAndSave({ prompt, options, baseCode }) {
  const c = cfg();
  await wake();
  const gen = await api("POST", "/api/generate", { body: { prompt, options: { ...options, author: c.author }, baseCode }, timeout: 290000 });
  if (!gen.code) throw Object.assign(new Error("The AI did not return a command. Try again, or describe it differently."), { soft: true });
  if (gen.blocked) throw new Error("The generated code was blocked as dangerous. Rephrase the request.");
  const a = gen.analysis;
  if (!a || !a.ok) throw new Error("The generated code has problems: " + ((a && a.errors) || []).slice(0, 3).map(e => (e.line ? `line ${e.line}: ` : "") + e.message).join(" | "));

  let code = setField(gen.code, "author", c.author);              // same author every time → versions can chain
  const meta = a.meta || {};
  const name = String(meta.name || "").toLowerCase();
  if (!name) throw new Error("The command has no config.name.");

  const existing = await findExact(name);
  const tags = meta.category ? [String(meta.category)] : undefined;

  if (!existing) {
    const r = await api("POST", "/api/store", { body: { code, prompt, tags, status: "draft" } });
    return { mode: "created", rec: r.command, ai: gen.providerName || gen.model };
  }
  if (String(existing.author).trim().toLowerCase() !== c.author.toLowerCase())
    throw Object.assign(new Error("name-taken"), { taken: { name, author: existing.author } });

  const next = bumpVer(cmpVer(existing.version, meta.version) >= 0 ? existing.version : meta.version);
  code = setField(code, "version", next);
  let r;
  try { r = await api("PUT", "/api/store/" + existing.id, { body: { code, tags, status: "draft", note: `Gstudio: v${existing.version} → v${next}` } }); }
  catch (e) { if (e.status === 401 || e.status === 403) e.needWrite = true; throw e; }
  return { mode: "updated", rec: r.command, from: existing.version, ai: gen.providerName || gen.model };
}

/* ------------------------------- actions ------------------------------ */

async function sendRaw(message, rec, event, prefix, getLang) {
  const url = await rawUrl(rec.id);
  return message.reply(getLang("rawMsg", rec.name, url, prefixOf(event, prefix), rec.name));
}

async function sendFile(message, rec, getLang, event, prefix) {
  const code = await api("GET", `/api/store/${rec.id}/raw`, { text: true });
  const dir = path.join(__dirname, "cache");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${String(rec.name).replace(/[^\w.\-]/g, "_")}.js`);
  fs.writeFileSync(file, code);
  try { await message.reply({ body: getLang("fileMsg", rec.name, rec.version), attachment: fs.createReadStream(file) }); }
  catch (e) { await sendRaw(message, rec, event, prefix, getLang); await message.reply(getLang("fileFail")); }
  finally { setTimeout(() => fs.unlink(file, () => {}), 60000); }
}

async function markTested(message, rec, getLang) {
  try { await api("PUT", "/api/store/" + rec.id, { body: { status: "tested" } }); }
  catch (e) { if (e.status === 401 || e.status === 403) throw Object.assign(e, { needWrite: true }); throw e; }
  return message.reply(getLang("testedOk", rec.name));
}

function failText(e, getLang, prefix) {
  if (e.taken) return getLang("nameTaken", e.taken.name, e.taken.author, prefix, e.taken.name);
  if (e.needWrite) return getLang("needWrite");
  return getLang("fail", e.message || String(e));
}

async function created(message, event, r, getLang) {
  const rec = r.rec;
  const lines = r.mode === "created"
    ? getLang("created", rec.name, rec.version, rec.author, rec.category, rec.id, rec.status, r.ai || "AI")
    : getLang("updated", rec.name, r.from, rec.version, rec.author, rec.id, r.ai || "AI");
  const warn = rec.source === "community" ? "\n\n" + getLang("noWrite") : "";
  const sent = await message.reply(lines + warn);
  remember(event, sent, rec);
}

/* ---------------------------- the command ---------------------------- */

module.exports = {
  config: {
    name: "gstudio",
    aliases: ["gs", "studio"],
    version: "1.0",
    author: "Jabed",
    countDown: 5,
    role: 2,                       // bot admin only (checked again inside)
    description: {
      en: "Write, save, update and fetch GoatBot commands with Goat Studio AI — from chat",
      bn: "Goat Studio AI দিয়ে চ্যাট থেকেই কমান্ড বানান, সেভ করুন, আপডেট করুন ও ফাইল নিন"
    },
    category: "owner",
    guide: {
      en: "{pn} <what the command should do>\n{pn} improve <name> <change>\n{pn} raw [name] · {pn} file [name] · {pn} tested [name]\n{pn} list [search] · {pn} status · {pn} help",
      bn: "{pn} <কমান্ড কী করবে>\n{pn} improve <নাম> <কী বদলাবে>\n{pn} raw [নাম] · {pn} file [নাম] · {pn} tested [নাম]\n{pn} list [খোঁজ] · {pn} status · {pn} help"
    },
    envConfig: { baseUrl: BASE_URL, apiKey: API_KEY, author: AUTHOR }
  },

  langs: {
    en: {
      notOwner: "⛔ Only the bot's main admin / developer can use Gstudio.",
      help: "🐐 Gstudio — Goat Studio from chat\n\n• %1 <what the command should do>\n   AI writes a GoatBot V2 command and saves it to the Store.\n   Options: --name x  --category tools  --role 0  --lang bn\n• %1 improve <name> <what to change>\n• %1 raw [name]  → raw link\n• %1 file [name] → the .js file\n• %1 tested [name] → mark as Tested\n• %1 list [search] → latest commands\n• %1 status → check connection & key\n\nAfter a command is made, just send:  raw  /  file  /  tested\nSame name + same author = the version goes up (1.0 → 1.1 → 1.2).",
      working: "⏳ Writing your command with AI… this can take a minute.",
      created: "✅ New command created and saved\n\n📛 Name: %1\n🔖 Version: %2\n👤 Author: %3\n📂 Category: %4\n🆔 Store ID: %5\n📌 Status: %6\n🤖 AI: %7\n\n💬 Now send:\n• raw  → raw link\n• file → the .js file\n• tested → mark as Tested",
      updated: "🔄 Same name & same author → version updated\n\n📛 Name: %1\n🔖 Version: %2 → %3\n👤 Author: %4\n🆔 Store ID: %5\n📌 Status: draft (new version not tested yet)\n🤖 AI: %6\n\n💬 Now send: raw / file / tested",
      noWrite: "⚠️ Your API key has no write permission, so this was saved as a community Draft. Create a key with generate + read + write for full control.",
      needWrite: "🔑 Updating needs an API key with the write permission. In Goat Studio → Admin → API keys create one (generate + read + write) and put it in Gstudio.js (API_KEY).",
      nameTaken: "⚠️ A command named “%1” already exists by another author (%2). Pick another name, for example:\n%3gstudio <request> --name %4_2",
      needReq: "Tell me what the command should do. Example:\n%1gstudio a weather command that shows temperature for a city",
      needName: "Which command? Use:  %1 <name>  (or create one first, then just send raw / file).",
      notFound: "❌ No command named “%1” in the Store.",
      noRecent: "❌ No recent command here. Say a name: %1 <name>",
      rawMsg: "🔗 Raw link for “%1”:\n%2\n\n📥 Install in a bot:\n%3cmd install %2 %4.js",
      fileMsg: "📄 %1.js  (v%2)",
      fileFail: "⚠️ Could not attach the file here, so the raw link was sent instead.",
      testedOk: "✅ “%1” is now marked as Tested.",
      listHead: "📚 Latest commands (%1)\n",
      listEmpty: "The Store has no commands yet.",
      statusMsg: "🐐 Goat Studio is online\n🌐 %1\n🔑 Key: %2\n🤖 AI providers ready: %3\n📦 Storage: %4",
      keyRole: "%1 (can: %2)",
      noKey: "none (guest) — set API_KEY in Gstudio.js",
      fail: "❌ %1"
    },
    bn: {
      notOwner: "⛔ শুধু বটের মেইন অ্যাডমিন / ডেভেলপার Gstudio ব্যবহার করতে পারবেন।",
      help: "🐐 Gstudio — চ্যাট থেকেই Goat Studio\n\n• %1 <কমান্ড কী করবে>\n   AI একটা GoatBot V2 কমান্ড লিখে Store-এ সেভ করবে।\n   অপশন: --name x  --category tools  --role 0  --lang bn\n• %1 improve <নাম> <কী বদলাতে হবে>\n• %1 raw [নাম]  → raw লিংক\n• %1 file [নাম] → .js ফাইল\n• %1 tested [নাম] → Tested চিহ্ন দিন\n• %1 list [খোঁজ] → সাম্প্রতিক কমান্ড\n• %1 status → সংযোগ ও key দেখুন\n\nকমান্ড বানানোর পর শুধু লিখুন:  raw  /  file  /  tested\nএকই নাম + একই অথর হলে শুধু ভার্সন বাড়বে (1.0 → 1.1 → 1.2)।",
      working: "⏳ AI দিয়ে আপনার কমান্ড লেখা হচ্ছে… এক মিনিট মতো লাগতে পারে।",
      created: "✅ নতুন কমান্ড তৈরি ও সেভ হয়েছে\n\n📛 নাম: %1\n🔖 ভার্সন: %2\n👤 অথর: %3\n📂 ক্যাটাগরি: %4\n🆔 Store ID: %5\n📌 স্ট্যাটাস: %6\n🤖 AI: %7\n\n💬 এখন লিখুন:\n• raw  → raw লিংক\n• file → .js ফাইল\n• tested → Tested চিহ্ন",
      updated: "🔄 একই নাম ও একই অথর → ভার্সন আপডেট হয়েছে\n\n📛 নাম: %1\n🔖 ভার্সন: %2 → %3\n👤 অথর: %4\n🆔 Store ID: %5\n📌 স্ট্যাটাস: draft (নতুন ভার্সন এখনো টেস্ট হয়নি)\n🤖 AI: %6\n\n💬 এখন লিখুন: raw / file / tested",
      noWrite: "⚠️ আপনার API key-তে write অনুমতি নেই, তাই এটা community Draft হিসেবে সেভ হয়েছে। পূর্ণ নিয়ন্ত্রণের জন্য generate + read + write সহ key বানান।",
      needWrite: "🔑 আপডেট করতে write অনুমতিসহ API key লাগবে। Goat Studio → Admin → API keys এ (generate + read + write) একটা key বানিয়ে Gstudio.js এর API_KEY তে বসান।",
      nameTaken: "⚠️ “%1” নামে অন্য অথরের (%2) একটা কমান্ড আগে থেকেই আছে। অন্য নাম দিন, যেমন:\n%3gstudio <অনুরোধ> --name %4_2",
      needReq: "কমান্ডটা কী করবে লিখুন। যেমন:\n%1gstudio শহরের নাম দিলে আবহাওয়া দেখাবে এমন কমান্ড",
      needName: "কোন কমান্ড? লিখুন:  %1 <নাম>  (অথবা আগে একটা বানান, তারপর শুধু raw / file লিখুন)।",
      notFound: "❌ Store-এ “%1” নামে কোনো কমান্ড নেই।",
      noRecent: "❌ এখানে সাম্প্রতিক কোনো কমান্ড নেই। নাম দিন: %1 <নাম>",
      rawMsg: "🔗 “%1” এর raw লিংক:\n%2\n\n📥 বটে ইন্সটল করতে:\n%3cmd install %2 %4.js",
      fileMsg: "📄 %1.js  (v%2)",
      fileFail: "⚠️ এখানে ফাইল সংযুক্ত করা যায়নি, তাই raw লিংক পাঠানো হয়েছে।",
      testedOk: "✅ “%1” এখন Tested চিহ্নিত।",
      listHead: "📚 সাম্প্রতিক কমান্ড (%1টি)\n",
      listEmpty: "Store-এ এখনো কোনো কমান্ড নেই।",
      statusMsg: "🐐 Goat Studio অনলাইন আছে\n🌐 %1\n🔑 Key: %2\n🤖 চালু AI provider: %3টি\n📦 স্টোরেজ: %4",
      keyRole: "%1 (পারে: %2)",
      noKey: "নেই (গেস্ট) — Gstudio.js এ API_KEY বসান",
      fail: "❌ %1"
    }
  },

  /* ------------------------------ onStart ------------------------------ */
  onStart: async function ({ message, event, args, getLang, prefix }) {
    if (!isOwner(event.senderID)) return message.reply(getLang("notOwner"));
    const pf = prefixOf(event, prefix);
    const sub = String(args[0] || "").toLowerCase();

    try {
      if (!args.length || sub === "help") return message.reply(getLang("help", pf + "gstudio"));

      if (sub === "status") {
        await wake();
        const info = await api("GET", "/api/info");
        const s = info.session || {};
        const key = s.type === "key" || s.type === "admin" ? getLang("keyRole", s.type, (s.scopes || []).join("+")) : getLang("noKey");
        return message.reply(getLang("statusMsg", cfg().base, key, info.ai && info.ai.configured ? "✔" : "0 (add one in Admin → AI providers)", info.storage));
      }

      if (sub === "list") {
        const q = args.slice(1).join(" ");
        const r = await api("GET", "/api/store?limit=15&sort=updated" + (q ? "&q=" + encodeURIComponent(q) : ""));
        if (!r.items.length) return message.reply(getLang("listEmpty"));
        return message.reply(getLang("listHead", r.total) + r.items.map((i, n) => `${n + 1}. ${i.name}  v${i.version} · ${i.author} · ${i.status}`).join("\n"));
      }

      if (["raw", "file", "tested"].includes(sub)) {
        const rec = await resolve(args.slice(1).join(" ").trim().toLowerCase(), event);
        if (!rec) return message.reply(args[1] ? getLang("notFound", args.slice(1).join(" ")) : getLang("noRecent", `${pf}gstudio ${sub}`));
        if (sub === "raw") return await sendRaw(message, rec, event, prefix, getLang);
        if (sub === "file") return await sendFile(message, rec, getLang, event, prefix);
        return await markTested(message, rec, getLang);
      }

      if (sub === "improve") {
        const { text, options } = extractFlags(args.slice(1).join(" "));
        const name = (text.split(" ")[0] || "").toLowerCase();
        const change = text.split(" ").slice(1).join(" ").trim();
        if (!name || change.length < 5) return message.reply(getLang("needReq", pf));
        const rec = await findExact(name);
        if (!rec) return message.reply(getLang("notFound", name));
        const wait = await message.reply(getLang("working"));
        try {
          const full = await api("GET", "/api/store/" + rec.id);
          const out = await generateAndSave({ prompt: change, options: { name: options.name || rec.name, category: options.category, role: options.role, lang: options.lang }, baseCode: full.code });
          await created(message, event, out, getLang);
        } finally { if (wait && wait.messageID) message.unsend(wait.messageID); }
        return;
      }

      /* default: everything else is the request */
      const { text, options } = extractFlags(args.join(" "));
      if (text.length < 5) return message.reply(getLang("needReq", pf));
      const wait = await message.reply(getLang("working"));
      try {
        const out = await generateAndSave({ prompt: text, options });
        await created(message, event, out, getLang);
      } finally { if (wait && wait.messageID) message.unsend(wait.messageID); }
    } catch (e) {
      return message.reply(failText(e, getLang, pf));
    }
  },

  /* ------------- onChat: "raw" / "file" / "tested" as plain words ------------- */
  onChat: async function ({ message, event, getLang, prefix }) {
    const word = String(event.body || "").trim().toLowerCase();
    const act = { raw: "raw", "রাও": "raw", file: "file", "ফাইল": "file", tested: "tested" }[word];
    if (!act) return;
    if (!isOwner(event.senderID)) return;                    // everyone else: no reaction at all
    const reply = event.messageReply && results.get(String(event.messageReply.messageID));
    const last = lastByThread.get(event.threadID);
    const rec = reply || (last && Date.now() - last.at < RECENT_MS ? last : null);
    if (!rec) return;
    try {
      if (act === "raw") return await sendRaw(message, rec, event, prefix, getLang);
      if (act === "file") return await sendFile(message, rec, getLang, event, prefix);
      return await markTested(message, rec, getLang);
    } catch (e) { return message.reply(failText(e, getLang, prefixOf(event, prefix))); }
  }
};
