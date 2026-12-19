const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { URL } = require("url");

function normalizeUrl(rawInput) {
  if (!rawInput || typeof rawInput !== "string") return null;
  let candidate = rawInput.trim();
  if (!candidate) return null;

  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch (_) {
    return null;
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    return null;
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    !hostname ||
    !hostname.includes(".") ||
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "0.0.0.0" ||
    hostname.startsWith("192.168.") ||
    hostname.startsWith("10.") ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname)
  ) {
    return null;
  }

  return parsed.toString();
}

function parseScreenshotArgs(args) {
  const presets = {
    desktop: { width: 1366, height: 768, fullPage: false, label: "Desktop (1366x768)" },
    mobile: { width: 390, height: 844, fullPage: false, label: "Mobile (390x844)" },
    tablet: { width: 768, height: 1024, fullPage: false, label: "Tablet (768x1024)" },
    full: { width: 1366, height: 768, fullPage: true, label: "Full Page (1366px)" }
  };

  let mode = "desktop";
  let targetUrl = null;

  for (const token of args) {
    const clean = token.trim();
    const lower = clean.toLowerCase();

    if (presets[lower]) {
      mode = lower;
      continue;
    }

    const modeMatch = lower.match(/^(?:--mode|--view|mode|view)=(desktop|mobile|tablet|full)$/);
    if (modeMatch) {
      mode = modeMatch[1];
      continue;
    }

    if (!targetUrl) {
      const normalized = normalizeUrl(clean);
      if (normalized) {
        targetUrl = normalized;
      }
    }
  }

  return {
    url: targetUrl,
    mode,
    preset: presets[mode]
  };
}

async function fetchScreenshotBuffer(targetUrl, preset) {
  const encodedUrl = encodeURIComponent(targetUrl);

  try {
    const microlinkApi = `https://api.microlink.io/?url=${encodedUrl}&screenshot=true&meta=false&viewport.width=${preset.width}&viewport.height=${preset.height}&fullPage=${preset.fullPage}`;
    const metaRes = await axios.get(microlinkApi, {
      timeout: 18000,
      headers: { "User-Agent": "Mozilla/5.0 GoatBot-Screenshot/2.1" }
    });

    const shotUrl = metaRes?.data?.data?.screenshot?.url;
    if (shotUrl) {
      const imgRes = await axios.get(shotUrl, {
        responseType: "arraybuffer",
        timeout: 18000,
        headers: { "User-Agent": "Mozilla/5.0 GoatBot-Screenshot/2.1" }
      });
      if (imgRes.data && Buffer.byteLength(imgRes.data) > 500) {
        return Buffer.from(imgRes.data);
      }
    }
  } catch (_) {
    // Fallback to secondary free public screenshot provider
  }

  const widthParam = preset.fullPage ? `${preset.width}/fullpage` : `${preset.width}`;
  const thumUrl = `https://image.thum.io/get/width/${widthParam}/crop/${preset.height}/${encodeURI(targetUrl)}`;
  const thumRes = await axios.get(thumUrl, {
    responseType: "arraybuffer",
    timeout: 20000,
    headers: { "User-Agent": "Mozilla/5.0 GoatBot-Screenshot/2.1" }
  });

  if (!thumRes.data || Buffer.byteLength(thumRes.data) < 500) {
    throw new Error("Empty screenshot response");
  }

  return Buffer.from(thumRes.data);
}

module.exports = {
  config: {
    name: "screenshot",
    aliases: ["ss", "webshot", "snap"],
    version: "2.1",
    author: "Jabed",
    countDown: 8,
    role: 0,
    description: {
      en: "Capture a clean website screenshot in desktop, mobile, tablet, or full-page mode.",
      bn: "ডেস্কটপ, মোবাইল, ট্যাবলেট বা ফুল-পেজ মোডে যেকোনো ওয়েবসাইটের স্ক্রিনশট নিন।"
    },
    category: "tools",
    guide: {
      en: "{pn} <url> [desktop|mobile|tablet|full]\n   Example: {pn} https://example.com\n   Example: {pn} wikipedia.org mobile\n   Example: {pn} https://github.com full",
      bn: "{pn} <url> [desktop|mobile|tablet|full]\n   উদাহরণ: {pn} https://example.com\n   উদাহরণ: {pn} wikipedia.org mobile\n   উদাহরণ: {pn} https://github.com full"
    }
  },

  langs: {
    en: {
      missingUrl: "Please provide a valid website URL or link.\nUsage: %1",
      invalidUrl: "Invalid URL: \"%1\". Please enter a valid http/https website link.",
      capturing: "Capturing %1 screenshot of:\n%2",
      resultCaption: "Screenshot Captured\n• URL: %1\n• View: %2\n• Time: %3",
      error: "Failed to capture screenshot for that link. The site may block bots or take too long to load."
    },
    bn: {
      missingUrl: "অনুগ্রহ করে একটি সঠিক ওয়েবসাইটের লিংক দিন।\nব্যবহার: %1",
      invalidUrl: "ভুল লিংক: \"%1\"। অনুগ্রহ করে একটি সঠিক http/https ওয়েবসাইট লিংক দিন।",
      capturing: "%1 স্ক্রিনশট নেওয়া হচ্ছে:\n%2",
      resultCaption: "স্ক্রিনশট সম্পন্ন\n• লিংক: %1\n• ভিউ: %2\n• সময়: %3",
      error: "এই লিংকটির স্ক্রিনশট নেওয়া যায়নি। সাইটটি বট ব্লক করতে পারে অথবা লোড হতে বেশি সময় নিচ্ছে।"
    }
  },

  onStart: async function ({ event, message, args, getLang, commandName }) {
    const prefix = global.utils?.getPrefix ? global.utils.getPrefix(event?.threadID) : "/";
    const guideText = getLang("missingUrl", `${prefix}${commandName} <url> [desktop|mobile|tablet|full]`);

    if (!args || args.length === 0) {
      return message.reply(guideText);
    }

    const parsed = parseScreenshotArgs(args);
    if (!parsed.url) {
      return message.reply(getLang("invalidUrl", args.join(" ")));
    }

    const cacheDir = path.join(__dirname, "cache");
    const uniqueId = global.utils?.randomString
      ? global.utils.randomString(6)
      : Math.random().toString(36).slice(2, 8);
    const filePath = path.join(cacheDir, `ss_${Date.now()}_${uniqueId}.png`);

    let statusMsg = null;
    try {
      statusMsg = await message.reply(getLang("capturing", parsed.preset.label, parsed.url));
      await fs.ensureDir(cacheDir);
      const buffer = await fetchScreenshotBuffer(parsed.url, parsed.preset);
      await fs.writeFile(filePath, buffer);

      const startTime = statusMsg?.timestamp || Date.now();
      const timeTaken = `${Math.max(0.4, (Date.now() - startTime) / 1000).toFixed(1)}s`;

      await message.reply({
        body: getLang("resultCaption", parsed.url, parsed.preset.label, timeTaken),
        attachment: fs.createReadStream(filePath)
      });

      if (statusMsg?.messageID) {
        message.unsend(statusMsg.messageID).catch(() => {});
      }
    } catch (_) {
      if (statusMsg?.messageID) {
        message.unsend(statusMsg.messageID).catch(() => {});
      }
      return message.reply(getLang("error"));
    } finally {
      await fs.remove(filePath).catch(() => {});
    }
  }
};