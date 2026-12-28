module.exports = {
	config: {
		name: "catbox", aliases: ["cb"], version: "1.1.0", author: "JABED",
		countDown: 3, role: 0, category: "utility",
		description: { en: "Upload a file to Catbox and get the link" },
		guide: { en: "   Reply to a photo, video or file with {pn}\n   {pn} <link>" }
	},
	langs: {
		en: {
			usage: "Reply to a photo, video or file, or give a link.",
			failed: "Upload failed."
		}
	},
	onStart: async function ({ args, event, message, getLang }) {
		const react = (emoji) => { try { message.reaction(emoji, event.messageID); } catch (e) {} };
		const att = event.messageReply && event.messageReply.attachments && event.messageReply.attachments[0];
		const url = (att && (att.url || att.largePreviewUrl || att.previewUrl)) || args[0];
		if (!url || !/^https?:\/\//i.test(url)) return message.reply(getLang("usage"));
		react("⏳");
		const ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
		async function upload() {
			const dl = await fetch(url, { headers: { "User-Agent": ua } });
			if (!dl.ok) throw new Error("download");
			const blob = await dl.blob();
			if (!blob.size || blob.size > 200 * 1024 * 1024) throw new Error("size");
			let name = "file";
			try { name = decodeURIComponent(new URL(url).pathname.split("/").pop()) || "file"; } catch (e) {}
			if (!/\.[a-z0-9]{2,5}$/i.test(name)) {
				const ext = { "image/jpeg": "jpg", "image/png": "png", "image/gif": "gif", "image/webp": "webp", "video/mp4": "mp4", "audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/ogg": "ogg" }[(blob.type || "").split(";")[0]];
				if (ext) name += "." + ext;
			}
			const form = new FormData();
			form.append("reqtype", "fileupload");
			form.append("fileToUpload", blob, name);
			const res = await fetch("https://catbox.moe/user/api.php", {
				method: "POST", body: form,
				headers: { "User-Agent": ua }
			});
			const link = (await res.text()).trim();
			if (!res.ok || !/^https?:\/\//i.test(link)) throw new Error(link || "empty");
			return link;
		}
		try {
			let link;
			try { link = await upload(); }
			catch (e) { link = await upload(); }
			react("✅");
			return message.reply(link);
		} catch (e) {
			react("❌");
			return message.reply(getLang("failed"));
		}
	}
};
