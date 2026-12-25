const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");
const { execFile } = require("child_process");

/* ══════════════════════════════════════════════════════════════
   ⚙️ সেটিংস
   ══════════════════════════════════════════════════════════════ */
// তোমার YouTube Music API (Render এ চলছে)। Railway Variables এ MUSIC_API দিয়ে বদলানো যায়
const API_BASE = (process.env.MUSIC_API || "https://jabed-all-server-production.up.railway.app/apps/music").replace(/\/+$/, "");

const MAX_DURATION = 15 * 60;             // ১৫ মিনিটের বেশি লম্বা ভিডিও বাদ
const MAX_SIZE = 25 * 1024 * 1024;        // Messenger ফাইলের সীমা ~25MB
const API_TIMEOUT = 120000;               // Render ঘুমিয়ে থাকলে জাগতে সময় লাগে, তাই লম্বা
const PICK_COUNT = 5;                     // সবচেয়ে কাছের কয়টা গান থেকে ঘুরিয়ে দেবে
const MAX_TRIES = 3;                      // একটা ফেল করলে পরের গান (সর্বোচ্চ কয়বার চেষ্টা)
const SC_MIN_SCORE = 0.4;                 // SoundCloud ফলব্যাকে নামের মিল কমপক্ষে এতটা
const BIN_MAX_AGE = 3 * 24 * 3600 * 1000;
const CACHE_DIR = path.join(__dirname, "cache");
const YT_CACHE = path.join(CACHE_DIR, "ytdlp-cache");

/* ══════════════════════════════════════════════════════════════
   🎯 নাম মেলানো
   ══════════════════════════════════════════════════════════════ */
function normalize(str) {
	return String(str || "").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, "");
}

function similarity(a, b) {
	if (!a || !b) return 0;
	if (a === b) return 1;
	const m = a.length, n = b.length;
	let prev = Array.from({ length: n + 1 }, (_, j) => j);
	for (let i = 1; i <= m; i++) {
		const cur = [i];
		for (let j = 1; j <= n; j++) {
			cur[j] = Math.min(
				prev[j] + 1,
				cur[j - 1] + 1,
				prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
			);
		}
		prev = cur;
	}
	return 1 - prev[n] / Math.max(m, n);
}

function matchScore(item, query) {
	const nq = normalize(query);
	const title = normalize(item.title);
	const artist = normalize(item.author && item.author.name);
	let score = Math.max(
		similarity(nq, title),
		similarity(nq, title + artist),
		similarity(nq, artist + title)
	);
	if (nq && title.includes(nq)) score = Math.max(score, 0.85);
	return score;
}

function rankItems(items, query) {
	return items
		.map(v => ({ v, s: matchScore(v, query) }))
		.sort((a, b) => b.s - a.s)
		.map(x => x.v);
}

/* ══════════════════════════════════════════════════════════════
   🌐 তোমার API থেকে সার্চ ও অডিও
   ══════════════════════════════════════════════════════════════ */
function toSeconds(d) {
	if (d == null || d === "") return 0;
	if (typeof d === "number") return d > 100000 ? Math.round(d / 1000) : d; // মিলিসেকেন্ড হলে সেকেন্ডে
	if (typeof d === "object") return toSeconds(d.seconds ?? d.timestamp ?? d.text);
	const s = String(d).trim();
	if (/^\d+$/.test(s)) return toSeconds(Number(s));
	const parts = s.split(":").map(Number);
	if (parts.some(isNaN)) return 0;
	return parts.reduce((acc, x) => acc * 60 + x, 0);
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
			return {
				id,
				title: x.title || x.name || "",
				author: { name: typeof authorRaw === "object" ? (authorRaw.name || "") : String(authorRaw) },
				seconds: toSeconds(x.seconds ?? x.duration ?? x.lengthSeconds ?? x.duration_seconds)
			};
		})
		.filter(x => x && x.id && /^[\w-]{11}$/.test(String(x.id)));
}

async function apiSearch(query) {
	const res = await axios.get(`${API_BASE}/api/search`, {
		params: { q: query },
		timeout: API_TIMEOUT
	});
	const items = extractItems(res.data);
	console.log(`[music] API সার্চ: ${items.length}টা ফলাফল`);
	return items;
}

function extFromType(ct) {
	const t = String(ct || "").toLowerCase();
	if (t.includes("mpeg") || t.includes("mp3")) return "mp3";
	if (t.includes("mp4") || t.includes("m4a") || t.includes("aac")) return "m4a";
	if (t.includes("webm")) return "webm";
	if (t.includes("ogg") || t.includes("opus")) return "ogg";
	if (t.includes("wav")) return "wav";
	return "m4a";
}

// API থেকে অডিও ফাইল নামিয়ে base নামে সেভ করে, পথ ফেরত দেয়
async function apiDownloadAudio(videoId, base) {
	const res = await axios.get(`${API_BASE}/api/stream`, {
		params: { v: videoId, type: "audio" },
		responseType: "arraybuffer",
		timeout: API_TIMEOUT,
		maxContentLength: MAX_SIZE * 2,
		validateStatus: () => true
	});

	const ct = String(res.headers["content-type"] || "");
	const buf = Buffer.from(res.data);

	// API যদি JSON ফেরত দেয় (এরর বা ডাউনলোড লিংক)
	if (/json|text/i.test(ct)) {
		let j = null;
		try { j = JSON.parse(buf.toString("utf8")); } catch (_) { }
		const link = j && (j.url || j.audioUrl || j.audio_url || j.downloadUrl || j.download_url || j.link);
		if (res.status < 400 && typeof link === "string" && /^https?:\/\//i.test(link)) {
			const r2 = await axios.get(link, {
				responseType: "arraybuffer",
				timeout: API_TIMEOUT,
				maxContentLength: MAX_SIZE * 2,
				headers: { "User-Agent": "Mozilla/5.0" }
			});
			const file = `${base}.${extFromType(r2.headers["content-type"])}`;
			fs.writeFileSync(file, Buffer.from(r2.data));
			return file;
		}
		const msg = (j && (j.error || j.message)) || buf.toString("utf8").slice(0, 150) || `HTTP ${res.status}`;
		throw new Error(`API: ${msg}`);
	}

	if (res.status >= 400) throw new Error(`API: HTTP ${res.status}`);
	if (!buf.length) throw new Error("API থেকে খালি ফাইল এসেছে");

	const file = `${base}.${extFromType(ct)}`;
	fs.writeFileSync(file, buf);
	return file;
}

/* ══════════════════════════════════════════════════════════════
   ☁️ ফলব্যাক: SoundCloud (yt-dlp দিয়ে, API ফেল করলে)
   ══════════════════════════════════════════════════════════════ */
let binPromise = null;
function ensureYtDlp() {
	if (process.env.YTDLP_PATH) return Promise.resolve(process.env.YTDLP_PATH);
	if (!binPromise) {
		binPromise = (async () => {
			fs.ensureDirSync(CACHE_DIR);
			const isWin = process.platform === "win32";
			const asset = isWin ? "yt-dlp.exe"
				: process.platform === "darwin" ? "yt-dlp_macos"
					: process.arch === "arm64" ? "yt-dlp_linux_aarch64" : "yt-dlp_linux";
			const binPath = path.join(CACHE_DIR, isWin ? "yt-dlp.exe" : "yt-dlp");

			const exists = fs.existsSync(binPath) && fs.statSync(binPath).size > 1024 * 1024;
			if (exists && Date.now() - fs.statSync(binPath).mtimeMs < BIN_MAX_AGE) return binPath;

			try {
				const res = await axios.get(
					`https://github.com/yt-dlp/yt-dlp/releases/latest/download/${asset}`,
					{ responseType: "arraybuffer", timeout: 120000, maxRedirects: 5 }
				);
				const tmp = `${binPath}.tmp`;
				fs.writeFileSync(tmp, Buffer.from(res.data));
				if (!isWin) fs.chmodSync(tmp, 0o755);
				fs.renameSync(tmp, binPath);
			} catch (e) {
				if (!exists) throw new Error("yt-dlp নামানো যায়নি: " + (e.message || e));
			}
			return binPath;
		})().catch(e => { binPromise = null; throw e; });
	}
	return binPromise;
}

function runYtDlp(bin, args) {
	return new Promise((resolve, reject) => {
		execFile(bin, args, { timeout: 120000, maxBuffer: 1 << 25 }, (err, stdout, stderr) => {
			if (!err) return resolve(stdout);
			const raw = String(stderr || err.message || "");
			console.error("[music] yt-dlp:", raw.slice(-800));
			const lines = raw.split("\n").map(l => l.trim()).filter(Boolean);
			const last = (lines.reverse().find(l => /error/i.test(l)) || lines[0] || err.message || "unknown")
				.replace(/^ERROR:\s*/i, "");
			reject(new Error(last.slice(0, 200)));
		});
	});
}

function findDownloaded(base) {
	const prefix = path.basename(base) + ".";
	const found = fs.readdirSync(CACHE_DIR).find(
		f => f.startsWith(prefix) && !/\.(part|ytdl|tmp)$/i.test(f) && !f.endsWith(".mp3")
	);
	if (!found) throw new Error("ডাউনলোড করা ফাইল পাওয়া যায়নি");
	return path.join(CACHE_DIR, found);
}

async function downloadFromSoundCloud(query, base) {
	const bin = await ensureYtDlp();
	const stdout = await runYtDlp(bin, [
		`scsearch8:${query}`,
		"--flat-playlist", "--dump-json", "--skip-download",
		"--cache-dir", YT_CACHE
	]);

	const items = [];
	for (const line of String(stdout).split("\n")) {
		if (!line.trim()) continue;
		try {
			const j = JSON.parse(line);
			const url = j.webpage_url || j.url;
			if (!url) continue;
			items.push({ title: j.title || "", url, author: { name: j.uploader || j.channel || "" } });
		} catch (_) { }
	}
	if (!items.length) throw new Error("SoundCloud এও কিছু পাওয়া যায়নি");

	const best = rankItems(items, query)[0];
	if (matchScore(best, query) < SC_MIN_SCORE) throw new Error("SoundCloud এ কাছাকাছি নামের গান নেই");

	await runYtDlp(bin, [
		"--max-filesize", "30M",
		"--cache-dir", YT_CACHE,
		"-f", "bestaudio/best",
		"--no-playlist",
		"-o", `${base}.%(ext)s`,
		best.url
	]);
	return findDownloaded(base);
}

/* ══════════════════════════════════════════════════════════════
   🔧 সাধারণ কাজ
   ══════════════════════════════════════════════════════════════ */
function cleanup(base) {
	try {
		const prefix = path.basename(base) + ".";
		for (const f of fs.readdirSync(CACHE_DIR)) {
			if (f.startsWith(prefix)) fs.unlink(path.join(CACHE_DIR, f), () => { });
		}
	} catch (_) { }
}

// ffmpeg দিয়ে mp3 বানানো। সফল হলে true
function convertToMp3(input, output) {
	return new Promise(resolve => {
		execFile(
			"ffmpeg",
			["-y", "-i", input, "-vn", "-acodec", "libmp3lame", "-b:a", "128k", output],
			err => resolve(!err && fs.existsSync(output) && fs.statSync(output).size > 0)
		);
	});
}

function react(api, emoji, messageID) {
	try { api.setMessageReaction(emoji, messageID, () => { }, true); } catch (_) { }
}

// ডাউনলোড হওয়া ফাইল mp3 করে (পারলে) পাঠানো
async function deliver(message, base, rawPath) {
	if (!fs.existsSync(rawPath) || fs.statSync(rawPath).size === 0) {
		throw new Error("ডাউনলোড করা ফাইল খালি");
	}
	const mp3Path = `${base}.mp3`;
	// API আগে থেকেই mp3 দিলে কনভার্ট লাগে না
	const converted = rawPath.endsWith(".mp3") ? false : await convertToMp3(rawPath, mp3Path);
	const sendPath = converted ? mp3Path : rawPath;

	if (fs.statSync(sendPath).size > MAX_SIZE) {
		throw new Error("ফাইল ২৫MB এর বেশি বড়");
	}
	await message.reply({ attachment: fs.createReadStream(sendPath) });
}

/* ══════════════════════════════════════════════════════════════
   🔁 ঘুরিয়ে দেওয়া: সেরা ৫টা গান থেকে র‍্যান্ডম, ৫ বারের আগে একই গান নয়
   ══════════════════════════════════════════════════════════════ */
const rotation = new Map(); // "গ্রুপ|কোয়েরি" => { used:Set, last }

function rotKey(threadID, query) {
	return `${threadID}|${String(query).toLowerCase().replace(/\s+/g, " ").trim()}`;
}

function shuffle(arr) {
	const a = arr.slice();
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
}

// কোন কোন গান কোন ক্রমে চেষ্টা করব, তার তালিকা বানানো
function planOrder(key, candidates) {
	let st = rotation.get(key);
	if (!st) {
		if (rotation.size > 300) rotation.delete(rotation.keys().next().value);
		st = { used: new Set(), last: null };
		rotation.set(key, st);
	}
	let pool = candidates.filter(c => !st.used.has(c.id));
	if (!pool.length) {
		// পাঁচটাই হয়ে গেছে, নতুন চক্র শুরু (আগের বারেরটা আবার সঙ্গে সঙ্গে নয়)
		st.used.clear();
		pool = candidates.filter(c => c.id !== st.last);
		if (!pool.length) pool = candidates.slice();
	}
	pool = shuffle(pool);
	const rest = shuffle(candidates.filter(c => !pool.includes(c)));
	return { st, order: [...pool, ...rest] };
}

/* ══════════════════════════════════════════════════════════════
   🚀 COMMAND
   ══════════════════════════════════════════════════════════════ */
module.exports = {
	config: {
		name: "music",
		aliases: ["ms"],
		version: "2.1.0",
		author: "JABED VAO",
		countDown: 5,
		role: 0,
		shortDescription: { en: "Send the closest matching song as audio" },
		longDescription: { en: "Searches via the YouTube Music API, picks the closest name match and sends only the audio (spotify/tiktok as backup)" },
		category: "music",
		guide: { en: "{pn} <song name>\nExample: {pn} believer" }
	},

	onStart: async function ({ api, event, args, message }) {
		const { messageID, senderID } = event;

		const query = args.join(" ").trim();
		if (!query) {
			return message.reply(
				"🎵 Music\n\n" +
				"গানের নাম লিখো, সবচেয়ে কাছের গানের অডিও পাঠিয়ে দেব।\n\n" +
				"উদাহরণ:\n music believer\n music shape of you"
			);
		}

		react(api, "⏳", messageID);
		fs.ensureDirSync(CACHE_DIR);

		let apiErr = null;

		/* ─── ১ম চেষ্টা: তোমার API ─── */
		try {
			const items = await apiSearch(query);
			if (!items.length) throw new Error("API তে কোনো গান পাওয়া যায়নি");

			const shortItems = items.filter(v => v.seconds > 0 && v.seconds <= MAX_DURATION);
			const candidates = rankItems(shortItems.length ? shortItems : items, query).slice(0, PICK_COUNT);

			const key = rotKey(event.threadID, query);
			const { st, order } = planOrder(key, candidates);

			for (const item of order.slice(0, MAX_TRIES)) {
				const base = path.join(CACHE_DIR, `music_${Date.now()}_${senderID}`);
				try {
					const rawPath = await apiDownloadAudio(item.id, base);
					await deliver(message, base, rawPath);
					st.used.add(item.id);
					st.last = item.id;
					console.log(`[music] সোর্স: API ("${item.title}") [চক্র ${st.used.size}/${candidates.length}]`);
					react(api, "🎵", messageID);
					cleanup(base);
					return;
				} catch (err) {
					apiErr = err;
					console.error(`[music] API "${item.title}" ফেল:`, err && err.message);
					cleanup(base);
				}
			}
		} catch (err) {
			apiErr = err;
			console.error("[music] API সার্চ ফেল:", err && err.message);
		}

		/* ─── ফলব্যাক: SoundCloud ─── */
		const scBase = path.join(CACHE_DIR, `music_sc_${Date.now()}_${senderID}`);
		try {
			const rawPath = await downloadFromSoundCloud(query, scBase);
			await deliver(message, scBase, rawPath);
			console.log("[music] সোর্স: SoundCloud");
			react(api, "🎵", messageID);
			cleanup(scBase);
			return;
		} catch (err) {
			console.error("[music] SoundCloud ফেল:", err && err.message);
			cleanup(scBase);
		}

		react(api, "❌", messageID);
		return message.reply(`❌ গান আনা যায়নি: ${(apiErr && apiErr.message) || "unknown"}`);
	}
};
				
