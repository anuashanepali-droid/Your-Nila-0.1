const { createCanvas } = require("canvas");
const fs = require("fs-extra");
const path = require("path");

const REPLY_COOLDOWN_MS = 3000;
const replyCooldowns = new Map();

module.exports = {
  config: {
    name: "minefield",
    aliases: ["mines", "bombgrid", "mf"],
    version: "1.1",
    author: "Jabed",
    countDown: 5,
    role: 0,
    description: {
      en: "Play a high-stakes visual Minesweeper betting game with dynamic multipliers and instant cashout.",
      bn: "ডায়নামিক মাল্টিপ্লায়ার এবং ইনস্ট্যান্ট ক্যাশআউট সহ একটি ভিজ্যুয়াল মাইনসুইপার বেটিং গেম খেলুন।"
    },
    category: "game",
    guide: {
      en: "{pn} <bet> [mines: 1-15]\n   Example: {pn} 500 5\n   Reply with a tile number (1-25) to reveal or 'cashout' to claim winnings.",
      bn: "{pn} <বেট> [মাইন: ১-১৫]\n   উদাহরণ: {pn} 500 5\n   টাইল খুলতে (১-২৫) রিপ্লাই দিন অথবা জিততে 'cashout' লিখুন।"
    }
  },

  langs: {
    en: {
      invalidBet: "⚠️ Please enter a valid bet amount (minimum $%1).\nUsage: %2",
      invalidMines: "⚠️ Number of mines must be between 1 and 15.",
      notEnoughMoney: "💸 Insufficient balance! You need $%1, but your balance is $%2.",
      activeGame: "⏳ You already have an active game in this chat! Finish it or reply 'cashout' first.",
      notYourGame: "🚫 This is not your game session! Start your own using %1.",
      replyCooldown: "⏳ Please wait %1s before replying again in Minefield!",
      invalidInput: "❓ Invalid input! Reply with an unrevealed tile number (1-25) or 'cashout'.",
      alreadyRevealed: "⚠️ Tile #%1 is already revealed! Pick another tile (1-25).",
      cashoutEmpty: "⚠️ Reveal at least 1 safe gem before cashing out!",
      gameStart: "💣 **MINEFIELD** 💎\n👤 Player: %1\n💰 Bet: $%2 | 💣 Mines: %3\n📈 Next Multiplier: %4x\n\n👉 Reply with a tile number (1-25) to uncover a gem!",
      safeHit: "💎 **SAFE GEM!** (Tile #%1)\n👤 Player: %2\n💰 Current Payout: $%3 (%4x)\n📈 Next Tile: %5x | Safe Left: %6\n\n👉 Reply with another tile (1-25) or 'cashout' to take your money!",
      boom: "💥 **KABOOM! YOU HIT A MINE!** (Tile #%1)\n👤 Player: %2\n💸 Lost Bet: $%3\nBetter luck next time!",
      cashoutWin: "🏆 **CASHED OUT!**\n👤 Player: %1\n💎 Gems Found: %2\n📈 Final Multiplier: %3x\n💰 Total Won: $%4 (+$%5 profit)",
      jackpotWin: "👑 **JACKPOT! ALL GEMS CLEARED!**\n👤 Player: %1\n💎 All %2 Gems Found!\n📈 Max Multiplier: %3x\n💰 Total Won: $%4 (+$%5 profit)",
      error: "❌ Something went wrong while running the game. Please try again later."
    },
    bn: {
      invalidBet: "⚠️ অনুগ্রহ করে সঠিক বেট পরিমাণ লিখুন (সর্বনিম্ন $%1)।\nব্যবহার: %2",
      invalidMines: "⚠️ মাইনের সংখ্যা ১ থেকে ১৫ এর মধ্যে হতে হবে।",
      notEnoughMoney: "💸 পর্যাপ্ত ব্যালেন্স নেই! আপনার প্রয়োজন $%1, কিন্তু আপনার আছে $%2।",
      activeGame: "⏳ এই চ্যাটে আপনার একটি গেম ইতিমধ্যে চলছে! আগে সেটি শেষ করুন।",
      notYourGame: "🚫 এটি আপনার গেম নয়! আপনার নিজের গেম শুরু করতে %1 ব্যবহার করুন।",
      replyCooldown: "⏳ মাইনফিল্ডে আবার রিপ্লাই দিতে %1 সেকেন্ড অপেক্ষা করুন!",
      invalidInput: "❓ ভুল ইনপুট! ১ থেকে ২৫ এর মধ্যে একটি সংখ্যা দিন অথবা 'cashout' লিখুন।",
      alreadyRevealed: "⚠️ টাইল #%1 ইতিমধ্যে খোলা হয়েছে! অন্য একটি টাইল বেছে নিন।",
      cashoutEmpty: "⚠️ ক্যাশআউট করার আগে অন্তত ১টি জেম বের করুন!",
      gameStart: "💣 **মাইনফিল্ড** 💎\n👤 প্লেয়ার: %1\n💰 বেট: $%2 | 💣 মাইন: %3\n📈 পরবর্তী মাল্টিপ্লায়ার: %4x\n\n👉 জেম খুঁজতে ১-২৫ এর মধ্যে একটি নম্বর রিপ্লাই দিন!",
      safeHit: "💎 **নিরাপদ জেম!** (টাইল #%1)\n👤 প্লেয়ার: %2\n💰 বর্তমান পুরস্কার: $%3 (%4x)\n📈 পরবর্তী টাইল: %5x | বাকি নিরাপদ টাইল: %6\n\n👉 আরেকটি নম্বর (১-২৫) দিন অথবা টাকা নিতে 'cashout' লিখুন!",
      boom: "💥 **বুম! আপনি মাইনে পা দিয়েছেন!** (টাইল #%1)\n👤 প্লেয়ার: %2\n💸 হারানো বেট: $%3\nপরের বার শুভকামনা!",
      cashoutWin: "🏆 **ক্যাশআউট সফল!**\n👤 প্লেয়ার: %1\n💎 প্রাপ্ত জেম: %2\n📈 ফাইনাল মাল্টিপ্লায়ার: %3x\n💰 মোট জয়: $%4 (+$%5 লাভ)",
      jackpotWin: "👑 **জ্যাকপট! সব জেম পাওয়া গেছে!**\n👤 প্লেয়ার: %1\n💎 সবগুলো (%2টি) জেম সংগৃহীত!\n📈 সর্বোচ্চ মাল্টিপ্লায়ার: %3x\n💰 মোট জয়: $%4 (+$%5 লাভ)",
      error: "❌ গেমটি চালাতে একটি সমস্যা হয়েছে। অনুগ্রহ করে পরে আবার চেষ্টা করুন।"
    }
  },

  onStart: async function ({ event, args, message, usersData, getLang, commandName }) {
    const MIN_BET = 50;
    const prefix = global.utils.getPrefix(event.threadID);
    const usage = `${prefix}${commandName} <bet> [mines]`;

    try {
      const bet = Math.floor(Number(args[0]));
      const mines = args[1] !== undefined ? Math.floor(Number(args[1])) : 4;

      if (!bet || isNaN(bet) || bet < MIN_BET) {
        return message.reply(getLang("invalidBet", MIN_BET, usage));
      }
      if (isNaN(mines) || mines < 1 || mines > 15) {
        return message.reply(getLang("invalidMines"));
      }

      // Prevent duplicate concurrent sessions per user in the same thread
      for (const [, data] of global.GoatBot.onReply.entries()) {
        if (data.commandName === commandName && data.author === event.senderID && data.threadID === event.threadID) {
          return message.reply(getLang("activeGame"));
        }
      }

      const userData = await usersData.get(event.senderID);
      const balance = userData.money || 0;
      if (balance < bet) {
        return message.reply(getLang("notEnoughMoney", bet.toLocaleString(), balance.toLocaleString()));
      }

      // Deduct bet immediately
      await usersData.set(event.senderID, balance - bet, "money");
      const playerName = userData.name || (await usersData.getName(event.senderID));

      // Generate 25-tile board (0 = safe gem, 1 = mine)
      const board = Array(25).fill(0);
      let placed = 0;
      while (placed < mines) {
        const idx = Math.floor(Math.random() * 25);
        if (board[idx] === 0) {
          board[idx] = 1;
          placed++;
        }
      }

      const revealed = Array(25).fill(false);
      const nextMult = calcMultiplier(mines, 1);

      const imgPath = await renderBoard({
        board,
        revealed,
        playerName,
        bet,
        mines,
        multiplier: 1.0,
        status: "PLAYING",
        hitMineIdx: -1
      });

      const body = getLang(
        "gameStart",
        playerName,
        bet.toLocaleString(),
        mines,
        nextMult.toFixed(2)
      );

      const info = await message.reply({
        body,
        attachment: fs.createReadStream(imgPath)
      });

      await fs.remove(imgPath).catch(() => {});

      global.GoatBot.onReply.set(info.messageID, {
        commandName,
        messageID: info.messageID,
        author: event.senderID,
        threadID: event.threadID,
        playerName,
        bet,
        mines,
        board,
        revealed,
        safeRevealed: 0,
        multiplier: 1.0
      });
    } catch (err) {
      console.error("[minefield] onStart error:", err);
      return message.reply(getLang("error"));
    }
  },

  onReply: async function ({ event, message, Reply, getLang, usersData, commandName }) {
    const prefix = global.utils.getPrefix(event.threadID);

    if (event.senderID !== Reply.author) {
      return message.reply(getLang("notYourGame", `${prefix}${commandName}`));
    }

    // Enforce 3-second cooldown per player per thread on Minefield replies
    const cdKey = `${event.threadID}:${event.senderID}`;
    const now = Date.now();
    const expireAt = replyCooldowns.get(cdKey) || 0;
    if (now < expireAt) {
      const remainingSec = Math.max(1, Math.ceil((expireAt - now) / 1000));
      return message.reply(getLang("replyCooldown", remainingSec));
    }
    replyCooldowns.set(cdKey, now + REPLY_COOLDOWN_MS);

    try {
      const input = (event.body || "").trim().toLowerCase();
      const { bet, mines, board, revealed, playerName } = Reply;
      let { safeRevealed, multiplier } = Reply;
      const totalSafe = 25 - mines;

      // Handle Cashout
      if (["cashout", "cash", "stop", "claim", "out"].includes(input)) {
        if (safeRevealed === 0) {
          return message.reply(getLang("cashoutEmpty"));
        }

        global.GoatBot.onReply.delete(Reply.messageID);
        message.unsend(Reply.messageID).catch(() => {});

        const payout = Math.floor(bet * multiplier);
        const profit = payout - bet;
        const currentBal = (await usersData.get(event.senderID)).money || 0;
        await usersData.set(event.senderID, currentBal + payout, "money");

        const imgPath = await renderBoard({
          board,
          revealed,
          playerName,
          bet,
          mines,
          multiplier,
          status: "CASHED_OUT",
          hitMineIdx: -1
        });

        const msg = await message.reply({
          body: getLang(
            "cashoutWin",
            playerName,
            safeRevealed,
            multiplier.toFixed(2),
            payout.toLocaleString(),
            profit.toLocaleString()
          ),
          attachment: fs.createReadStream(imgPath)
        });

        await fs.remove(imgPath).catch(() => {});
        return msg;
      }

      // Validate tile selection (1-25)
      const tileNum = Number(input);
      if (!Number.isInteger(tileNum) || tileNum < 1 || tileNum > 25) {
        return message.reply(getLang("invalidInput"));
      }

      const idx = tileNum - 1;
      if (revealed[idx]) {
        return message.reply(getLang("alreadyRevealed", tileNum));
      }

      revealed[idx] = true;
      global.GoatBot.onReply.delete(Reply.messageID);
      message.unsend(Reply.messageID).catch(() => {});

      // Check if Mine Hit
      if (board[idx] === 1) {
        const imgPath = await renderBoard({
          board,
          revealed,
          playerName,
          bet,
          mines,
          multiplier: 0,
          status: "BUST",
          hitMineIdx: idx
        });

        const msg = await message.reply({
          body: getLang("boom", tileNum, playerName, bet.toLocaleString()),
          attachment: fs.createReadStream(imgPath)
        });

        await fs.remove(imgPath).catch(() => {});
        return msg;
      }

      // Safe Gem Found
      safeRevealed += 1;
      multiplier = calcMultiplier(mines, safeRevealed);
      const payout = Math.floor(bet * multiplier);
      const safeLeft = totalSafe - safeRevealed;

      // Check if all safe gems cleared (Jackpot)
      if (safeLeft === 0) {
        const profit = payout - bet;
        const currentBal = (await usersData.get(event.senderID)).money || 0;
        await usersData.set(event.senderID, currentBal + payout, "money");

        const imgPath = await renderBoard({
          board,
          revealed,
          playerName,
          bet,
          mines,
          multiplier,
          status: "JACKPOT",
          hitMineIdx: -1
        });

        const msg = await message.reply({
          body: getLang(
            "jackpotWin",
            playerName,
            safeRevealed,
            multiplier.toFixed(2),
            payout.toLocaleString(),
            profit.toLocaleString()
          ),
          attachment: fs.createReadStream(imgPath)
        });

        await fs.remove(imgPath).catch(() => {});
        return msg;
      }

      // Continue game
      const nextMult = calcMultiplier(mines, safeRevealed + 1);
      const imgPath = await renderBoard({
        board,
        revealed,
        playerName,
        bet,
        mines,
        multiplier,
        status: "PLAYING",
        hitMineIdx: -1
      });

      const info = await message.reply({
        body: getLang(
          "safeHit",
          tileNum,
          playerName,
          payout.toLocaleString(),
          multiplier.toFixed(2),
          nextMult.toFixed(2),
          safeLeft
        ),
        attachment: fs.createReadStream(imgPath)
      });

      await fs.remove(imgPath).catch(() => {});

      global.GoatBot.onReply.set(info.messageID, {
        commandName,
        messageID: info.messageID,
        author: Reply.author,
        threadID: Reply.threadID,
        playerName,
        bet,
        mines,
        board,
        revealed,
        safeRevealed,
        multiplier
      });
    } catch (err) {
      console.error("[minefield] onReply error:", err);
      return message.reply(getLang("error"));
    }
  }
};

/**
 * Calculates fair house-edge adjusted multiplier based on probability combinations.
 */
function calcMultiplier(mines, safeRevealed) {
  let probability = 1;
  for (let i = 0; i < safeRevealed; i++) {
    probability *= (25 - mines - i) / (25 - i);
  }
  const rawMultiplier = 0.96 / probability; // 4% house edge
  return Math.max(1.01, Math.round(rawMultiplier * 100) / 100);
}

/**
 * Renders the 5x5 high-contrast casino-style Minefield board using Canvas.
 */
async function renderBoard({ board, revealed, playerName, bet, mines, multiplier, status, hitMineIdx }) {
  const cacheDir = path.join(__dirname, "cache");
  await fs.ensureDir(cacheDir);
  const filePath = path.join(cacheDir, `minefield_${Date.now()}_${Math.floor(Math.random() * 10000)}.png`);

  const width = 760;
  const height = 880;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  // Background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, "#0b1120");
  bgGrad.addColorStop(1, "#111827");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Outer frame border
  ctx.strokeStyle = status === "BUST" ? "#ef4444" : status === "JACKPOT" || status === "CASHED_OUT" ? "#10b981" : "#334155";
  ctx.lineWidth = 6;
  roundRect(ctx, 14, 14, width - 28, height - 28, 22, false, true);

  // Header panel
  ctx.fillStyle = "#1e293b";
  roundRect(ctx, 36, 36, width - 72, 110, 16, true, false);

  // Title & Player Info
  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 32px Sans-Serif";
  ctx.textAlign = "left";
  ctx.fillText("MINEFIELD ARENA", 60, 82);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "20px Sans-Serif";
  const displayName = playerName.length > 20 ? playerName.slice(0, 20) + "..." : playerName;
  ctx.fillText(`Player: ${displayName}  •  Mines: ${mines}`, 60, 118);

  // Multiplier / Status Badge
  const badgeText =
    status === "BUST"
      ? "BUST!"
      : status === "JACKPOT"
      ? `${multiplier.toFixed(2)}x`
      : `${multiplier.toFixed(2)}x`;
  ctx.fillStyle = status === "BUST" ? "#ef4444" : "#10b981";
  roundRect(ctx, width - 210, 56, 150, 70, 12, true, false);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 28px Sans-Serif";
  ctx.textAlign = "center";
  ctx.fillText(badgeText, width - 135, 100);

  // 5x5 Grid Configuration
  const gridStartX = 65;
  const gridStartY = 175;
  const tileSize = 114;
  const gap = 15;
  const revealAll = status !== "PLAYING";

  for (let i = 0; i < 25; i++) {
    const row = Math.floor(i / 5);
    const col = i % 5;
    const x = gridStartX + col * (tileSize + gap);
    const y = gridStartY + row * (tileSize + gap);
    const isRevealed = revealed[i];
    const isMine = board[i] === 1;

    if (isRevealed || revealAll) {
      if (isMine) {
        // Mine tile
        ctx.fillStyle = i === hitMineIdx ? "#dc2626" : "#450a0a";
        roundRect(ctx, x, y, tileSize, tileSize, 14, true, false);
        ctx.strokeStyle = "#f87171";
        ctx.lineWidth = 3;
        roundRect(ctx, x, y, tileSize, tileSize, 14, false, true);
        drawBomb(ctx, x + tileSize / 2, y + tileSize / 2);
      } else {
        // Safe gem tile
        ctx.fillStyle = isRevealed ? "#064e3b" : "#1e293b";
        roundRect(ctx, x, y, tileSize, tileSize, 14, true, false);
        ctx.strokeStyle = isRevealed ? "#34d399" : "#475569";
        ctx.lineWidth = isRevealed ? 3 : 1.5;
        roundRect(ctx, x, y, tileSize, tileSize, 14, false, true);
        drawDiamond(ctx, x + tileSize / 2, y + tileSize / 2, isRevealed ? 1 : 0.45);
      }
    } else {
      // Unrevealed covered tile
      ctx.fillStyle = "#1e293b";
      roundRect(ctx, x, y, tileSize, tileSize, 14, true, false);
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 2;
      roundRect(ctx, x, y, tileSize, tileSize, 14, false, true);

      // Subtle inner highlight
      ctx.fillStyle = "#293548";
      roundRect(ctx, x + 6, y + 6, tileSize - 12, tileSize - 16, 10, true, false);

      // Tile Number
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "bold 34px Sans-Serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(i + 1), x + tileSize / 2, y + tileSize / 2);
      ctx.textBaseline = "alphabetic";
    }
  }

  // Footer Bar
  ctx.fillStyle = "#1e293b";
  roundRect(ctx, 36, height - 86, width - 72, 50, 12, true, false);

  const currentPayout = status === "BUST" ? 0 : Math.floor(bet * multiplier);
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "bold 20px Sans-Serif";
  ctx.textAlign = "center";
  ctx.fillText(
    `BET: $${bet.toLocaleString()}   |   PAYOUT: $${currentPayout.toLocaleString()}   |   STATUS: ${status.replace("_", " ")}`,
    width / 2,
    height - 54
  );

  const buffer = canvas.toBuffer("image/png");
  await fs.writeFile(filePath, buffer);
  return filePath;
}

function roundRect(ctx, x, y, width, height, radius, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  if (fill) ctx.fill();
  if (stroke) ctx.stroke();
}

function drawDiamond(ctx, cx, cy, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 28);
  ctx.lineTo(cx + 26, cy - 4);
  ctx.lineTo(cx, cy + 28);
  ctx.lineTo(cx - 26, cy - 4);
  ctx.closePath();
  ctx.fillStyle = "#10b981";
  ctx.fill();

  // Inner facet highlight
  ctx.beginPath();
  ctx.moveTo(cx, cy - 28);
  ctx.lineTo(cx + 12, cy - 4);
  ctx.lineTo(cx, cy + 28);
  ctx.lineTo(cx - 12, cy - 4);
  ctx.closePath();
  ctx.fillStyle = "#6ee7b7";
  ctx.fill();
  ctx.restore();
}

function drawBomb(ctx, cx, cy) {
  ctx.save();
  // Bomb body
  ctx.beginPath();
  ctx.arc(cx, cy + 4, 22, 0, Math.PI * 2);
  ctx.fillStyle = "#111827";
  ctx.fill();
  ctx.strokeStyle = "#f87171";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Fuse
  ctx.beginPath();
  ctx.moveTo(cx + 10, cy - 14);
  ctx.quadraticCurveTo(cx + 18, cy - 26, cx + 26, cy - 22);
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Spark
  ctx.beginPath();
  ctx.arc(cx + 26, cy - 22, 5, 0, Math.PI * 2);
  ctx.fillStyle = "#ef4444";
  ctx.fill();
  ctx.restore();
}
