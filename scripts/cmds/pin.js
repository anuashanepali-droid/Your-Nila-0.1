const { Readable } = require("stream");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFile } = require("child_process");

const HEADERS = {
  "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
  accept: "application/json",
  "x-requested-with": "XMLHttpRequest",
  "x-pinterest-pws-handler": "www/search/[scope].js"
};

async function searchPage(query, bookmark) {
  const data = {
    options: { query, scope: "pins", bookmarks: [bookmark || ""], page_size: 50 },
    context: {}
  };
  const url = "https://www.pinterest.com/resource/BaseSearchResource/get/?source_url=" +
    encodeURIComponent("/search/pins/?q=" + query) +
    "&data=" + encodeURIComponent(JSON.stringify(data));
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`Pinterest search failed: ${res.status}`);
  const rr = (await res.json())?.resource_response || {};
  return { results: rr.data?.results || [], bookmark: rr.bookmark || null };
}

function classify(pin) {
  const videoList = pin.videos?.video_list;
  if (videoList && Object.keys(videoList).length) {
    const v = videoList.V_HLSV4 || videoList.V_HLSV3_MOBILE || Object.values(videoList)[0];
    return {
      id: pin.id,
      type: "video",
      title: pin.title || pin.grid_title || pin.alt_text || "No title",
      thumbnail: v.thumbnail || pin.images?.["474x"]?.url || pin.images?.orig?.url,
      duration_ms: v.duration || null,
      download_url: v.url
    };
  }
  const orig = pin.images?.orig?.url;
  if (!orig) return null;
  return {
    id: pin.id,
    type: orig.includes(".gif") ? "gif" : "image",
    title: pin.title || pin.grid_title || pin.alt_text || "No title",
    thumbnail: pin.images?.["474x"]?.url || orig,
    download_url: orig
  };
}

async function searchMore(searchQuery, mode, num, bookmark, seen, pool) {
  const queue = pool || [];
  let mark = bookmark || "";
  for (let page = 0; page < 4 && queue.length < num && mark !== null; page++) {
    const { results, bookmark: next } = await searchPage(searchQuery, mark);
    for (const pin of results) {
      const item = classify(pin);
      if (item && item.type === mode && item.thumbnail && !seen.has(item.id)) {
        seen.add(item.id);
        queue.push(item);
      }
    }
    if (!next || next === "-end-" || next === mark) mark = null;
    else mark = next;
  }
  return { found: queue.slice(0, num), pool: queue.slice(num), bookmark: mark };
}

function queryVariants(searchQuery) {
  const variants = [searchQuery];
  const swapped = searchQuery
    .replace(/\bgirls\b/gi, "females")
    .replace(/\bgirl\b/gi, "female");
  if (swapped !== searchQuery) variants.push(swapped);
  const words = swapped.split(/\s+/).filter(Boolean);
  while (words.length > 1) {
    words.pop();
    variants.push(words.join(" "));
  }
  return [...new Set(variants)];
}

async function fetchBuffer(url) {
  const res = await fetch(url, {
    headers: { "user-agent": HEADERS["user-agent"] },
    signal: AbortSignal.timeout(60000)
  });
  if (!res.ok) throw new Error(`Download failed: ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

async function fetchAttachment(url, filename) {
  const res = await fetch(url, {
    headers: { "user-agent": HEADERS["user-agent"] },
    signal: AbortSignal.timeout(90000)
  });
  if (!res.ok || !res.body) throw new Error(`Download failed: ${res.status}`);
  const stream = Readable.fromWeb(res.body);
  stream.path = filename;
  return stream;
}

function runFfmpeg(args, timeoutMs) {
  return new Promise((resolve, reject) => {
    execFile("ffmpeg", args, { timeout: timeoutMs || 150000, maxBuffer: 1024 * 1024 * 4 }, (err, stdout, stderr) => {
      if (!err) return resolve();
      if (err.code === "ENOENT") err.reason = "ffmpeg missing on server";
      else if (err.killed) err.reason = "timeout";
      else err.reason = String(stderr || err.message).trim().split("\n").pop().slice(0, 120);
      reject(err);
    });
  });
}

const MAX_VIDEO_BYTES = 24 * 1024 * 1024;

async function pickVariant(url) {
  try {
    const res = await fetch(url, {
      headers: { "user-agent": HEADERS["user-agent"] },
      signal: AbortSignal.timeout(20000)
    });
    if (!res.ok) return { video: url, audio: null, variants: [url] };
    const text = await res.text();
    const lines = text.split("\n").map((l) => l.trim());
    let audio = null;
    const variants = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.startsWith("#EXT-X-MEDIA:") && /TYPE=AUDIO/.test(line)) {
        const m = line.match(/URI="([^"]+)"/);
        if (m) audio = new URL(m[1], url).href;
      }
      if (line.startsWith("#EXT-X-STREAM-INF:")) {
        const bw = parseInt((line.match(/BANDWIDTH=(\d+)/) || [])[1] || "0", 10);
        const resMatch = line.match(/RESOLUTION=(\d+)x(\d+)/);
        const w = resMatch ? parseInt(resMatch[1], 10) : 0;
        const h = resMatch ? parseInt(resMatch[2], 10) : 0;
        const next = lines[i + 1];
        if (next && !next.startsWith("#")) variants.push({ bw, side: Math.max(w, h), uri: new URL(next, url).href });
      }
    }
    if (!variants.length) return { video: url, audio, variants: [url] };
    variants.sort((a, b) => a.bw - b.bw);
    const ok = variants.filter((v) => v.side <= 1280 && v.bw <= 3200000);
    const chosen = ok.length ? ok[ok.length - 1] : variants[0];
    const ordered = [...variants].sort((a, b) => b.bw - a.bw).filter((v) => v.bw <= chosen.bw);
    return { video: chosen.uri, audio, variants: ordered.map((v) => v.uri) };
  } catch {
    return { video: url, audio: null, variants: [url] };
  }
}

let ffmpegReady = null;

function hasFfmpeg() {
  if (!ffmpegReady) {
    ffmpegReady = new Promise((resolve) => {
      execFile("ffmpeg", ["-version"], { timeout: 10000 }, (err) => resolve(!err));
    });
  }
  return ffmpegReady;
}

function topBoxes(buf) {
  const boxes = [];
  let pos = 0;
  while (pos + 8 <= buf.length) {
    let size = buf.readUInt32BE(pos);
    const type = buf.toString("latin1", pos + 4, pos + 8);
    if (size === 1) size = Number(buf.readBigUInt64BE(pos + 8));
    else if (size === 0) size = buf.length - pos;
    if (size < 8 || pos + size > buf.length) break;
    boxes.push({ type, start: pos, size, data: buf.subarray(pos, pos + size) });
    pos += size;
  }
  return boxes;
}

function childBoxes(box) {
  return topBoxes(box.data.subarray(8)).map((b) => ({ ...b, start: b.start + 8 }));
}

function findChild(box, type) {
  return childBoxes(box).find((b) => b.type === type) || null;
}

function makeBox(type, parts) {
  const body = Buffer.concat(parts);
  const head = Buffer.alloc(8);
  head.writeUInt32BE(body.length + 8, 0);
  head.write(type, 4, "latin1");
  return Buffer.concat([head, body]);
}

function trackTimescale(moov) {
  const trak = findChild(moov, "trak");
  const mdia = trak && findChild(trak, "mdia");
  const mdhd = mdia && findChild(mdia, "mdhd");
  if (!mdhd) return 1;
  const version = mdhd.data[8];
  return mdhd.data.readUInt32BE(version === 1 ? 28 : 20) || 1;
}

function fragmentTime(moof, timescale) {
  const traf = findChild(moof, "traf");
  const tfdt = traf && findChild(traf, "tfdt");
  if (!tfdt) return 0;
  const version = tfdt.data[8];
  const value = version === 1
    ? Number(tfdt.data.readBigUInt64BE(12))
    : tfdt.data.readUInt32BE(12);
  return value / timescale;
}

function fragments(buf, timescale) {
  const boxes = topBoxes(buf);
  const list = [];
  for (let i = 0; i < boxes.length; i++) {
    if (boxes[i].type !== "moof") continue;
    const mdat = boxes[i + 1] && boxes[i + 1].type === "mdat" ? boxes[i + 1] : null;
    if (mdat) list.push({ time: fragmentTime(boxes[i], timescale), moof: boxes[i].data, mdat: mdat.data });
  }
  return list;
}

function muxCmaf(videoBuf, audioBuf) {
  if (videoBuf[0] === 0x47) return videoBuf;
  const vBoxes = topBoxes(videoBuf);
  const vMoov = vBoxes.find((b) => b.type === "moov");
  const ftyp = vBoxes.find((b) => b.type === "ftyp");
  if (!vMoov || !ftyp) throw Object.assign(new Error("bad video"), { reason: "unsupported video format" });
  const parts = [ftyp.data];
  const moovParts = [];
  const mvhd = findChild(vMoov, "mvhd");
  if (mvhd) moovParts.push(mvhd.data);
  const vTrak = findChild(vMoov, "trak");
  if (vTrak) moovParts.push(vTrak.data);
  const trexList = [];
  const vMvex = findChild(vMoov, "mvex");
  let mehd = null;
  if (vMvex) {
    mehd = findChild(vMvex, "mehd");
    trexList.push(...childBoxes(vMvex).filter((b) => b.type === "trex").map((b) => b.data));
  }
  let audioFrags = [];
  if (audioBuf) {
    const aBoxes = topBoxes(audioBuf);
    const aMoov = aBoxes.find((b) => b.type === "moov");
    if (aMoov) {
      const aTrak = findChild(aMoov, "trak");
      if (aTrak) moovParts.push(aTrak.data);
      const aMvex = findChild(aMoov, "mvex");
      if (aMvex) trexList.push(...childBoxes(aMvex).filter((b) => b.type === "trex").map((b) => b.data));
      audioFrags = fragments(audioBuf, trackTimescale(aMoov));
    }
  }
  moovParts.push(makeBox("mvex", [...(mehd ? [mehd.data] : []), ...trexList]));
  const udta = findChild(vMoov, "udta");
  if (udta) moovParts.push(udta.data);
  parts.push(makeBox("moov", moovParts));
  const all = [
    ...fragments(videoBuf, trackTimescale(vMoov)),
    ...audioFrags
  ].sort((a, b) => a.time - b.time);
  if (!all.length) throw Object.assign(new Error("no fragments"), { reason: "unsupported video format" });
  let seq = 1;
  for (const frag of all) {
    const moof = Buffer.from(frag.moof);
    const mfhd = findChild({ data: moof }, "mfhd");
    if (mfhd) moof.writeUInt32BE(seq, mfhd.start + 12);
    seq++;
    parts.push(moof, frag.mdat);
  }
  return Buffer.concat(parts);
}

async function fetchPlaylistMedia(playlistUrl) {
  const res = await fetch(playlistUrl, {
    headers: { "user-agent": HEADERS["user-agent"] },
    signal: AbortSignal.timeout(30000)
  });
  if (!res.ok) throw new Error(`Playlist failed: ${res.status}`);
  const text = await res.text();
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const mapLine = lines.find((l) => l.startsWith("#EXT-X-MAP:"));
  const segments = lines.filter((l) => !l.startsWith("#"));
  if (!segments.length) {
    throw Object.assign(new Error("not cmaf"), { reason: "unsupported video format" });
  }
  if (!mapLine) {
    const chunks = [];
    chunks.push(...await Promise.all(segments.map(seg => fetchBuffer(new URL(seg, playlistUrl).href))));
    return Buffer.concat(chunks);
  }
  const mapUri = (mapLine.match(/URI="([^"]+)"/) || [])[1];
  const segUrls = [...new Set(segments.map((s) => new URL(s, playlistUrl).href))];
  const hasByteRange = text.includes("#EXT-X-BYTERANGE");
  if (hasByteRange && segUrls.length === 1) return fetchBuffer(segUrls[0]);
  const init = await fetchBuffer(new URL(mapUri, playlistUrl).href);
  const chunks = [init];
  chunks.push(...await Promise.all(segments.map(seg => fetchBuffer(new URL(seg, playlistUrl).href))));
  return Buffer.concat(chunks);
}

async function downloadVideoNoFfmpeg(url) {
  const { audio, variants } = await pickVariant(url);
  let lastErr = null;
  for (const variant of variants) {
    try {
      const videoBuf = await fetchPlaylistMedia(variant);
      let audioBuf = null;
      if (audio) {
        try { audioBuf = await fetchPlaylistMedia(audio); } catch {}
      }
      const merged = muxCmaf(videoBuf, audioBuf);
      if (merged.length < 10000) throw Object.assign(new Error("empty"), { reason: "empty file" });
      if (merged.length > MAX_VIDEO_BYTES) {
        lastErr = Object.assign(new Error("too large"), { reason: "video too large for Messenger" });
        continue;
      }
      return merged;
    } catch (err) {
      lastErr = err;
      if (err.reason === "unsupported video format") break;
    }
  }
  throw lastErr || new Error("download failed");
}

async function ffmpegToFile(url, file, reencode) {
  const { video, audio } = await pickVariant(url);
  const args = ["-y", "-user_agent", HEADERS["user-agent"],
    "-reconnect", "1", "-reconnect_streamed", "1", "-reconnect_delay_max", "5",
    "-rw_timeout", "30000000", "-i", video];
  if (audio && audio !== video) args.push("-user_agent", HEADERS["user-agent"], "-i", audio);
  if (audio && audio !== video) args.push("-map", "0:v:0", "-map", "1:a:0");
  if (reencode) {
    args.push("-vf", "scale='min(720,iw)':-2", "-c:v", "libx264", "-preset", "veryfast",
      "-crf", "28", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", file);
  } else {
    args.push("-c", "copy", "-bsf:a", "aac_adtstoasc", "-movflags", "+faststart", file);
  }
  await runFfmpeg(args, reencode ? 240000 : 150000);
}

async function downloadVideo(url, id) {
  if (!url.includes(".m3u8")) return fetchAttachment(url, `${id}.mp4`);
  if (!(await hasFfmpeg())) {
    const merged = await downloadVideoNoFfmpeg(url);
    const stream = Readable.from(merged);
    stream.path = `${String(id).replace(/[^a-zA-Z0-9_-]/g, "") || "pin"}.mp4`;
    return stream;
  }
  const safeId = String(id).replace(/[^a-zA-Z0-9_-]/g, "");
  const file = path.join(os.tmpdir(), `pin-${safeId}-${Date.now()}.mp4`);
  let lastErr = null;
  for (const reencode of [false, false, true]) {
    try {
      await ffmpegToFile(url, file, reencode);
      const size = fs.existsSync(file) ? fs.statSync(file).size : 0;
      if (size < 10000) throw Object.assign(new Error("empty file"), { reason: "empty file" });
      if (size > MAX_VIDEO_BYTES && !reencode) {
        lastErr = Object.assign(new Error("too large"), { reason: "video too large, shrinking" });
        continue;
      }
      if (size > MAX_VIDEO_BYTES) {
        fs.unlink(file, () => {});
        throw Object.assign(new Error("too large"), { reason: "video too large for Messenger" });
      }
      const stream = fs.createReadStream(file);
      stream.path = file;
      stream.on("close", () => fs.unlink(file, () => {}));
      return stream;
    } catch (err) {
      lastErr = err;
      try { if (fs.existsSync(file)) fs.unlinkSync(file); } catch {}
      if (err.reason === "ffmpeg missing on server") break;
    }
  }
  try {
    const merged = await downloadVideoNoFfmpeg(url);
    const stream = Readable.from(merged);
    stream.path = `${String(id).replace(/[^a-zA-Z0-9_-]/g, "") || "pin"}.mp4`;
    return stream;
  } catch {}
  throw lastErr || new Error("download failed");
}

const FONT = '"PinFont", sans-serif';
let fontReady = null;

function loadCanvas() {
  try {
    const c = require("@napi-rs/canvas");
    return { createCanvas: c.createCanvas, loadImage: c.loadImage, mod: c, napi: true };
  } catch {}
  try {
    const c = require("canvas");
    return { createCanvas: c.createCanvas, loadImage: c.loadImage, mod: c, napi: false };
  } catch {}
  return null;
}

function registerOne(lib, file, weight) {
  try {
    if (lib.napi && lib.mod.GlobalFonts) return !!lib.mod.GlobalFonts.registerFromPath(file, "PinFont");
    if (lib.mod.registerFont) { lib.mod.registerFont(file, { family: "PinFont", weight }); return true; }
  } catch {}
  return false;
}

async function ensureFont(lib) {
  if (fontReady) return fontReady;
  fontReady = (async () => {
    const dirs = [
      path.join(__dirname, "assets", "font"),
      path.join(process.cwd(), "scripts", "cmds", "assets", "font"),
      path.join(os.tmpdir(), "pin-fonts")
    ];
    const names = ["NotoSans-Bold.ttf", "NotoSans-Regular.ttf", "BeVietnamPro-Bold.ttf"];
    let ok = false;
    for (const dir of dirs) {
      for (const name of names) {
        const file = path.join(dir, name);
        if (fs.existsSync(file) && fs.statSync(file).size > 10000)
          ok = registerOne(lib, file, /bold/i.test(name) ? "bold" : "normal") || ok;
      }
      if (ok) return true;
    }
    const dir = dirs[2];
    try { fs.mkdirSync(dir, { recursive: true }); } catch {}
    const urls = [
      ["NotoSans-Bold.ttf", "https://raw.githubusercontent.com/notofonts/notofonts.github.io/main/fonts/NotoSans/hinted/ttf/NotoSans-Bold.ttf"],
      ["NotoSans-Regular.ttf", "https://raw.githubusercontent.com/notofonts/notofonts.github.io/main/fonts/NotoSans/hinted/ttf/NotoSans-Regular.ttf"]
    ];
    for (const [name, url] of urls) {
      try {
        const buf = await fetchBuffer(url);
        if (buf.length < 10000) continue;
        const file = path.join(dir, name);
        fs.writeFileSync(file, buf);
        ok = registerOne(lib, file, /bold/i.test(name) ? "bold" : "normal") || ok;
      } catch {}
    }
    return ok;
  })();
  return fontReady;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fitText(ctx, text, maxWidth) {
  let t = String(text || "").replace(/\s+/g, " ").trim();
  if (ctx.measureText(t).width <= maxWidth) return t;
  while (t.length > 3 && ctx.measureText(t + "...").width > maxWidth) t = t.slice(0, -1);
  return t + "...";
}

async function makeCanvas(results, thumbs, query, mode, page) {
  const lib = loadCanvas();
  if (!lib) return null;
  await ensureFont(lib);
  const cols = results.length > 4 ? 2 : 1;
  const rows = Math.ceil(results.length / cols);
  const W = 1080;
  const headerH = 118;
  const pad = 28;
  const gap = 20;
  const cellW = (W - pad * 2 - gap * (cols - 1)) / cols;
  const imgH = cols === 2 ? 340 : 420;
  const titleH = 52;
  const cellH = imgH + titleH;
  const H = headerH + rows * cellH + (rows - 1) * gap + pad;
  const canvas = lib.createCanvas(W, H);
  const ctx = canvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, "#1f0505");
  grad.addColorStop(0.55, "#2b0a12");
  grad.addColorStop(1, "#14060f");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#e60023";
  ctx.beginPath(); ctx.arc(66, 58, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 42px " + FONT;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("P", 66, 60);
  ctx.textAlign = "left";
  ctx.font = "bold 40px " + FONT;
  ctx.fillText("PINTEREST", 118, 42);
  ctx.font = "26px " + FONT;
  ctx.fillStyle = "#f3c2cb";
  ctx.fillText(fitText(ctx, `${query}  •  ${mode}${page > 1 ? `  •  page ${page}` : ""}`, W - 160), 118, 84);

  for (let i = 0; i < results.length; i++) {
    const item = results[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = pad + col * (cellW + gap);
    const y = headerH + row * (cellH + gap);
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    rr(ctx, x, y, cellW, cellH, 20); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 2; ctx.stroke();

    ctx.save();
    rr(ctx, x + 10, y + 10, cellW - 20, imgH - 10, 16); ctx.clip();
    ctx.fillStyle = "#3a1220";
    ctx.fillRect(x + 10, y + 10, cellW - 20, imgH - 10);
    if (thumbs[i]) {
      try {
        const img = await lib.loadImage(thumbs[i]);
        const tw = cellW - 20, th = imgH - 10;
        const scale = Math.max(tw / img.width, th / img.height);
        const dw = img.width * scale, dh = img.height * scale;
        ctx.drawImage(img, x + 10 + (tw - dw) / 2, y + 10 + (th - dh) / 2, dw, dh);
      } catch {}
    }
    ctx.restore();

    ctx.fillStyle = "#e60023";
    ctx.beginPath(); ctx.arc(x + 48, y + 48, 30, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 34px " + FONT;
    ctx.textAlign = "center";
    ctx.fillText(String(i + 1), x + 48, y + 50);
    ctx.textAlign = "left";

    if (item.type === "video" && item.duration_ms) {
      const label = `${Math.round(item.duration_ms / 1000)}s`;
      ctx.font = "bold 24px " + FONT;
      const w = ctx.measureText(label).width + 24;
      ctx.fillStyle = "rgba(0,0,0,0.65)";
      rr(ctx, x + cellW - w - 20, y + imgH - 52, w, 38, 12); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillText(label, x + cellW - w - 8, y + imgH - 32);
    }

    ctx.font = "bold 25px " + FONT;
    ctx.fillStyle = "#ffffff";
    ctx.fillText(fitText(ctx, item.title, cellW - 36), x + 18, y + imgH + 24);
  }
  return typeof canvas.toBuffer === "function"
    ? canvas.toBuffer("image/png")
    : Buffer.from(await canvas.encode("png"));
}

async function sendList({ api, message, event, state }) {
  const thumbs = await Promise.all(state.results.map(async (item) => {
    try { return await fetchBuffer(item.thumbnail); } catch { return null; }
  }));
  const body = `📌 "${state.query}" — ${state.results.length} ${state.mode}(s)${state.page > 1 ? ` • page ${state.page}` : ""}\nReply with a number (1-${state.results.length}) to select, or "next" for more`;
  let attachment = null;
  try {
    const png = await makeCanvas(state.results, thumbs, state.query, state.mode, state.page);
    if (png) {
      attachment = Readable.from(png);
      attachment.path = "pinterest.png";
    }
  } catch {}
  if (!attachment) {
    attachment = thumbs.filter(Boolean).map((buf, i) => {
      const s = Readable.from(buf);
      s.path = `${state.results[i]?.id || i}.jpg`;
      return s;
    });
  }
  const listMsg = await message.reply({ body, attachment });
  global.GoatBot.onReply.set(listMsg.messageID, {
    commandName: "pin",
    messageID: listMsg.messageID,
    author: event.senderID,
    ...state
  });
  return listMsg;
}

module.exports = {
  config: {
    name: "pin",
    aliases: ["pinterest"],
    version: "3.3.1",
    author: "JABED",
    countDown: 5,
    role: 0,
    shortDescription: "Search Pinterest images, GIFs and videos",
    category: "media",
    guide: {
      en: "{pn} <query> [image|gif|video] [-N]\nEx: {pn} anime sad boy pfp - 10\nEx: {pn} anime gif -5\nEx: {pn} anime edit video -7\nReply with a number to select, or \"next\" for more"
    }
  },

  onStart: async function ({ api, event, args, message }) {
    if (!args.length) return message.reply("Usage: .pin <query> [image|gif|video] [-N]");

    let mode = "image";
    let num = 10;
    const queryParts = [];
    for (let i = 0; i < args.length; i++) {
      const arg = args[i];
      const a = arg.toLowerCase();
      if (a === "video" || a === "image" || a === "gif") mode = a;
      else if (/^-\d+$/.test(arg)) num = Math.min(10, Math.max(1, parseInt(arg.slice(1), 10)));
      else if (arg === "-" && /^\d+$/.test(args[i + 1] || "")) {
        num = Math.min(10, Math.max(1, parseInt(args[++i], 10)));
      } else queryParts.push(arg);
    }
    const query = queryParts.join(" ").trim();
    if (!query) return message.reply("Please provide a search query.");

    let searchQuery = query;
    if (mode === "video" && !/video/i.test(query)) searchQuery = `${query} video`;
    if (mode === "gif" && !/gif/i.test(query)) searchQuery = `${query} gif`;

    try {
      const seen = new Set();
      let found = [], bookmark = null, pool = [], usedQuery = searchQuery;
      for (const variant of queryVariants(searchQuery)) {
        ({ found, bookmark, pool } = await searchMore(variant, mode, num, "", seen, []));
        if (found.length) { usedQuery = variant; break; }
      }
      if (!found.length) return message.reply(`No ${mode} results found for "${query}".`);
      await sendList({
        api, message, event,
        state: { query, searchQuery: usedQuery, mode, num, page: 1, bookmark, pool, seen, results: found }
      });
    } catch (err) {
      return message.reply(`Error: ${err.message}`);
    }
  },

  onReply: async function ({ api, event, Reply, message }) {
    if (event.senderID !== Reply.author) return;
    const text = (event.body || "").trim().toLowerCase();

    if (text === "next") {
      if (!Reply.bookmark && !(Reply.pool || []).length) return message.reply("No more results.");
      try {
        const seen = Reply.seen instanceof Set ? Reply.seen : new Set(Reply.seen || []);
        const { found, bookmark, pool } = await searchMore(Reply.searchQuery, Reply.mode, Reply.num, Reply.bookmark, seen, Reply.pool || []);
        if (!found.length) return message.reply("No more results.");
        global.GoatBot.onReply.delete(Reply.messageID);
        try { api.unsendMessage(Reply.messageID); } catch {}
        await sendList({
          api, message, event,
          state: {
            query: Reply.query, searchQuery: Reply.searchQuery, mode: Reply.mode,
            num: Reply.num, page: (Reply.page || 1) + 1, bookmark, pool, seen, results: found
          }
        });
      } catch (err) {
        return message.reply(`Error: ${err.message}`);
      }
      return;
    }

    const choice = parseInt(text, 10);
    const item = Reply.results[choice - 1];
    if (!choice || !item) {
      return message.reply(`Reply with a number (1-${Reply.results.length}) or "next".`);
    }
    let attachment;
    try {
      attachment = item.type === "video"
        ? await downloadVideo(item.download_url, item.id)
        : await fetchAttachment(item.download_url, `${item.id}.${item.type === "gif" ? "gif" : "jpg"}`);
    } catch (err) {
      const why = err.reason || err.message || "unknown";
      return message.reply(`Failed to download ${item.type} ${choice} (${why}). Try again or pick another.`);
    }
    try {
      await message.reply({ attachment });
    } catch {
      return message.reply(`Downloaded ${item.type} ${choice}, but sending failed. Try again.`);
    }
  }
};
