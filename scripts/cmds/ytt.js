const axios = require("axios");
const fs = require("fs");
const path = require("path");
const { Transform } = require("stream");
const { pipeline } = require("stream/promises");
const { execFile } = require("child_process");
const os = require("os");

/* ══════════════════════════════════════════════════════════════
   ⚙️ সেটিংস
   ══════════════════════════════════════════════════════════════ */
// তোমার YouTube Music API (Render এ চলছে)। Railway Variables এ MUSIC_API দিয়ে বদলানো যায়
const API = (process.env.MUSIC_API || "https://jabed-all-server-production.up.railway.app/apps/music").replace(/\/+$/, "");

const MAX_SIZE = 25 * 1024 * 1024;       // Messenger এ পাঠানোর সীমা ~২৫MB
const MAX_RESULTS = 8;                   // কয়টা ফলাফল দেখাবে
const SEARCH_TIMEOUT = 120000;           // Render ঘুমিয়ে থাকলে জাগতে সময় লাগে
const INFO_TIMEOUT = 15000;              // একটা ভিডিওর তথ্য আনার সর্বোচ্চ সময়
const THUMB_TIMEOUT = 8000;              // একটা থাম্বনেইল নামানোর সর্বোচ্চ সময়
const DOWNLOAD_TIMEOUT = 180000;         // ভিডিও নামানোর সর্বোচ্চ সময়
const REPLY_EXPIRE = 3 * 60 * 1000;      // search result ৩ মিনিট পর নিজে unsend হবে
const CACHE = path.join(__dirname, "cache");

/* ══════════════════════════════════════════════════════════════
   🔧 সাহায্যকারী ফাংশন
   ══════════════════════════════════════════════════════════════ */
function ensureCache() {
	fs.mkdirSync(CACHE, { recursive: true });
}

function parseDuration(value) {
	if (value && typeof value === "object") {
		if (Number.isFinite(Number(value.seconds))) return Number(value.seconds);
		value = value.timestamp || value.duration || "";
	}

	if (typeof value === "number") return value > 100000 ? Math.round(value / 1000) : value; // মিলিসেকেন্ড হলে সেকেন্ডে
	if (!value) return 0;

	if (/^\d+(\.\d+)?$/.test(String(value))) return Number(value);

	const parts = String(value).split(":").map(Number);
	if (parts.some(Number.isNaN)) return 0;

	return parts.reduce((total, part) => total * 60 + part, 0);
}

function formatDuration(value, secondsValue) {
	const seconds = Number(secondsValue) || parseDuration(value);

	if (seconds > 0) {
		const total = Math.floor(seconds);
		const hours = Math.floor(total / 3600);
		const minutes = Math.floor((total % 3600) / 60);
		const secs = total % 60;

		return hours > 0
			? `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
			: `${minutes}:${String(secs).padStart(2, "0")}`;
	}

	return typeof value === "string" && value.trim() ? value.trim() : "তথ্য নেই";
}

function formatPublished(value) {
	if (!value) return "তথ্য পাওয়া যায়নি";

	const textValue = String(value).trim();

	if (/\b(ago|yesterday|today|hour|day|week|month|year)\b/i.test(textValue)) {
		return textValue;
	}

	let date = null;

	if (/^\d{8}$/.test(textValue)) {
		date = new Date(Date.UTC(
			Number(textValue.slice(0, 4)),
			Number(textValue.slice(4, 6)) - 1,
			Number(textValue.slice(6, 8))
		));
	} else {
		const parsed = new Date(textValue);
		if (!Number.isNaN(parsed.getTime())) date = parsed;
	}

	if (!date || Number.isNaN(date.getTime())) return textValue;

	const days = Math.max(0, Math.floor((Date.now() - date.getTime()) / 86400000));

	if (days < 1) return "আজ প্রকাশিত";
	if (days === 1) return "১ দিন আগে";
	if (days < 30) return `${days} দিন আগে`;

	const months = Math.floor(days / 30);
	if (months < 12) return `${months} মাস আগে`;

	const years = Math.floor(days / 365);
	const remainingMonths = Math.floor((days % 365) / 30);

	return remainingMonths > 0
		? `${years} বছর ${remainingMonths} মাস আগে`
		: `${years} বছর আগে`;
}

function getResults(data) {
	const results =
		(data && data.results) ||
		(data && data.videos) ||
		(data && data.data && data.data.results) ||
		(data && data.data && data.data.videos) ||
		[];

	return Array.isArray(results) ? results : [];
}

// একসাথে কয়েকটা কাজ চালানো (ক্রমে নয়, তাই দ্রুত)। ফলাফল আগের ক্রমেই থাকে
async function mapLimit(items, limit, fn) {
	const out = new Array(items.length);
	let next = 0;
	const worker = async () => {
		while (next < items.length) {
			const i = next++;
			out[i] = await fn(items[i], i);
		}
	};
	await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
	return out;
}

async function getInfo(videoId) {
	const response = await axios.get(`${API}/api/info`, {
		params: { v: videoId },
		timeout: INFO_TIMEOUT
	});

	return (
		(response.data && response.data.video) ||
		(response.data && response.data.data && response.data.data.video) ||
		(response.data && response.data.data) ||
		{}
	);
}

async function enrichVideo(item) {
	const videoId = item.videoId || item.id;
	const video = {
		title: item.title || "Unknown title",
		videoId,
		thumbnail: item.thumbnail || item.thumbnailUrl || (videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : ""),
		url: item.url || "",
		duration: item.duration || item.timestamp || null,
		seconds: Number(item.seconds || 0),
		ago: item.ago || item.published || item.uploadDate || null
	};

	if (!video.duration || !video.seconds || !video.ago) {
		try {
			const info = await getInfo(videoId);

			video.title = info.title || video.title;
			video.duration = video.duration || info.duration || info.duration_string || info.timestamp || null;
			video.seconds =
				video.seconds ||
				Number(info.seconds || 0) ||
				Number(info.durationSeconds || 0) ||
				parseDuration(info.duration);
			video.ago = video.ago || info.ago || info.published || info.upload_date || info.release_date || null;
			video.thumbnail = info.thumbnail || info.thumbnailUrl || video.thumbnail;
		} catch (error) {
			console.log("[ytt] Info error:", error.message);
		}
	}

	video.durationText = formatDuration(video.duration, video.seconds);
	video.publishedText = formatPublished(video.ago);

	return video;
}

async function downloadThumb(url, file) {
	const image = await axios.get(url, {
		responseType: "arraybuffer",
		timeout: THUMB_TIMEOUT,
		maxContentLength: 3 * 1024 * 1024,
		headers: { "User-Agent": "Mozilla/5.0" }
	});
	const buf = Buffer.from(image.data);
	if (!buf.length) throw new Error("empty thumbnail");
	fs.writeFileSync(file, buf);
}

function tooLargeError() {
	const e = new Error("ভিডিও ২৫ MB-এর বেশি, Messenger এ পাঠানো যায় না।");
	e.code = "TOO_LARGE";
	return e;
}

function fileSizeGuard(maxBytes) {
	let received = 0;
	return new Transform({
		transform(chunk, _enc, cb) {
			received += chunk.length;
			if (received > maxBytes) return cb(tooLargeError());
			cb(null, chunk);
		}
	});
}

function readStreamText(stream, limit) {
	return new Promise((resolve, reject) => {
		const chunks = [];
		let size = 0;
		stream.on("data", c => {
			size += c.length;
			if (size <= limit) chunks.push(c);
		});
		stream.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
		stream.on("error", reject);
	});
}

function videoExt(ct) {
	const t = String(ct || "").toLowerCase();
	if (t.includes("webm")) return "webm";
	if (t.includes("matroska") || t.includes("mkv")) return "mkv";
	return "mp4";
}

// স্ট্রিম থেকে ফাইলে সেভ (আকারের সীমা সহ)
async function saveStream(res, base) {
	const declared = Number(res.headers["content-length"] || 0);
	if (declared > MAX_SIZE) {
		res.data.destroy();
		throw tooLargeError();
	}
	const file = `${base}.${videoExt(res.headers["content-type"])}`;
	await pipeline(res.data, fileSizeGuard(MAX_SIZE), fs.createWriteStream(file));
	if (!fs.existsSync(file) || fs.statSync(file).size === 0) throw new Error("ভিডিও ফাইল খালি।");
	return file;
}

// API থেকে ভিডিও নামানো, ফাইলের পথ ফেরত দেয়
async function downloadVideo(videoId, base) {
	const ctrl = new AbortController();
	const timer = setTimeout(() => ctrl.abort(), DOWNLOAD_TIMEOUT);
	try {
		const res = await axios.get(`${API}/api/stream`, {
			params: { v: videoId, type: "video" },
			responseType: "stream",
			timeout: SEARCH_TIMEOUT,
			signal: ctrl.signal,
			validateStatus: () => true,
			headers: { Accept: "*/*" }
		});

		const ct = String(res.headers["content-type"] || "");

		// এরর বা ডাউনলোড লিংক (JSON/লেখা) এলে
		if (res.status >= 400 || /json|text|html/i.test(ct)) {
			const text = await readStreamText(res.data, 200000);
			let j = null;
			try { j = JSON.parse(text); } catch (_) { }
			const link = res.status < 400 && j && (j.url || j.videoUrl || j.downloadUrl || j.download_url || j.link);
			if (typeof link === "string" && /^https:\/\//i.test(link)) {
				const r2 = await axios.get(link, {
					responseType: "stream",
					timeout: SEARCH_TIMEOUT,
					signal: ctrl.signal,
					maxRedirects: 3,
					headers: { "User-Agent": "Mozilla/5.0" }
				});
				return await saveStream(r2, base);
			}
			const msg = (j && (j.error || j.message)) || text.replace(/\s+/g, " ").slice(0, 150) || `HTTP ${res.status}`;
			throw new Error(`API ভিডিও পাঠাতে পারেনি: ${msg}`);
		}

		return await saveStream(res, base);
	} finally {
		clearTimeout(timer);
	}
}

// ffmpeg দিয়ে mp4 বানানো (webm হলে)। সফল হলে true, ffmpeg না থাকলে false
function toMp4(input, output) {
	return new Promise(resolve => {
		execFile(
			"ffmpeg",
			["-y", "-i", input, "-c:v", "libx264", "-preset", "veryfast", "-c:a", "aac", "-movflags", "+faststart", output],
			{ timeout: 150000 },
			err => resolve(!err && fs.existsSync(output) && fs.statSync(output).size > 0)
		);
	});
}

// ফাইল পাঠানোর স্ট্রিমে এরর এলে (যেমন ফাইল আগে মুছে গেলে) বট যেন ক্র্যাশ না করে
function safeStream(file) {
	const s = fs.createReadStream(file);
	s.on("error", () => { });
	return s;
}

function removeFiles(files) {
	for (const f of files) {
		try { if (f && fs.existsSync(f)) fs.unlinkSync(f); } catch (_) { }
	}
}

function removeByPrefix(base) {
	try {
		const prefix = path.basename(base);
		for (const f of fs.readdirSync(CACHE)) {
			if (f.startsWith(prefix)) fs.unlink(path.join(CACHE, f), () => { });
		}
	} catch (_) { }
}

// বাংলা অঙ্ক (১২৩) কে ইংরেজি অঙ্কে (123)
function normalizeDigits(str) {
	return String(str || "").replace(/[০-৯]/g, d => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
}

function react(api, emoji, messageID) {
	try { api.setMessageReaction(emoji, messageID, () => { }, true); } catch (_) { }
}


const FONT = '"YttFont", "BanglaFont", sans-serif';
let fontReady = null;

function loadCanvas() {
	try {
		const c = require("@napi-rs/canvas");
		return { createCanvas: c.createCanvas, loadImage: c.loadImage, mod: c, napi: true };
	} catch (_) {}
	try {
		const c = require("canvas");
		return { createCanvas: c.createCanvas, loadImage: c.loadImage, mod: c, napi: false };
	} catch (_) {}
	return null;
}

function registerOne(lib, file, weight) {
	try {
		if (lib.napi && lib.mod.GlobalFonts) return !!lib.mod.GlobalFonts.registerFromPath(file, "YttFont");
		if (lib.mod.registerFont) { lib.mod.registerFont(file, { family: "YttFont", weight }); return true; }
	} catch (_) {}
	return false;
}

async function ensureFont(lib) {
	if (fontReady) return fontReady;
	fontReady = (async () => {
		const dirs = [
			path.join(__dirname, "assets", "font"),
			path.join(process.cwd(), "scripts", "cmds", "assets", "font"),
			path.join(os.tmpdir(), "ytt-fonts")
		];
		const names = ["NotoSans-Bold.ttf", "NotoSansBengali-Bold.ttf", "BanglaFont.ttf", "NotoSans-Regular.ttf", "NotoSansBengali-Regular.ttf", "BeVietnamPro-Bold.ttf"];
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
		try { fs.mkdirSync(dir, { recursive: true }); } catch (_) {}
		const urls = [
			["NotoSans-Bold.ttf", "https://raw.githubusercontent.com/notofonts/notofonts.github.io/main/fonts/NotoSans/hinted/ttf/NotoSans-Bold.ttf"],
			["NotoSans-Regular.ttf", "https://raw.githubusercontent.com/notofonts/notofonts.github.io/main/fonts/NotoSans/hinted/ttf/NotoSans-Regular.ttf"],
			["NotoSansBengali-Bold.ttf", "https://raw.githubusercontent.com/notofonts/notofonts.github.io/main/fonts/NotoSansBengali/hinted/ttf/NotoSansBengali-Bold.ttf"],
			["NotoSansBengali-Regular.ttf", "https://raw.githubusercontent.com/notofonts/notofonts.github.io/main/fonts/NotoSansBengali/hinted/ttf/NotoSansBengali-Regular.ttf"]
		];
		for (const [name, url] of urls) {
			try {
				const res = await axios.get(url, { responseType: "arraybuffer", timeout: 30000 });
				const buf = Buffer.from(res.data);
				if (buf.length < 10000) continue;
				const file = path.join(dir, name);
				fs.writeFileSync(file, buf);
				ok = registerOne(lib, file, /bold/i.test(name) ? "bold" : "normal") || ok;
			} catch (_) {}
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

function wrapText(ctx, text, maxWidth, maxLines) {
	const words = String(text || "").replace(/\s+/g, " ").trim().split(" ");
	const lines = [];
	let line = "";
	for (const word of words) {
		const test = line ? line + " " + word : word;
		if (ctx.measureText(test).width > maxWidth && line) {
			lines.push(line);
			line = word;
			if (lines.length >= maxLines) break;
		} else line = test;
	}
	if (lines.length < maxLines && line) lines.push(line);
	if (lines.length === maxLines) {
		let last = lines[maxLines - 1];
		while (last.length > 3 && ctx.measureText(last + "...").width > maxWidth) last = last.slice(0, -1);
		const joined = lines.join(" ");
		if (joined.length < String(text || "").trim().length) lines[maxLines - 1] = last + "...";
	}
	return lines;
}

async function makeCollage(results, thumbs, query, isShort, outFile) {
	const lib = loadCanvas();
	if (!lib) return null;
	await ensureFont(lib);
	const W = 1080;
	const headerH = 120;
	const rowH = 168;
	const H = headerH + results.length * rowH + 24;
	const canvas = lib.createCanvas(W, H);
	const ctx = canvas.getContext("2d");
	const grad = ctx.createLinearGradient(0, 0, W, H);
	grad.addColorStop(0, "#12071f");
	grad.addColorStop(0.55, "#1d0b33");
	grad.addColorStop(1, "#0b1226");
	ctx.fillStyle = grad;
	ctx.fillRect(0, 0, W, H);
	ctx.fillStyle = "#ff2d55";
	rr(ctx, 36, 34, 64, 52, 14); ctx.fill();
	ctx.fillStyle = "#ffffff";
	ctx.font = "bold 30px " + FONT;
	ctx.textAlign = "center"; ctx.textBaseline = "middle";
	ctx.fillText("▶", 68, 61);
	ctx.textAlign = "left";
	ctx.font = "bold 40px " + FONT;
	ctx.fillText(isShort ? "YOUTUBE SHORTS" : "YOUTUBE SEARCH", 120, 52);
	ctx.font = "26px " + FONT;
	ctx.fillStyle = "#cdbcf5";
	const q = wrapText(ctx, query, W - 160, 1)[0] || query;
	ctx.fillText(q, 120, 94);

	for (let i = 0; i < results.length; i++) {
		const item = results[i];
		const y = headerH + i * rowH + 10;
		ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.055)" : "rgba(255,255,255,0.10)";
		rr(ctx, 28, y, W - 56, rowH - 16, 22); ctx.fill();
		ctx.strokeStyle = "rgba(255,255,255,0.14)";
		ctx.lineWidth = 2; ctx.stroke();

		ctx.fillStyle = "#ff2d55";
		ctx.beginPath(); ctx.arc(82, y + 76, 34, 0, Math.PI * 2); ctx.fill();
		ctx.fillStyle = "#ffffff";
		ctx.font = "bold 36px " + FONT;
		ctx.textAlign = "center";
		ctx.fillText(String(i + 1), 82, y + 78);
		ctx.textAlign = "left";

		const tx = 138, ty = y + 14, tw = 224, th = 126;
		ctx.save();
		rr(ctx, tx, ty, tw, th, 16); ctx.clip();
		ctx.fillStyle = "#2a1b45"; ctx.fillRect(tx, ty, tw, th);
		if (thumbs[i]) {
			try {
				const img = await lib.loadImage(thumbs[i]);
				const scale = Math.max(tw / img.width, th / img.height);
				const dw = img.width * scale, dh = img.height * scale;
				ctx.drawImage(img, tx + (tw - dw) / 2, ty + (th - dh) / 2, dw, dh);
			} catch (_) {}
		}
		ctx.restore();

		const textX = 386;
		ctx.fillStyle = "#ffffff";
		ctx.font = "bold 31px " + FONT;
		const titleLines = wrapText(ctx, item.title, W - textX - 48, 2);
		titleLines.forEach((line, j) => ctx.fillText(line, textX, y + 42 + j * 38));
		ctx.font = "25px " + FONT;
		ctx.fillStyle = "#d8c9ff";
		ctx.fillText("⏱ " + item.durationText + "    📅 " + item.publishedText, textX, y + 128);
	}
	const buf = typeof canvas.toBuffer === "function" ? canvas.toBuffer("image/png") : Buffer.from(await canvas.encode("png"));
	fs.writeFileSync(outFile, buf);
	return outFile;
}


const lastSearch = new Map();

function unsend(api, messageID) {
	try { if (api && api.unsendMessage && messageID) api.unsendMessage(messageID); } catch (_) { }
}

async function sendResultsPage({ api, message, event, allRaw, page, isShort, query, author, previousState }) {
	const totalPages = Math.max(1, Math.ceil(allRaw.length / MAX_RESULTS));
	const candidates = allRaw.slice(page * MAX_RESULTS, page * MAX_RESULTS + MAX_RESULTS);
	const results = (await mapLimit(candidates, 4, enrichVideo)).filter(v => v && v.videoId);
	ensureCache();
	const stamp = Date.now();
	const thumbs = await mapLimit(results, 4, async (item, i) => {
		if (!item.thumbnail) return null;
		const file = path.join(CACHE, `ytt_${stamp}_${i}.jpg`);
		try { await downloadThumb(item.thumbnail, file); return file; }
		catch (_) { removeFiles([file]); return null; }
	});
	const imageFiles = thumbs.filter(Boolean);
	const lines = [];
	lines.push(isShort ? "🎬 YOUTUBE SHORTS SEARCH" : "🎬 YOUTUBE VIDEO SEARCH");
	lines.push(`\n🔎 Search: ${query}  •  Page ${page + 1}/${totalPages}\n`);
	results.forEach((item, i) => {
		lines.push(`${i + 1}. ${item.title}\n   ⏱ Duration: ${item.durationText}\n   📅 Published: ${item.publishedText}\n`);
	});
	lines.push("━━━━━━━━━━━━━━━━━━\n👉 পছন্দের ভিডিওর সিরিয়াল নম্বর দিয়ে Reply দিন।" +
		(page + 1 < totalPages ? "\n👉 পরের ফলাফলের জন্য Reply দিন: Next" : "") +
		"\n⏳ এই ফলাফল ৩ মিনিট পর নিজে মুছে যাবে।");
	const body = lines.join("\n");
	let collageFile = null;
	try { collageFile = await makeCollage(results, thumbs, query, isShort, path.join(CACHE, `ytt_collage_${stamp}.png`)); } catch (_) { }
	const sentIDs = [];
	let sent = null;
	try { sent = await message.reply(body); } catch (_) { }
	if (sent && sent.messageID) sentIDs.push(sent.messageID);
	const attachment = collageFile ? safeStream(collageFile) : (imageFiles.length ? imageFiles.map(safeStream) : null);
	if (attachment) {
		try {
			const sentImage = await message.reply({ attachment });
			if (sentImage && sentImage.messageID) sentIDs.push(sentImage.messageID);
		} catch (_) { }
	}
	removeFiles(imageFiles);
	if (collageFile) removeFiles([collageFile]);
	if (!sentIDs.length) return null;
	const primaryID = sentIDs[0];
	if (previousState) {
		if (previousState.timer) clearTimeout(previousState.timer);
		for (const id of previousState.messageIDs || [previousState.messageID]) {
			if (id && !sentIDs.includes(id)) {
				global.GoatBot.onReply.delete(id);
				unsend(api, id);
			}
		}
	}
	const state = {
		commandName: "ytt",
		messageID: primaryID,
		messageIDs: sentIDs,
		author,
		results,
		allRaw,
		page,
		totalPages,
		isShort,
		query,
		threadID: event.threadID,
		timer: null
	};
	state.timer = setTimeout(() => {
		for (const id of sentIDs) {
			global.GoatBot.onReply.delete(id);
			unsend(api, id);
		}
		const key = String(event.threadID) + ":" + String(author);
		const last = lastSearch.get(key);
		if (last && last.messageID === primaryID) lastSearch.delete(key);
	}, REPLY_EXPIRE);
	if (state.timer.unref) state.timer.unref();
	for (const id of sentIDs) global.GoatBot.onReply.set(id, state);
	lastSearch.set(String(event.threadID) + ":" + String(author), state);
	return state;
}

/* ══════════════════════════════════════════════════════════════
   🚀 COMMAND
   ══════════════════════════════════════════════════════════════ */
module.exports = {
	config: {
		name: "ytt",
		aliases: [],
		version: "3.5.0",
		author: "JABED VAO",
		countDown: 10,
		role: 0,

		description: {
			en: "Search YouTube videos and Shorts",
			bn: "YouTube ভিডিও ও Shorts সার্চ এবং ডাউনলোড"
		},

		category: "media",

		guide: {
			en: "{pn} <video name>\n{pn} -s <shorts name>\nReply Next for more results",
			bn: "{pn} <ভিডিওর নাম>\n{pn} -s <Shorts ভিডিওর নাম>"
		}
	},

	/* ─── সার্চ করে তালিকা দেখানো ─── */
	onStart: async function ({ api, message, args, event }) {
		let imageFiles = [];

		try {
			// -s থাকলে Shorts
			let isShort = false;
			const words = [];
			for (const a of args) {
				if (/^-s$/i.test(a)) isShort = true;
				else words.push(a);
			}
			const query = words.join(" ").trim();

			if (!query) {
				return message.reply(
					isShort
						? "❌ সার্চ করার জন্য ভিডিওর নাম দিন।"
						: "❌ ভিডিওর নাম লিখুন!\n\n" +
						"সাধারণ ভিডিও: ytt Believer\n" +
						"Shorts: ytt -s Believer"
				);
			}

			if (/^(next|নেক্সট)$/i.test(query)) {
				const last = lastSearch.get(String(event.threadID) + ":" + String(event.senderID));
				if (!last) return message.reply("❌ আগের কোনো সার্চ নেই। আগে সার্চ করুন।");
				if (last.page + 1 >= last.totalPages) return message.reply("❌ আর কোনো ফলাফল নেই।");
				react(api, "🔎", event.messageID);
				await sendResultsPage({ api, message, event, allRaw: last.allRaw, page: last.page + 1, isShort: last.isShort, query: last.query, author: event.senderID, previousState: last });
				react(api, "✅", event.messageID);
				return;
			}

			ensureCache();
			react(api, "🔎", event.messageID);

			// ভিডিও আর Shorts এর আলাদা API রুট
			const endpoint = isShort ? "/api/shorts" : "/api/search";

			const search = await axios.get(`${API}${endpoint}`, {
				params: { q: query, limit: 30 },
				timeout: SEARCH_TIMEOUT
			});

			const rawResults = getResults(search.data);

			// ID আছে এমন ফলাফল, ডুপ্লিকেট ছাড়া, প্রথম MAX_RESULTS টা
			const seen = new Set();
			const candidates = [];
			for (const item of rawResults) {
				const id = item && (item.videoId || item.id);
				if (!id || seen.has(id)) continue;
				seen.add(id);
				candidates.push(item);
			}

			if (!candidates.length) {
				react(api, "❎", event.messageID);
				return message.reply(
					isShort ? "❌ কোনো Shorts ভিডিও পাওয়া যায়নি।" : "❌ কোনো ভিডিও পাওয়া যায়নি।"
				);
			}

			await sendResultsPage({ api, message, event, allRaw: candidates, page: 0, isShort, query, author: event.senderID });
			react(api, "✅", event.messageID);

		} catch (error) {
			console.error("[ytt] Search error:", error.stack || error);
			removeFiles(imageFiles);
			react(api, "❎", event.messageID);

			return message.reply(`❌ সার্চ করতে সমস্যা হয়েছে:\n${error.message}`);
		}
	},

	/* ─── নম্বর বাছাই করলে ভিডিও পাঠানো ─── */
	onReply: async function ({ api, event, message, Reply }) {
		if (Reply && Reply.type === "videoLink") {
			if (String(event.senderID) !== String(Reply.author)) {
				return message.reply("❌ এই ভিডিওটি অন্য একজনের।");
			}
			if (/^(link|লিংক)$/i.test(String(event.body || "").trim())) {
				return message.reply(Reply.videoUrl);
			}
			return;
		}

		if (!Reply || !Array.isArray(Reply.results)) return;

		if (String(event.senderID) !== String(Reply.author)) {
			return message.reply("❌ এই সার্চটি অন্য একজনের।");
		}

		const rawChoice = String(event.body || "").trim();
		if (/^(next|নেক্সট)$/i.test(rawChoice)) {
			if (!Reply.allRaw || Reply.page + 1 >= Reply.totalPages)
				return message.reply("❌ আর কোনো ফলাফল নেই।");
			react(api, "🔎", event.messageID);
			await sendResultsPage({ api, message, event, allRaw: Reply.allRaw, page: Reply.page + 1, isShort: Reply.isShort, query: Reply.query, author: Reply.author, previousState: Reply });
			react(api, "✅", event.messageID);
			return;
		}

		const choice = normalizeDigits(event.body).trim();
		const max = Reply.results.length;

		if (!/^\d{1,2}$/.test(choice) || Number(choice) < 1 || Number(choice) > max) {
			return message.reply(`❌ ১ থেকে ${max} এর মধ্যে একটি সিরিয়াল নম্বর দিন, অথবা Next লিখুন।`);
		}

		const selected = Reply.results[Number(choice) - 1];
		if (!selected) {
			return message.reply("❌ এই সিরিয়াল নম্বরে কোনো ভিডিও নেই।");
		}

		ensureCache();
		const base = path.join(CACHE, `ytt_video_${event.senderID}_${Date.now()}`);
		let downloadingID = null;

		try {
			react(api, "⏳", event.messageID);

			const downloading = await message.reply(`⏳ ভিডিও ডাউনলোড হচ্ছে...\n\n🎬 ${selected.title}`);
			if (downloading && downloading.messageID) downloadingID = downloading.messageID;

			let file = await downloadVideo(selected.videoId, base);

			if (!file.endsWith(".mp4")) {
				const out = `${base}_c.mp4`;
				if (await toMp4(file, out)) file = out;
			}
			if (fs.statSync(file).size > MAX_SIZE) throw tooLargeError();

			const videoUrl = selected.url || (Reply.isShort
				? `https://www.youtube.com/shorts/${selected.videoId}`
				: `https://www.youtube.com/watch?v=${selected.videoId}`);

			const sentVideo = await message.reply({
				body:
					`🎬 ${selected.title}\n\n` +
					`⏱ Duration: ${selected.durationText}\n` +
					`📅 Published: ${selected.publishedText}\n` +
					`📺 YouTube ${Reply.isShort ? "Shorts" : "Video"}`,
				attachment: safeStream(file)
			});

			if (sentVideo && sentVideo.messageID) {
				global.GoatBot.onReply.set(sentVideo.messageID, {
					commandName: "ytt",
					type: "videoLink",
					messageID: sentVideo.messageID,
					author: Reply.author,
					videoUrl
				});
			}

			if (downloadingID) unsend(api, downloadingID);
			react(api, "✅", event.messageID);

		} catch (error) {
			console.error("[ytt] Download error:", error.stack || error);
			if (downloadingID) unsend(api, downloadingID);
			react(api, "❎", event.messageID);

			const timedOut = error && (error.code === "ECONNABORTED" || error.code === "ERR_CANCELED");
			return message.reply(
				`❌ ভিডিও ডাউনলোড ব্যর্থ!\n${timedOut ? "সময় শেষ হয়ে গেছে, আবার চেষ্টা করুন।" : error.message}`
			);
		} finally {
			removeByPrefix(base);
		}
	}
};
