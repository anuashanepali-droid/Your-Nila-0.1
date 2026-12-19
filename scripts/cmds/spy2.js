const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");

module.exports = {
  config: {
    name: "spy2",
    aliases: ["spyv2", "whois2", "stalk2"],
    version: "1.0",
    author: "Jabed",
    countDown: 5,
    role: 0,
    description: {
      en: "Generate an exclusive premium spy dossier card with profile picture, banner, and full user details",
      bn: "প্রোফাইল ছবি, ব্যানার এবং সম্পূর্ণ তথ্যসহ একটি প্রিমিয়াম স্পাই কার্ড তৈরি করুন"
    },
    category: "info",
    guide: {
      en: "{pn} [mention / reply / UID / profile URL / empty for self]\n   Example: {pn} @user\n   Example: {pn} 100000000000001",
      bn: "{pn} [মেনশন / রিপ্লাই / UID / প্রোফাইল লিংক / নিজের জন্য খালি রাখুন]\n   উদাহরণ: {pn} @user"
    }
  },

  langs: {
    en: {
      generating: "🔍 Gathering intelligence & rendering premium dossier...",
      invalidTarget: "⚠️ Could not resolve a valid target user. Mention someone, reply to their message, or provide a valid UID.",
      error: "❌ Failed to generate the spy report. Please try again later.",
      male: "Male",
      female: "Female",
      custom: "Custom / Unknown",
      yes: "Yes",
      no: "No",
      none: "None",
      unknown: "Unknown",
      body: "🕵️‍♂️ 𝗣𝗥𝗘𝗠𝗜𝗨𝗠 𝗦𝗣𝗬 𝗗𝗢𝗦𝗦𝗜𝗘𝗥\n" +
            "━━━━━━━━━━━━━━━━━━━━\n" +
            "👤 𝗡𝗮𝗺𝗲: %1\n" +
            "🆔 𝗨𝗜𝗗: %2\n" +
            "🔗 𝗨𝘀𝗲𝗿𝗻𝗮𝗺𝗲: %3\n" +
            "⚧️ 𝗚𝗲𝗻𝗱𝗲𝗿: %4\n" +
            "🎂 𝗕𝗶𝗿𝘁𝗵𝗱𝗮𝘆: %5\n" +
            "🤝 𝗙𝗿𝗶𝗲𝗻𝗱𝘀 𝘄𝗶𝘁𝗵 𝗕𝗼𝘁: %6\n" +
            "🏷️ 𝗚𝗿𝗼𝘂𝗽 𝗡𝗶𝗰𝗸𝗻𝗮𝗺𝗲: %7\n" +
            "🛡️ 𝗚𝗿𝗼𝘂𝗽 𝗥𝗼𝗹𝗲: %8\n" +
            "💰 𝗕𝗼𝘁 𝗕𝗮𝗹𝗮𝗻𝗰𝗲: $%9\n" +
            "⭐ 𝗕𝗼𝘁 𝗘𝗫𝗣: %10\n" +
            "💬 𝗧𝗼𝘁𝗮𝗹 𝗠𝗲𝘀𝘀𝗮𝗴𝗲𝘀: %11\n" +
            "🌐 𝗣𝗿𝗼𝗳𝗶𝗹𝗲: %12",
      roleAdmin: "Group Admin",
      roleMember: "Member",
      rolePrivate: "Private Chat"
    },
    bn: {
      generating: "🔍 তথ্য সংগ্রহ এবং প্রিমিয়াম ডসিয়ার তৈরি করা হচ্ছে...",
      invalidTarget: "⚠️ সঠিক ব্যবহারকারী খুঁজে পাওয়া যায়নি। কাউকে মেনশন দিন, মেসেজে রিপ্লাই দিন অথবা সঠিক UID দিন।",
      error: "❌ স্পাই রিপোর্ট তৈরি করতে ব্যর্থ হয়েছে। অনুগ্রহ করে পরে আবার চেষ্টা করুন।",
      male: "পুরুষ",
      female: "মহিলা",
      custom: "অজানা / অন্যান্য",
      yes: "হ্যাঁ",
      no: "না",
      none: "নেই",
      unknown: "অজানা",
      body: "🕵️‍♂️ 𝗣𝗥𝗘𝗠𝗜𝗨𝗠 𝗦𝗣𝗬 𝗗𝗢𝗦𝗦𝗜𝗘𝗥\n" +
            "━━━━━━━━━━━━━━━━━━━━\n" +
            "👤 𝗡𝗮𝗺𝗲: %1\n" +
            "🆔 𝗨𝗜𝗗: %2\n" +
            "🔗 𝗨𝘀𝗲𝗿𝗻𝗮𝗺𝗲: %3\n" +
            "⚧️ 𝗚𝗲𝗻𝗱𝗲𝗿: %4\n" +
            "🎂 𝗕𝗶𝗿𝘁𝗵𝗱𝗮𝘆: %5\n" +
            "🤝 𝗙𝗿𝗶𝗲𝗻𝗱𝘀 𝘄𝗶𝘁𝗵 𝗕𝗼𝘁: %6\n" +
            "🏷️ 𝗚𝗿𝗼𝘂𝗽 𝗡𝗶𝗰𝗸𝗻𝗮𝗺𝗲: %7\n" +
            "🛡️ 𝗚𝗿𝗼𝘂𝗽 𝗥𝗼𝗹𝗲: %8\n" +
            "💰 𝗕𝗼𝘁 𝗕𝗮𝗹𝗮𝗻𝗰𝗲: $%9\n" +
            "⭐ 𝗕𝗼𝘁 𝗘𝗫𝗣: %10\n" +
            "💬 𝗧𝗼𝘁𝗮𝗹 𝗠𝗲𝘀𝘀𝗮𝗴𝗲𝘀: %11\n" +
            "🌐 𝗣𝗿𝗼𝗳𝗶𝗹𝗲: %12",
      roleAdmin: "গ্রুপ অ্যাডমিন",
      roleMember: "সদস্য",
      rolePrivate: "প্রাইভেট চ্যাট"
    }
  },

  onStart: async function ({ api, event, args, message, usersData, threadsData, getLang }) {
    const cacheDir = path.join(__dirname, "cache");
    await fs.ensureDir(cacheDir);
    const outPath = path.join(cacheDir, `spy2_${Date.now()}_${global.utils.randomString(6)}.png`);

    try {
      // 1. Resolve target UID from reply, mention, URL, raw UID, or self
      let targetID = event.senderID;
      if (event.messageReply && event.messageReply.senderID) {
        targetID = event.messageReply.senderID;
      } else if (Object.keys(event.mentions || {}).length > 0) {
        targetID = Object.keys(event.mentions)[0];
      } else if (args[0]) {
        const input = args[0].trim();
        if (/^\d{5,25}$/.test(input)) {
          targetID = input;
        } else {
          const idMatch = input.match(/(?:id=|profile\.php\?id=)(\d{5,25})/);
          if (idMatch) {
            targetID = idMatch[1];
          } else if (typeof api.getUID === "function") {
            const resolved = await api.getUID(input).catch(() => null);
            if (resolved) targetID = resolved;
          }
        }
      }

      if (!targetID || !/^\d+$/.test(String(targetID))) {
        return message.reply(getLang("invalidTarget"));
      }

      const waitMsg = await message.reply(getLang("generating"));

      // 2. Gather Facebook user info & bot database stats concurrently
      const [userInfoMap, dbUser, avatarUrl, threadInfo] = await Promise.all([
        api.getUserInfo(targetID).catch(() => ({})),
        usersData.get(targetID).catch(() => ({})),
        usersData.getAvatarUrl(targetID).catch(() => null),
        event.isGroup ? api.getThreadInfo(event.threadID).catch(() => null) : Promise.resolve(null)
      ]);

      const fbInfo = userInfoMap?.[targetID] || {};
      const name = fbInfo.name || dbUser?.name || (await usersData.getName(targetID).catch(() => "Unknown User"));
      const vanity = fbInfo.vanity ? `@${fbInfo.vanity}` : getLang("none");
      const profileUrl = fbInfo.profileUrl || `https://facebook.com/${targetID}`;

      // Normalize gender
      let genderText = getLang("custom");
      const rawGender = String(fbInfo.gender || dbUser?.gender || "").toLowerCase();
      if (rawGender === "2" || rawGender === "male") genderText = getLang("male");
      else if (rawGender === "1" || rawGender === "female") genderText = getLang("female");

      const birthday = fbInfo.isBirthday ? "🎉 Today!" : (fbInfo.birthday || getLang("unknown"));
      const isFriend = fbInfo.isFriend ? getLang("yes") : getLang("no");

      // Group nickname & role
      let nickname = getLang("none");
      let groupRole = getLang("rolePrivate");
      if (event.isGroup && threadInfo) {
        if (threadInfo.nicknames && threadInfo.nicknames[targetID]) {
          nickname = threadInfo.nicknames[targetID];
        }
        const isAdmin = Array.isArray(threadInfo.adminIDs) && threadInfo.adminIDs.some(a => String(a.id || a) === String(targetID));
        groupRole = isAdmin ? getLang("roleAdmin") : getLang("roleMember");
      }

      // Bot economy / activity stats
      const money = Number(dbUser?.money || 0).toLocaleString("en-US");
      const exp = Number(dbUser?.exp || 0).toLocaleString("en-US");
      let msgCount = 0;
      if (event.isGroup && threadInfo && Array.isArray(threadInfo.messageCount)) {
        const found = threadInfo.messageCount.find(m => String(m.id) === String(targetID));
        if (found) msgCount = found.count || 0;
      } else if (Array.isArray(dbUser?.data?.totalMsg)) {
        msgCount = dbUser.data.totalMsg.length;
      }
      const formattedMsgs = Number(msgCount).toLocaleString("en-US");

      // 3. Fetch profile picture buffer safely
      const fallbackAvatar = `https://graph.facebook.com/${targetID}/picture?width=512&height=512&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;
      let avatarImg = null;
      for (const url of [avatarUrl, fallbackAvatar].filter(Boolean)) {
        try {
          const res = await axios.get(url, { responseType: "arraybuffer", timeout: 15000 });
          avatarImg = await loadImage(Buffer.from(res.data));
          break;
        } catch (_) {}
      }

      // 4. Render exclusive dark-gold & cyan cyber-dossier banner + profile card
      const width = 1280;
      const height = 720;
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");

      // Deep luxury obsidian background gradient
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, "#070b14");
      bgGrad.addColorStop(0.5, "#0d1526");
      bgGrad.addColorStop(1, "#060911");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Subtle tactical grid overlay
      ctx.strokeStyle = "rgba(56, 189, 248, 0.05)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y <= height; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Top Executive Banner (height: 210px)
      const bannerGrad = ctx.createLinearGradient(0, 0, width, 210);
      bannerGrad.addColorStop(0, "#0f172a");
      bannerGrad.addColorStop(0.5, "#1e1b4b");
      bannerGrad.addColorStop(1, "#0f172a");
      ctx.fillStyle = bannerGrad;
      ctx.fillRect(0, 0, width, 210);

      // Glowing radial ambient light on banner
      const glow = ctx.createRadialGradient(230, 175, 20, 230, 175, 320);
      glow.addColorStop(0, "rgba(245, 158, 11, 0.35)");
      glow.addColorStop(0.5, "rgba(56, 189, 248, 0.15)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, 260);

      // Banner Gold-Cyan Accent Line
      const lineGrad = ctx.createLinearGradient(0, 210, width, 210);
      lineGrad.addColorStop(0, "#f59e0b");
      lineGrad.addColorStop(0.5, "#38bdf8");
      lineGrad.addColorStop(1, "#f59e0b");
      ctx.fillStyle = lineGrad;
      ctx.fillRect(0, 208, width, 4);

      // Top-Right Classification Badge
      roundRect(ctx, width - 350, 28, 310, 44, 10);
      ctx.fillStyle = "rgba(245, 158, 11, 0.15)";
      ctx.fill();
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = "#fbbf24";
      ctx.font = "bold 17px Sans";
      ctx.textAlign = "center";
      ctx.fillText("★ CLASSIFIED // INTELLIGENCE", width - 195, 56);

      // Banner Subtitle & Agency Header
      ctx.textAlign = "left";
      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 18px Sans";
      ctx.fillText("JABED SECURITY & RECONNAISSANCE UNIT", 380, 62);

      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.font = "15px Sans";
      ctx.fillText(`SUBJECT ID: ${targetID}  •  STATUS: VERIFIED`, 380, 90);

      // Profile Picture Ring + Avatar (overlapping banner & body)
      const cx = 210;
      const cy = 205;
      const radius = 122;

      // Outer gold/cyan halo ring
      const ringGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
      ringGrad.addColorStop(0, "#fbbf24");
      ringGrad.addColorStop(0.5, "#38bdf8");
      ringGrad.addColorStop(1, "#f59e0b");
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 9, 0, Math.PI * 2);
      ctx.fillStyle = ringGrad;
      ctx.fill();

      // Dark inner spacer ring
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 3, 0, Math.PI * 2);
      ctx.fillStyle = "#070b14";
      ctx.fill();

      // Clipped circular avatar
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      if (avatarImg) {
        ctx.drawImage(avatarImg, cx - radius, cy - radius, radius * 2, radius * 2);
      } else {
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
        ctx.fillStyle = "#f8fafc";
        ctx.font = "bold 72px Sans";
        ctx.textAlign = "center";
        ctx.fillText(name.charAt(0).toUpperCase(), cx, cy + 25);
      }
      ctx.restore();

      // Online / Active status indicator dot
      ctx.beginPath();
      ctx.arc(cx + 88, cy + 88, 18, 0, Math.PI * 2);
      ctx.fillStyle = "#070b14";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + 88, cy + 88, 12, 0, Math.PI * 2);
      ctx.fillStyle = "#22c55e";
      ctx.fill();

      // Target Name & Vanity next to Avatar
      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 40px Sans";
      const displayName = truncateText(ctx, name, 840);
      ctx.fillText(displayName, 380, 265);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "22px Sans";
      ctx.fillText(`${vanity}   |   ${groupRole.toUpperCase()}`, 380, 302);

      // Left Sidebar Summary Card (under Avatar)
      roundRect(ctx, 50, 365, 320, 295, 16);
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.fill();
      ctx.strokeStyle = "rgba(245, 158, 11, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = "#fbbf24";
      ctx.font = "bold 17px Sans";
      ctx.fillText("ECONOMY & ACTIVITY", 75, 402);

      drawStatRow(ctx, 75, 445, "BALANCE", `$${money}`, "#34d399");
      drawStatRow(ctx, 75, 505, "EXPERIENCE", `${exp} XP`, "#38bdf8");
      drawStatRow(ctx, 75, 565, "MESSAGES", formattedMsgs, "#f472b6");
      drawStatRow(ctx, 75, 625, "BOT FRIEND", isFriend.toUpperCase(), "#fbbf24");

      // Right Main Intelligence Grid (2 columns x 3 cards)
      const cards = [
        { label: "FACEBOOK UID", value: String(targetID), accent: "#38bdf8" },
        { label: "GENDER", value: genderText, accent: "#a78bfa" },
        { label: "BIRTHDAY", value: birthday, accent: "#f472b6" },
        { label: "GROUP NICKNAME", value: truncateText(ctx, nickname, 360), accent: "#fbbf24" },
        { label: "THREAD ROLE", value: groupRole, accent: "#34d399" },
        { label: "PROFILE HANDLE", value: truncateText(ctx, vanity, 360), accent: "#60a5fa" }
      ];

      const startX = 400;
      const startY = 365;
      const cardW = 405;
      const cardH = 88;
      const gapX = 25;
      const gapY = 15;

      cards.forEach((item, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const x = startX + col * (cardW + gapX);
        const y = startY + row * (cardH + gapY);

        roundRect(ctx, x, y, cardW, cardH, 14);
        ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
        ctx.fill();
        ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Left vertical accent bar
        roundRect(ctx, x, y + 16, 5, cardH - 32, 3);
        ctx.fillStyle = item.accent;
        ctx.fill();

        ctx.fillStyle = "#94a3b8";
        ctx.font = "bold 14px Sans";
        ctx.fillText(item.label, x + 22, y + 32);

        ctx.fillStyle = "#f8fafc";
        ctx.font = "bold 23px Sans";
        ctx.fillText(item.value, x + 22, y + 66);
      });

      // Outer Frame Border
      roundRect(ctx, 12, 12, width - 24, height - 24, 20);
      ctx.strokeStyle = "rgba(245, 158, 11, 0.45)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Footer watermark
      ctx.fillStyle = "rgba(148, 163, 184, 0.65)";
      ctx.font = "14px Sans";
      ctx.textAlign = "right";
      ctx.fillText(`GENERATED BY GOATBOT V2  •  AUTHOR: JABED  •  ${new Date().toUTCString()}`, width - 40, height - 24);

      // Save canvas to temp file and send
      await fs.writeFile(outPath, canvas.toBuffer("image/png"));

      if (waitMsg?.messageID) {
        await message.unsend(waitMsg.messageID).catch(() => {});
      }

      await message.reply({
        body: getLang(
          "body",
          name,
          targetID,
          vanity,
          genderText,
          birthday,
          isFriend,
          nickname,
          groupRole,
          money,
          exp,
          formattedMsgs,
          profileUrl
        ),
        attachment: fs.createReadStream(outPath)
      });
    } catch (err) {
      console.error("[spy2] Error:", err);
      await message.reply(getLang("error"));
    } finally {
      await fs.remove(outPath).catch(() => {});
    }
  }
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function truncateText(ctx, text, maxWidth) {
  const str = String(text || "");
  if (ctx.measureText(str).width <= maxWidth) return str;
  let trimmed = str;
  while (trimmed.length > 0 && ctx.measureText(`${trimmed}...`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}...`;
}

function drawStatRow(ctx, x, y, label, value, color) {
  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 14px Sans";
  ctx.fillText(label, x, y);
  ctx.fillStyle = color;
  ctx.font = "bold 18px Sans";
  ctx.textAlign = "right";
  ctx.fillText(value, x + 270, y);
  ctx.textAlign = "left";
      }
      
