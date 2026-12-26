const os = require("os");
const fs = require("fs");

let turn = 0;
const history = [];

const bold = (t) => String(t).replace(/[A-Za-z0-9]/g, (c) => {
	const code = c.charCodeAt(0);
	if (code >= 65 && code <= 90) return String.fromCodePoint(0x1D5D4 + code - 65);
	if (code >= 97 && code <= 122) return String.fromCodePoint(0x1D5EE + code - 97);
	return String.fromCodePoint(0x1D7EC + code - 48);
});


const bytes = (n) => {
	const units = ["B", "KB", "MB", "GB", "TB"];
	let i = 0;
	while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
	return n.toFixed(i ? 2 : 0) + " " + units[i];
};

const duration = (s) => {
	s = Math.floor(s);
	const d = Math.floor(s / 86400);
	const h = Math.floor(s % 86400 / 3600);
	const m = Math.floor(s % 3600 / 60);
	return [d && d + "d", h && h + "h", m && m + "m", s % 60 + "s"].filter(Boolean).join(" ");
};

const bar = (p) => {
	const filled = Math.round(Math.min(100, Math.max(0, p)) / 100 * 10);
	return "▰".repeat(filled) + "▱".repeat(10 - filled);
};

const spark = (values) => {
	const blocks = "▁▂▃▄▅▆▇█";
	const max = Math.max(...values, 1);
	return values.map((v) => blocks[Math.min(7, Math.floor(v / max * 8))]).join("");
};

const gradeOf = (ping, health) => {
	const score = health - Math.max(0, ping - 300) / 30;
	return score >= 88 ? "S" : score >= 75 ? "A" : score >= 60 ? "B" : score >= 45 ? "C" : "D";
};

const speedOf = (ping) => ping < 300 ? "BLAZING" : ping < 700 ? "FAST" : ping < 1300 ? "STEADY" : "SLOW";

const idOf = (info) => info && (info.messageID || info.messageId || info.id ||
	(info.data && (info.data.messageID || info.data.messageId)) || null);

async function react(api, message, event, emoji, messageID) {
	try {
		if (api && typeof api.setMessageReaction === "function")
			return await api.setMessageReaction(emoji, messageID || event.messageID, () => {}, true);
	} catch {}
	try {
		if (message && typeof message.react === "function") return await message.react(emoji);
		if (message && typeof message.reaction === "function")
			return await message.reaction(emoji, messageID || event.messageID);
	} catch {}
}

async function countOf(data) {
	if (!data || typeof data.getAll !== "function") return null;
	const all = await Promise.race([
		data.getAll(),
		new Promise((resolve) => setTimeout(() => resolve(null), 2000))
	]);
	if (!all) return null;
	return Array.isArray(all) ? all.length : Object.keys(all).length;
}

module.exports = {
	config: {
		name: "ping",
		aliases: ["pn"],
		version: "12.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		category: "info",
		description: { en: "Your Nila live core" },
		guide: { en: "   {pn}" }
	},

	onStart: async function ({ api, event, message, usersData, threadsData }) {
		const started = Date.now();
		const angry = turn++ % 2 === 0;
		const avatar = angry ? "angry" : "love";
		const face = "💗";
		const accent = "💗";
		let loadingID = null;

		try {
			const stamp0 = Number(event && event.timestamp) || 0;
			const waited0 = Date.now() - stamp0;
			const pingBase = stamp0 && waited0 > 0 && waited0 < 30000 ? waited0 : null;

			react(api, message, event, "⏳");
			try {
				loadingID = idOf(await message.reply("⏳"));
			} catch {}
			if (!loadingID && api && typeof api.sendMessage === "function") {
				try { loadingID = idOf(await api.sendMessage("⏳", event.threadID)); } catch {}
			}

			const [users, threads] = await Promise.all([
				countOf(usersData).catch(() => null),
				countOf(threadsData).catch(() => null)
			]);

			const ping = Math.max(1, pingBase !== null ? pingBase : Date.now() - started);

			const previous = history.length
				? Math.round(history.reduce((a, b) => a + b, 0) / history.length)
				: null;
			history.push(ping);
			if (history.length > 12) history.shift();
			const avg = Math.round(history.reduce((a, b) => a + b, 0) / history.length);
			const trend = previous === null ? "▼"
				: ping < previous ? "▼" : ping > previous ? "▲" : "●";

			const cores = os.cpus().length || 1;
			const cpu = Math.min(100, os.loadavg()[0] / cores * 100);
			const cpuName = String((os.cpus()[0] || {}).model || "Unknown CPU")
				.replace(/\s+/g, " ").replace(/\(R\)|\(TM\)|Processor/g, "").trim().slice(0, 24);

			const total = os.totalmem();
			const used = total - os.freemem();
			const ram = used / total * 100;
			const botRam = process.memoryUsage().rss;

			let storage = null;
			try {
				const st = fs.statfsSync(process.cwd());
				const dTotal = st.blocks * st.bsize;
				const dUsed = dTotal - st.bavail * st.bsize;
				storage = { used: dUsed, total: dTotal, percent: dUsed / dTotal * 100 };
			} catch {}

			const health = Math.max(1, Math.min(100, Math.round(
				100 - Math.max(0, ping - 250) / 45 - Math.max(0, ram - 55) / 2.5 - Math.max(0, cpu - 60) / 2
			)));
			const commands = global.GoatBot && global.GoatBot.commands && global.GoatBot.commands.size;
			const time = new Intl.DateTimeFormat("en-GB", {
				timeZone: "Asia/Dhaka", hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true
			}).format(new Date());

			const gem = (p) => {
				const f = Math.round(Math.min(100, Math.max(0, p)) / 10);
				return "▰".repeat(f) + "▱".repeat(10 - f);
			};
			const mark = "❖";
			const rail = `┃${mark} `;
			const sub = `┃   `;
			const lines = [
				`✦╭━━━━━━${mark}━━━━━━╮✦`,
				`   ${face} ${bold("YOUR NILA")} ${face}`,
				`   ${bold("SYSTEM STATUS")}`,
				`✦╰━━━━━━${mark}━━━━━━╯✦`,
				`╭─${mark}──────────────⭓`,
				`${rail}🟢 ${bold("Status")}      : ${bold("ONLINE & ACTIVE")}`,
				`${rail}📶 ${bold("Ping")}        : ${bold(ping + " ms")}  ${accent} ${bold(speedOf(ping))}`,
				`${sub}∿ ${spark(history)}  avg ${avg}ms ${trend} · ${bold("Grade " + gradeOf(ping, health))}`,
				`${rail}❤️ ${bold("Health")}      : ${bold(health + "/100")}`,
				`${sub}${gem(health)}`,
				`┣─${mark} ⏱️ ${bold("UPTIME")} ──────⭔`,
				`${rail}⏱️ ${bold("Bot Uptime")}  : ${bold(duration(process.uptime()))}`,
				`${rail}🖥️ ${bold("Host Uptime")} : ${bold(duration(os.uptime()))}`,
				`┣─${mark} ⚙️ ${bold("SYSTEM")} ──────⭔`,
				`${rail}🧠 ${bold("Memory")} : ${bold(bytes(botRam))} bot`,
				`${sub}${bytes(used)} / ${bytes(total)} (${ram.toFixed(1)}%)`,
				`${sub}${gem(ram)}`
			];
			if (storage) {
				lines.push(
					`${rail}💾 ${bold("Storage")} : ${bytes(storage.used)} / ${bytes(storage.total)} (${storage.percent.toFixed(1)}%)`,
					`${sub}${gem(storage.percent)} • ${bytes(storage.total - storage.used)} free`
				);
			}
			lines.push(
				`${rail}⚙️ ${bold("CPU")} : ${cpuName}`,
				`${sub}${cores} cores · ${cpu.toFixed(1)}% load`,
				`${rail}💻 ${bold("RAM")} : ${bytes(used)} / ${bytes(total)} (${ram.toFixed(1)}%)`,
				`${rail}👥 ${bold("Users & Groups")} : ${users === null ? "—" : bold(users)} users • ${threads === null ? "—" : bold(threads)} threads`,
				`${rail}🧩 ${bold("Commands")} : ${commands ? bold(commands) : "—"}`,
				`${rail}⚙️ ${bold("Runtime")} : ${bold(process.version)} (${os.platform()}/${os.arch()})`,
				`${rail}🕒 ${bold("Checked")} : ${bold(time)} BD`,
				`╰─${mark}──────────────⭓`,
				`        ✦ ── ${accent} ── ✦`,
				`   ✨ ${bold("All systems nominal")} ✨`,
				`      ${bold("Powered by JABED")} ${accent}`
			);

			const body = lines.join("\n");

			let ticked = false;
			if (loadingID && api && typeof api.editMessage === "function") {
				try { await api.editMessage("✅", loadingID); ticked = true; } catch {}
			}
			if (!ticked && loadingID && api && typeof api.unsendMessage === "function") {
				try { await api.unsendMessage(loadingID); } catch {}
			}
			react(api, message, event, "✅");
			if (loadingID) react(api, message, event, "✅", loadingID);

			if (api && typeof api.sendAvatarEffect === "function") {
				try {
					return await api.sendAvatarEffect(body, event.threadID, avatar);
				} catch {}
			}
			return await message.reply({ body, effect: "avatar_" + avatar });
		} catch {
			if (loadingID && api && typeof api.editMessage === "function") {
				try { await api.editMessage("❌", loadingID); } catch {}
			}
			react(api, message, event, "❌");
			return message.reply("⚠️ Status is unavailable right now. Try again shortly.");
		}
	}
};
