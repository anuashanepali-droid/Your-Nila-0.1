const tls = require("tls");

function parseHost(raw) {
	let input = String(raw || "").trim().toLowerCase();
	if (!input) return null;
	input = input.replace(/^https?:\/\//, "").split("/")[0].split("?")[0];
	const host = input.split(":")[0];
	if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host)) return null;
	return host;
}

module.exports = {
	config: {
		name: "sslcheck",
		version: "1.0",
		author: "JABED",
		countDown: 5,
		role: 0,
		description: { en: "Check a website SSL certificate and expiry" },
		category: "media",
		guide: { en: "   {pn} <ডোমেইন>\n   উদাহরণ: {pn} example.com" }
	},

	onStart: async function ({ args, message }) {
		const host = parseHost(args[0]);
		if (!host)
			return message.reply("╭─『 🔐 SSL চেক 』\n│ ⚠️ সঠিক ডোমেইন দাও\n│ 📝 উদাহরণ: .sslcheck example.com\n╰───────────────");
		try {
			const cert = await new Promise((resolve, reject) => {
				const socket = tls.connect({ host, port: 443, servername: host, timeout: 10000, rejectUnauthorized: false }, () => {
					const peer = socket.getPeerCertificate(true);
					const authorized = socket.authorized;
					socket.end();
					if (!peer || !peer.valid_to) return reject(new Error("সার্টিফিকেট পাওয়া যায়নি"));
					resolve({ peer, authorized });
				});
				socket.on("timeout", () => { socket.destroy(); reject(new Error("সময় শেষ (টাইমআউট)")); });
				socket.on("error", reject);
			});
			const { peer, authorized } = cert;
			const validFrom = new Date(peer.valid_from);
			const validTo = new Date(peer.valid_to);
			const daysLeft = Math.floor((validTo - Date.now()) / 86400000);
			const issuer = (peer.issuer && (peer.issuer.O || peer.issuer.CN)) || "অজানা";
			const subject = (peer.subject && peer.subject.CN) || host;
			const san = peer.subjectaltname ? peer.subjectaltname.replace(/DNS:/g, "").split(", ").slice(0, 4).join(", ") : "—";
			const fmt = d => d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
			let verdict, emoji;
			if (daysLeft < 0) { verdict = "সার্টিফিকেটের মেয়াদ শেষ! সাইটটি বিশ্বাস কোরো না"; emoji = "🚨"; }
			else if (!authorized) { verdict = "সার্টিফিকেট যাচাই পাস করেনি — সাবধান"; emoji = "⚠️"; }
			else if (daysLeft <= 14) { verdict = "মেয়াদ প্রায় শেষ, শীঘ্রই নবায়ন দরকার"; emoji = "⚠️"; }
			else { verdict = "সার্টিফিকেট বৈধ ও নিরাপদ"; emoji = "✅"; }
			return message.reply([
				"╭─『 🔐 SSL সার্টিফিকেট রিপোর্ট 』",
				"│ 🌐 ডোমেইন: " + host,
				"│ 🏷️ সাবজেক্ট: " + subject,
				"│ 🏢 ইস্যুকারী: " + issuer,
				"│ 📅 কার্যকর: " + fmt(validFrom),
				"│ 📅 মেয়াদ শেষ: " + fmt(validTo),
				"│ ⏳ বাকি: " + (daysLeft >= 0 ? daysLeft + " দিন" : Math.abs(daysLeft) + " দিন আগে শেষ"),
				"│ 🧾 SAN: " + san,
				"│ " + emoji + " রায়: " + verdict,
				"╰───────────────"
			].join("\n"));
		} catch (e) {
			return message.reply("╭─『 🔐 SSL চেক 』\n│ ❌ " + host + "-এ সংযোগ করা যায়নি\n│ কারণ: " + e.message + "\n│ 💡 ডোমেইন ঠিক আছে কিনা দেখো\n╰───────────────");
		}
	}
};
