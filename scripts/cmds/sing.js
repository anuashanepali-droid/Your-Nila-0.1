const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { Transform } = require("stream");
const { pipeline } = require("stream/promises");
const { execFile } = require("child_process");

// ফলব্যাক সার্চের জন্য (package.json এ আগে থেকেই আছে)
let yts = null;
try { yts = require("yt-search"); } catch (_) { }

/* ══════════════════════════════════════════════════════════════
   ⚙️ সেটিংস
   ══════════════════════════════════════════════════════════════ */
// তোমার YouTube Music API (Render এ চলছে)। Railway Variables এ MUSIC_API দিয়ে বদলানো যায়
const API_BASE = (process.env.MUSIC_API || "https://jabed-youtube-music-api-2.onrender.com").replace(/\/+$/, "");

const REACT = { loading: "🐤", success: "🪶", error: "❌" };

const MAX_FILE_SIZE = 25 * 1024 * 1024;   // Messenger এ পাঠানোর সীমা ~২৫MB
const MAX_SECONDS = 15 * 60;              // ১৫ মিনিটের বেশি লম্বা ভিডিওকে পিছনে রাখা হয়
const API_TIMEOUT = 120000;               // Render ঘুমিয়ে থাকলে জাগতে সময় লাগে
const DOWNLOAD_TIMEOUT = 180000;          // একটা ফাইল নামানোর সর্বোচ্চ সময়
const MAX_TRIES = 2;                      // একটা ফেল করলে পরের কাছের ফলাফল (সর্বোচ্চ কয়টা)
const CACHE_DIR = path.join(__dirname, "cache");

const YT_URL = /^(?:https?:\/\/)?(?:m\.|www\.)?(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))((\w|-){11})(?:\S+)?$/;

/* ══════════════════════════════════════════════════════════════
   🔧 সাহায্যকারী ফাংশন
   ══════════════════════════════════════════════════════════════ */
function toSeconds(d) {
	if (d == null || d === "") return 0;
	if (typeof d === "object") return toSeconds(d.seconds ?? d.timestamp ?? d.text);
	if (typeof d === "number") return d > 100000 ? Math.round(d / 1000) : d; // মিলিসেকেন্ড হলে সেকেন্ডে
	const s = String(d).trim();
	if (/^\d+$/.test(s)) return toSeconds(Number(s));
	if (/^\d+(:\d+){1,2}$/.test(s)) return s.split(":").map(Number).reduce((a, x) => a * 60 + x, 0);
	const iso = s.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?$/i);
	if (iso && (iso[1] || iso[2] || iso[3])) {
		return Number(iso[1] || 0) * 3600 + Number(iso[2] || 0) * 60 + Math.round(Number(iso[3] || 0));
	}
	return 0;
}

function idFromUrl(u) {
	const m = String(u || "").match(/(?:v=|youtu\.be\/|\/shorts\/|\/embed\/)([\w-]{11})/);
	return m ? m[1] : null;
}

// API এর উত্তরের ধরন যেমনই হোক, তালিকা বের করে আনা
function extractItems(data) {
	let arr = Array.isArray(data)
		? data
		: (data && (data.results || data.items || data.videos || data.data || data.result || data.songs)) || [];
	if (!Array.isArray(arr)) arr = [];
	return arr
		.map(x => {
			if (!x || typeof x !== "object") return null;
			const id = x.id || x.videoId || x.video_id || idFromUrl(x.url || x.link || x.webpage_url);
			const authorRaw = x.author || x.channel || x.uploader || x.artist || "";
			const rawDur = x.seconds ?? x.duration ?? x.lengthSeconds ?? x.duration_seconds ??
				x.durationSeconds ?? x.duration_string ?? x.timestamp ?? x.durationMs ?? x.duration_ms;
			return {
				id,
				title: x.title || x.name || "",
				author: typeof authorRaw === "object" ? (authorRaw.name || "") : String(authorRaw),
				seconds: toSeconds(rawDur)
			};
		})
		.filter(x => x && x.id && /^[\w-]{11}$/.test(String(x.id)));
}

async function apiSearch(query) {
	const res = await axios.get(`${API_BASE}/api/search`, {
		params: { q: query },
		timeout: API_TIMEOUT,
		validateStatus: () => true
	});
	return extractItems(res.data);
}

// API তে না পেলে সরাসরি YouTube সার্চ (গান/ভিডিও পরে API দিয়েই আসবে)
async function fallbackSearch(query) {
	if (!yts) return [];
	const r = await yts(query);
	return (r.videos || [])
		.filter(v => v && v.videoId)
		.map(v => ({
			id: v.videoId,
			title: v.title || "",
			author: (v.author && v.author.name) || "",
			seconds: Number(v.seconds) || toSeconds(v.timestamp)
		}));
}

// সার্চের ফলাফল থেকে সেরা কয়েকটা বাছাই (আসল গান আগে, কভার/রিমিক্স পিছনে)
function rankResults(items, query, type) {
	const short = items.filter(v => v.seconds > 0 && v.seconds <= MAX_SECONDS);
	const pool = short.length ? short : items;
	const q = String(query).toLowerCase().trim();
	const t = v => String(v.title || "").toLowerCase();
	const has = v => t(v).includes(q);
	const noisy = v => /\b(cover|remix|slowed|reverb|sped up|nightcore|live|reaction|karaoke|instrumental|8d)\b/.test(t(v));
	const lyricOrAudio = v => /\b(lyric|lyrics|audio)\b/.test(t(v));
	const official = v => /official/.test(t(v));

	const tiers = type === "video"
		? [
			v => has(v) && official(v) && !lyricOrAudio(v) && !noisy(v),
			v => has(v) && !lyricOrAudio(v) && !noisy(v),
			v => has(v) && !noisy(v),
			v => has(v)
		]
		: [
			v => has(v) && official(v) && !noisy(v),
			v => has(v) && !noisy(v),
			v => has(v)
		];

	const ordered = [];
	const seen = new Set();
	const add = v => { if (!seen.has(v.id)) { seen.add(v.id); ordered.push(v); } };
	for (const tier of tiers) pool.filter(tier).forEach(add);
	pool.forEach(add);
	return ordered;
}

function extFromType(ct, kind) {
	const t = String(ct || "").toLowerCase();
	if (kind === "video") {
		if (t.includes("webm")) return "webm";
		if (t.includes("matroska") || t.includes("mkv")) return "mkv";
		return "mp4";
	}
	if (t.includes("mpeg") || t.includes("mp3")) return "mp3";
	if (t.includes("mp4") || t.includes("m4a") || t.includes("aac")) return "m4a";
	if (t.includes("webm")) return "webm";
	if (t.includes("ogg") || t.includes("opus")) return "ogg";
	if (t.includes("wav")) return "wav";
	return "m4a";
}

function tooLargeError(what) {
	const e = new Error(`${what} ২৫MB এর বেশি বড়, Messenger এ পাঠানো যায় না`);
	e.code = "TOO_LARGE";
	return e;
}

function fileSizeGuard(maxBytes, what) {
	let received = 0;
	return new Transform({
		transform(chunk, _enc, cb) {
			received += chunk.length;
			if (received > maxBytes) return cb(tooLargeError(what));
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

// স্ট্রিম থেকে ফাইলে সেভ করা (আকারের সীমা সহ)
async function saveStream(res, kind, base) {
	const what = kind === "video" ? "ভিডিও" : "গান";
	const declared = Number(res.headers["content-length"] || 0);
	if (declared > MAX_FILE_SIZE) {
		res.data.destroy();
		throw tooLargeError(what);
	}
	const file = `${base}.${extFromType(res.headers["content-type"], kind)}`;
	await pipeline(res.data, fileSizeGuard(MAX_FILE_SIZE, what), fs.createWriteStream(file));
	if (!fs.existsSync(file) || fs.statSync(file).size === 0) throw new Error("API থেকে খালি ফাইল এসেছে");
	return file;
}

// API থেকে অডিও/ভিডিও নামিয়ে base নামে সেভ করে, ফাইলের পথ ফেরত দেয়
async function downloadFromApi(videoId, kind, base) {
	const ctrl = new AbortController();
	const timer = setTimeout(() => ctrl.abort(), DOWNLOAD_TIMEOUT);
	try {
		const res = await axios.get(`${API_BASE}/api/stream`, {
			params: { v: videoId, type: kind },
			responseType: "stream",
			timeout: API_TIMEOUT,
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
			const link = res.status < 400 && j &&
				(j.url || j.videoUrl || j.audioUrl || j.audio_url || j.downloadUrl || j.download_url || j.link);
			if (typeof link === "string" && /^https:\/\//i.test(link)) {
				const r2 = await axios.get(link, {
					responseType: "stream",
					timeout: API_TIMEOUT,
					signal: ctrl.signal,
					maxRedirects: 3,
					headers: { "User-Agent": "Mozilla/5.0" }
				});
				return await saveStream(r2, kind, base);
			}
			const msg = (j && (j.error || j.message)) || text.replace(/\s+/g, " ").slice(0, 150) || `HTTP ${res.status}`;
			throw new Error(`API: ${msg}`);
		}

		return await saveStream(res, kind, base);
	} finally {
		clearTimeout(timer);
	}
}

// ffmpeg দিয়ে রূপান্তর। সফল হলে true (ffmpeg না থাকলে false)
function runFfmpeg(args, output, timeout) {
	return new Promise(resolve => {
		execFile("ffmpeg", args, { timeout }, err =>
			resolve(!err && fs.existsSync(output) && fs.statSync(output).size > 0)
		);
	});
}

function cleanup(base) {
	try {
		const prefix = path.basename(base);
		for (const f of fs.readdirSync(CACHE_DIR)) {
			if (f.startsWith(prefix)) fs.unlink(path.join(CACHE_DIR, f), () => { });
		}
	} catch (_) { }
}

function react(api, emoji, messageID) {
	try { api.setMessageReaction(emoji, messageID, () => { }, true); } catch (_) { }
}

function sendMessageAsync(api, msgObj, threadID, messageID) {
	return new Promise((resolve, reject) => {
		api.sendMessage(msgObj, threadID, (err, info) => {
			if (err) return reject(err instanceof Error ? err : new Error(String(err.error || err.message || err)));
			resolve(info);
		}, messageID);
	});
}

function shorten(str, n) {
	str = String(str || "").replace(/\s+/g, " ").trim();
	return str.length > n ? str.slice(0, n - 1) + "…" : str;
}

/* ══════════════════════════════════════════════════════════════
   🚀 COMMAND
   ══════════════════════════════════════════════════════════════ */
module.exports = {
	config: {
		name: "sing",
		aliases: ["play"],
		version: "3.0.0",
		author: "JABED VAO",
		countDown: 10,
		role: 0,
		description: {
			en: "Find a song or video on YouTube and send it"
		},
		category: "media",
		guide: {
			en: "   {pn} <song name> → Audio"
				+ "\n   {pn} -v <name or YouTube link> → Video"
				+ "\n   Example:"
				+ "\n    {pn} pal pal"
				+ "\n    {pn} -v pal pal"
		}
	},

	onStart: async function ({ api, args, event, message }) {
		const { threadID, messageID, senderID } = event;

		/* ─── অডিও না ভিডিও ─── */
		let type = "audio";
		const words = [];
		for (const a of args) {
			if (/^-v$/i.test(a)) type = "video";
			else if (/^-a$/i.test(a)) type = "audio";
			else words.push(a);
		}
		if (words.length > 1 && /^video$/i.test(words[0])) { type = "video"; words.shift(); }
		else if (words.length > 1 && /^audio$/i.test(words[0])) { words.shift(); }

		const input = words.join(" ").trim();
		if (!input) {
			return message.reply(
				"📌 ব্যবহার:\n" +
				"sing <গানের নাম> → অডিও\n" +
				"sing -v <ভিডিওর নাম বা লিংক> → ভিডিও"
			);
		}

		react(api, REACT.loading, messageID);
		fs.ensureDirSync(CACHE_DIR);

		/* ─── কোন ভিডিও আনব ঠিক করা ─── */
		let candidates = [];
		const urlMatch = input.match(YT_URL);
		if (urlMatch) {
			candidates = [{ id: urlMatch[1], title: "" }];
		} else {
			let items = [];
			try { items = await apiSearch(input); } catch (err) {
				console.error("[sing] API সার্চ ফেল:", err && err.message);
			}
			if (!items.length) {
				try { items = await fallbackSearch(input); } catch (err) {
					console.error("[sing] ফলব্যাক সার্চ ফেল:", err && err.message);
				}
			}
			if (!items.length) {
				react(api, REACT.error, messageID);
				return api.sendMessage(`⭕ "${shorten(input, 40)}" এর জন্য কিছু পাওয়া যায়নি।`, threadID, messageID);
			}
			candidates = rankResults(items, input, type);
		}

		/* ─── ডাউনলোড ও পাঠানো (ফেল করলে পরের ফলাফল) ─── */
		let lastErr = null;
		for (const item of candidates.slice(0, MAX_TRIES)) {
			const base = path.join(CACHE_DIR, `sing_${senderID || "user"}_${Date.now()}`);
			try {
				let file = await downloadFromApi(item.id, type, base);

				// ফরম্যাট ঠিক করা (ffmpeg থাকলে)
				if (type === "audio" && !file.endsWith(".mp3")) {
					const out = `${base}_c.mp3`;
					if (await runFfmpeg(["-y", "-i", file, "-vn", "-acodec", "libmp3lame", "-b:a", "128k", out], out, 120000)) file = out;
				} else if (type === "video" && !file.endsWith(".mp4")) {
					const out = `${base}_c.mp4`;
					if (await runFfmpeg(["-y", "-i", file, "-c:v", "libx264", "-preset", "veryfast", "-c:a", "aac", "-movflags", "+faststart", out], out, 150000)) file = out;
				}

				if (fs.statSync(file).size > MAX_FILE_SIZE) throw tooLargeError(type === "video" ? "ভিডিও" : "গান");

				const title = item.title || "Unknown";
				const body = type === "audio"
					? `✅ | 𝐇𝐞𝐫𝐞'𝐬 𝐲𝐨𝐮𝐫 𝐫𝐞𝐪𝐮𝐞𝐬𝐭𝐞𝐝 𝐬𝐨𝐧𝐠\n➡️ ${title}`
					: `• ✨𝐓𝐢𝐭𝐥𝐞: ${title}`;

				await sendMessageAsync(api, { body, attachment: fs.createReadStream(file) }, threadID, messageID);
				console.log(`[sing] সোর্স: API (${type}) "${title}"`);
				react(api, REACT.success, messageID);
				cleanup(base);
				return;
			} catch (err) {
				lastErr = err;
				console.error(`[sing] "${item.title || item.id}" ফেল:`, err && err.message);
				cleanup(base);
			}
		}

		react(api, REACT.error, messageID);
		let reason = (lastErr && lastErr.message) || "unknown";
		if (lastErr && (lastErr.code === "ECONNABORTED" || lastErr.code === "ERR_CANCELED")) {
			reason = "সময় শেষ হয়ে গেছে, আবার চেষ্টা করো";
		}
		return api.sendMessage(`❌ | ${type === "video" ? "ভিডিও" : "গান"} আনা যায়নি: ${shorten(reason, 160)}`, threadID, messageID);
	}
};
				  
