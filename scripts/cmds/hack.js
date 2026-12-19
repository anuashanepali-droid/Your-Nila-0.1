const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");

function wrapText(ctx, text, maxWidth) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  if (!words.length) return [""];
  const lines = [];
  let currentLine = words[0];

  for (let i = 1; i < words.length; i++) {
    const word = words[i];
    const testLine = `${currentLine} ${word}`;
    if (ctx.measureText(testLine).width <= maxWidth) {
      currentLine = testLine;
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  }
  lines.push(currentLine);
  return lines;
}

function drawRoundedRect(ctx, x, y, width, height, radius) {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawFacebookLogo(ctx, cx, cy, size) {
  ctx.save();

  const radius = size / 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#1877F2";
  ctx.fill();

  // Crisp Facebook 'f' letterform built cleanly with bezier and rectangular paths
  ctx.fillStyle = "#FFFFFF";
  const fLeft = cx - size * 0.04;
  const fTop = cy - size * 0.27;
  const fWidth = size * 0.17;
  const fBottom = cy + radius;

  // Vertical stem
  ctx.beginPath();
  ctx.moveTo(fLeft, fTop + size * 0.13);
  ctx.quadraticCurveTo(fLeft, fTop, fLeft + size * 0.14, fTop);
  ctx.lineTo(fLeft + size * 0.28, fTop);
  ctx.lineTo(fLeft + size * 0.28, fTop + size * 0.125);
  ctx.lineTo(fLeft + size * 0.185, fTop + size * 0.125);
  ctx.quadraticCurveTo(fLeft + fWidth, fTop + size * 0.125, fLeft + fWidth, fTop + size * 0.22);
  ctx.lineTo(fLeft + fWidth, fBottom);
  ctx.lineTo(fLeft, fBottom);
  ctx.closePath();
  ctx.fill();

  // Horizontal crossbar
  ctx.fillRect(cx - size * 0.17, cy - size * 0.03, size * 0.37, size * 0.125);

  ctx.restore();
}

function drawDesktopAppIcons(ctx, width) {
  const apps = [
    {
      label: "Termux",
      bg: "#090D16",
      accent: "#22C55E",
      drawGlyph: (c, x, y, s) => {
        c.strokeStyle = "#22C55E";
        c.lineWidth = Math.max(2, s * 0.075);
        c.lineCap = "round";
        c.lineJoin = "round";
        c.beginPath();
        c.moveTo(x + s * 0.24, y + s * 0.3);
        c.lineTo(x + s * 0.45, y + s * 0.5);
        c.lineTo(x + s * 0.24, y + s * 0.7);
        c.moveTo(x + s * 0.52, y + s * 0.7);
        c.lineTo(x + s * 0.76, y + s * 0.7);
        c.stroke();
      }
    },
    {
      label: "SSH",
      bg: "#0B1324",
      accent: "#38BDF8",
      drawGlyph: (c, x, y, s) => {
        c.strokeStyle = "#38BDF8";
        c.lineWidth = Math.max(2, s * 0.07);
        c.strokeRect(x + s * 0.22, y + s * 0.26, s * 0.56, s * 0.48);
        c.fillStyle = "#38BDF8";
        c.beginPath();
        c.arc(x + s * 0.35, y + s * 0.5, s * 0.055, 0, Math.PI * 2);
        c.arc(x + s * 0.5, y + s * 0.5, s * 0.055, 0, Math.PI * 2);
        c.arc(x + s * 0.65, y + s * 0.5, s * 0.055, 0, Math.PI * 2);
        c.fill();
      }
    },
    {
      label: "NetScan",
      bg: "#09181A",
      accent: "#2DD4BF",
      drawGlyph: (c, x, y, s) => {
        c.strokeStyle = "#2DD4BF";
        c.lineWidth = Math.max(2, s * 0.065);
        c.beginPath();
        c.arc(x + s * 0.5, y + s * 0.5, s * 0.26, 0, Math.PI * 2);
        c.stroke();
        c.beginPath();
        c.moveTo(x + s * 0.5, y + s * 0.5);
        c.lineTo(x + s * 0.69, y + s * 0.31);
        c.stroke();
      }
    },
    {
      label: "Token",
      bg: "#171126",
      accent: "#A855F7",
      drawGlyph: (c, x, y, s) => {
        c.strokeStyle = "#C084FC";
        c.lineWidth = Math.max(2, s * 0.07);
        c.beginPath();
        c.arc(x + s * 0.4, y + s * 0.5, s * 0.16, 0, Math.PI * 2);
        c.moveTo(x + s * 0.56, y + s * 0.5);
        c.lineTo(x + s * 0.78, y + s * 0.5);
        c.lineTo(x + s * 0.78, y + s * 0.64);
        c.moveTo(x + s * 0.68, y + s * 0.5);
        c.lineTo(x + s * 0.68, y + s * 0.62);
        c.stroke();
      }
    },
    {
      label: "Proxy",
      bg: "#1A120B",
      accent: "#F59E0B",
      drawGlyph: (c, x, y, s) => {
        c.strokeStyle = "#FBBF24";
        c.lineWidth = Math.max(2, s * 0.07);
        c.beginPath();
        c.moveTo(x + s * 0.25, y + s * 0.38);
        c.lineTo(x + s * 0.75, y + s * 0.38);
        c.lineTo(x + s * 0.62, y + s * 0.26);
        c.moveTo(x + s * 0.75, y + s * 0.62);
        c.lineTo(x + s * 0.25, y + s * 0.62);
        c.lineTo(x + s * 0.38, y + s * 0.74);
        c.stroke();
      }
    },
    {
      label: "Logs",
      bg: "#0F172A",
      accent: "#60A5FA",
      drawGlyph: (c, x, y, s) => {
        c.strokeStyle = "#60A5FA";
        c.lineWidth = Math.max(2, s * 0.065);
        c.strokeRect(x + s * 0.26, y + s * 0.22, s * 0.48, s * 0.56);
        c.beginPath();
        c.moveTo(x + s * 0.35, y + s * 0.38);
        c.lineTo(x + s * 0.65, y + s * 0.38);
        c.moveTo(x + s * 0.35, y + s * 0.52);
        c.lineTo(x + s * 0.65, y + s * 0.52);
        c.moveTo(x + s * 0.35, y + s * 0.66);
        c.lineTo(x + s * 0.55, y + s * 0.66);
        c.stroke();
      }
    }
  ];

  const iconSize = 42;
  const gap = 22;
  const totalWidth = apps.length * iconSize + (apps.length - 1) * gap;
  let startX = Math.floor((width - totalWidth) / 2);
  const topY = 18;

  for (const app of apps) {
    ctx.save();
    drawRoundedRect(ctx, startX, topY, iconSize, iconSize, 10);
    ctx.fillStyle = app.bg;
    ctx.fill();
    ctx.strokeStyle = app.accent;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    app.drawGlyph(ctx, startX, topY, iconSize);

    ctx.fillStyle = "#94A3B8";
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(app.label, startX + iconSize / 2, topY + iconSize + 4);
    ctx.restore();

    startX += iconSize + gap;
  }
}

function drawTerminalFeed(ctx, x, y, w, h, targetUid, sessionHex) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = "#04090F";
  ctx.fill();
  ctx.strokeStyle = "#16302B";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Top bar inside terminal pane
  ctx.fillStyle = "#0B1622";
  ctx.fillRect(x + 1, y + 1, w - 2, 22);
  const dots = ["#EF4444", "#F59E0B", "#22C55E"];
  dots.forEach((color, idx) => {
    ctx.beginPath();
    ctx.arc(x + 13 + idx * 13, y + 12, 3.8, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  });

  ctx.fillStyle = "#64748B";
  ctx.font = "bold 10px monospace";
  ctx.textAlign = "right";
  ctx.fillText("root@kali-sec:~", x + w - 10, y + 9);
  ctx.textAlign = "left";

  const lines = [
    { text: `$ auth-watch --uid ${targetUid} --proto tls1.3`, color: "#4ADE80" },
    { text: "[+] Handshake verified on edge relay 10.24.0.19", color: "#94A3B8" },
    { text: `[+] Session cookie captured: ${sessionHex}`, color: "#38BDF8" },
    { text: "[!] Token refresh accepted by auth gateway", color: "#FBBF24" },
    { text: "[OK] Active console stream bound to target", color: "#22C55E" }
  ];

  let lineY = y + 32;
  ctx.font = "11px monospace";
  for (const item of lines) {
    const wrapped = wrapText(ctx, item.text, w - 20).slice(0, 2);
    for (const part of wrapped) {
      if (lineY + 14 > y + h - 8) break;
      ctx.fillStyle = item.color;
      ctx.fillText(part, x + 10, lineY);
      lineY += 15;
    }
  }

  ctx.restore();
}

async function resolveTargetUid(event, args, usersData) {
  if (event.messageReply && event.messageReply.senderID) {
    return String(event.messageReply.senderID);
  }

  if (event.mentions && Object.keys(event.mentions).length > 0) {
    return String(Object.keys(event.mentions)[0]);
  }

  const candidate = (args[0] || "").trim();
  if (/^\d{5,25}$/.test(candidate)) {
    return candidate;
  }

  if (candidate.startsWith("@") && event.mentions) {
    const cleanName = candidate.slice(1).toLowerCase();
    for (const [uid, name] of Object.entries(event.mentions)) {
      if (String(name).replace(/^@/, "").toLowerCase() === cleanName) {
        return String(uid);
      }
    }
  }

  if (event.senderID) {
    return String(event.senderID);
  }

  const allUsers = await usersData.getAll();
  return Array.isArray(allUsers) && allUsers[0] ? String(allUsers[0].userID) : null;
}

async function fetchAvatarBuffer(uid, usersData) {
  try {
    const avatarUrl = await usersData.getAvatarUrl(uid);
    if (avatarUrl) {
      const response = await axios.get(avatarUrl, {
        responseType: "arraybuffer",
        timeout: 15000
      });
      if (response && response.data) {
        return Buffer.from(response.data);
      }
    }
  } catch (_) {
    // Fallback canvas avatar will be drawn below
  }
  return null;
}

module.exports = {
  config: {
    name: "hack",
    aliases: ["fbhack", "loginhack"],
    version: "1.1",
    author: "Goat Studio",
    countDown: 5,
    role: 0,
    description: {
      en: "Generate a realistic Facebook breach and login console card with desktop app icons",
      bn: "ডেস্কটপ অ্যাপ আইকনসহ আরও রিয়েলিস্টিক ফেসবুক লগইন ও হ্যাক কনসোল কার্ড তৈরি করে"
    },
    category: "fun",
    guide: {
      en: "{pn} @mention / reply / uid\n   Example: {pn} @User",
      bn: "{pn} @মেনশন / রিপ্লাই / ইউআইডি\n   উদাহরণ: {pn} @User"
    }
  },

  langs: {
    en: {
      missingTarget: "Please reply to a message, mention someone, or provide a user ID.\nUsage: %1",
      alertBody: "Facebook Access Alert\nTarget: %1 (UID: %2)\nSession: Active",
      error: "Could not generate the hack console card right now. Please try again later."
    },
    bn: {
      missingTarget: "দয়া করে কারো মেসেজে রিপ্লাই দিন, মেনশন করুন অথবা ইউআইডি দিন।\nব্যবহার: %1",
      alertBody: "Facebook Access Alert\nটার্গেট: %1 (UID: %2)\nসেশন: Active",
      error: "এই মুহূর্তে হ্যাক কনসোল কার্ড তৈরি করা যাচ্ছে না। কিছুক্ষণ পর আবার চেষ্টা করুন।"
    }
  },

  onStart: async function ({ api, event, args, message, usersData, getLang }) {
    const prefix = global.GoatBot && global.GoatBot.config ? global.GoatBot.config.prefix || "/" : "/";
    const usageText = `${prefix}${this.config.name} @mention / reply`;

    const targetUid = await resolveTargetUid(event, args, usersData);
    if (!targetUid) {
      return message.reply(getLang("missingTarget", usageText));
    }

    const cacheDir = path.join(__dirname, "cache");
    const filePath = path.join(cacheDir, `fb_hack_${event.senderID}_${Date.now()}.png`);

    try {
      await fs.ensureDir(cacheDir);

      let targetName = "Facebook User";
      try {
        const fetchedName = await usersData.getName(targetUid);
        if (fetchedName && String(fetchedName).trim()) {
          targetName = String(fetchedName).trim();
        }
      } catch (_) {
        try {
          const info = await api.getUserInfo(targetUid);
          if (info && info[targetUid] && info[targetUid].name) {
            targetName = String(info[targetUid].name).trim();
          }
        } catch (__) {
          // Keep default fallback name
        }
      }

      const avatarBuf = await fetchAvatarBuffer(targetUid, usersData);
      const sessionHex = global.utils && global.utils.randomString
        ? global.utils.randomString(12).toUpperCase()
        : `${Date.now().toString(16).toUpperCase().slice(-8)}F9A2`;

      const width = 940;
      const height = 560;
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");

      // Dark desktop background with subtle grid
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, "#050A14");
      bgGrad.addColorStop(0.55, "#091324");
      bgGrad.addColorStop(1, "#040811");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = "rgba(34, 197, 94, 0.05)";
      ctx.lineWidth = 1;
      for (let gx = 0; gx < width; gx += 32) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }
      for (let gy = 0; gy < height; gy += 32) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      // Top desktop app icons strip
      drawDesktopAppIcons(ctx, width);

      // Main dark console card container
      const cardX = 36;
      const cardY = 92;
      const cardW = width - 72;
      const cardH = height - 114;

      ctx.save();
      drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 18);
      ctx.fillStyle = "#0D1522";
      ctx.fill();
      ctx.strokeStyle = "#1E293B";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      // Header bar inside card
      ctx.save();
      drawRoundedRect(ctx, cardX, cardY, cardW, 64, 18);
      ctx.fillStyle = "#111C2E";
      ctx.fill();
      ctx.fillRect(cardX, cardY + 34, cardW, 30);
      ctx.restore();

      drawFacebookLogo(ctx, cardX + 42, cardY + 32, 38);

      ctx.fillStyle = "#F8FAFC";
      ctx.font = "bold 22px Sans";
      ctx.textBaseline = "middle";
      ctx.fillText("facebook", cardX + 72, cardY + 32);

      ctx.fillStyle = "#64748B";
      ctx.font = "bold 12px monospace";
      ctx.fillText("// SECURITY SESSION MONITOR", cardX + 190, cardY + 33);

      // Status badge on top right
      const badgeW = 196;
      const badgeH = 30;
      const badgeX = cardX + cardW - badgeW - 22;
      const badgeY = cardY + 17;
      drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 15);
      ctx.fillStyle = "rgba(239, 68, 68, 0.16)";
      ctx.fill();
      ctx.strokeStyle = "rgba(248, 113, 113, 0.45)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = "#F87171";
      ctx.font = "bold 12px monospace";
      ctx.textAlign = "center";
      ctx.fillText("ACCESS GRANTED • LIVE", badgeX + badgeW / 2, badgeY + badgeH / 2 + 1);
      ctx.textAlign = "left";

      // Divider below header
      ctx.strokeStyle = "#1E293B";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cardX, cardY + 64);
      ctx.lineTo(cardX + cardW, cardY + 64);
      ctx.stroke();

      // Left column: Avatar + status pill
      const avSize = 152;
      const avX = cardX + 28;
      const avY = cardY + 90;

      ctx.save();
      drawRoundedRect(ctx, avX, avY, avSize, avSize, 16);
      ctx.clip();

      if (avatarBuf) {
        const avImg = await loadImage(avatarBuf);
        ctx.drawImage(avImg, avX, avY, avSize, avSize);
      } else {
        ctx.fillStyle = "#1E293B";
        ctx.fillRect(avX, avY, avSize, avSize);
        ctx.fillStyle = "#38BDF8";
        ctx.font = "bold 52px Sans";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(targetName.charAt(0).toUpperCase() || "F", avX + avSize / 2, avY + avSize / 2 + 2);
        ctx.textAlign = "left";
      }
      ctx.restore();

      ctx.strokeStyle = "#22C55E";
      ctx.lineWidth = 2.5;
      drawRoundedRect(ctx, avX, avY, avSize, avSize, 16);
      ctx.stroke();

      const pillX = avX;
      const pillY = avY + avSize + 14;
      const pillW = avSize;
      const pillH = 30;
      drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 15);
      ctx.fillStyle = "rgba(34, 197, 94, 0.14)";
      ctx.fill();
      ctx.strokeStyle = "rgba(74, 222, 128, 0.45)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = "#4ADE80";
      ctx.font = "bold 12px monospace";
      ctx.textAlign = "center";
      ctx.fillText("TARGET LOCKED", pillX + pillW / 2, pillY + pillH / 2 + 1);
      ctx.textAlign = "left";

      // Middle & right area split cleanly into target info + live terminal feed
      const infoX = avX + avSize + 24;
      const termW = 305;
      const termH = 264;
      const termX = cardX + cardW - termW - 24;
      const termY = cardY + 90;
      const infoMaxW = Math.max(180, termX - infoX - 18);

      ctx.fillStyle = "#38BDF8";
      ctx.font = "bold 12px monospace";
      ctx.fillText("TARGET ACCOUNT", infoX, cardY + 104);

      ctx.fillStyle = "#F8FAFC";
      ctx.font = "bold 28px Sans";
      const nameLines = wrapText(ctx, targetName, infoMaxW).slice(0, 2);
      let cursorY = cardY + 136;
      for (const line of nameLines) {
        ctx.fillText(line, infoX, cursorY);
        cursorY += 34;
      }

      ctx.fillStyle = "#94A3B8";
      ctx.font = "15px monospace";
      ctx.fillText(`UID : ${targetUid}`, infoX, cursorY + 8);

      const timeStr = global.utils && global.utils.getTime
        ? global.utils.getTime("DD MMM YYYY, hh:mm A")
        : new Date().toLocaleString("en-US");

      // Session metadata box
      const metaX = infoX;
      const metaY = cursorY + 26;
      const metaW = infoMaxW;
      const metaH = 114;
      drawRoundedRect(ctx, metaX, metaY, metaW, metaH, 12);
      ctx.fillStyle = "#080E1A";
      ctx.fill();
      ctx.strokeStyle = "#1E293B";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = "#E2E8F0";
      ctx.font = "bold 13px monospace";
      ctx.fillText("SESSION TELEMETRY", metaX + 14, metaY + 22);

      ctx.fillStyle = "#94A3B8";
      ctx.font = "12px monospace";
      const timeLines = wrapText(ctx, `TIME : ${timeStr}`, metaW - 28).slice(0, 2);
      let metaCursorY = metaY + 46;
      for (const tLine of timeLines) {
        ctx.fillText(tLine, metaX + 14, metaCursorY);
        metaCursorY += 18;
      }
      ctx.fillText("HOST : WIN64-CHROME", metaX + 14, metaCursorY);
      ctx.fillText("AUTH : OAUTH-200-OK", metaX + 14, metaCursorY + 18);

      // Right terminal pane
      drawTerminalFeed(ctx, termX, termY, termW, termH, targetUid, sessionHex);

      // Bottom status bar inside card (no bottom-corner credit text)
      ctx.strokeStyle = "#1E293B";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cardX + 24, cardY + cardH - 36);
      ctx.lineTo(cardX + cardW - 24, cardY + cardH - 36);
      ctx.stroke();

      ctx.fillStyle = "#64748B";
      ctx.font = "12px monospace";
      ctx.fillText(`SID: ${sessionHex}  •  TLS_AES_256_GCM_SHA384  •  PORT 443`, cardX + 28, cardY + cardH - 18);

      const outBuffer = canvas.toBuffer("image/png");
      await fs.writeFile(filePath, outBuffer);

      await message.reply({
        body: getLang("alertBody", targetName, targetUid),
        attachment: fs.createReadStream(filePath)
      });
    } catch (err) {
      console.error("Error in hack command:", err);
      await message.reply(getLang("error"));
    } finally {
      try {
        await fs.remove(filePath);
      } catch (_) {
        // Ignore cleanup errors
      }
    }
  }
};
