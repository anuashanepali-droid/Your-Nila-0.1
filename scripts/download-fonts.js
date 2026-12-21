const fs = require("fs");
const https = require("https");
const path = require("path");

const fontDir = path.join(__dirname, "cmds", "assets", "font");
const base = "https://raw.githubusercontent.com/google/fonts/main/ofl";
const noto = `${base}/notosans/NotoSans%5Bwdth%2Cwght%5D.ttf`;
const fonts = [
	["BeVietnamPro-Bold.ttf", `${base}/bevietnampro/BeVietnamPro-Bold.ttf`],
	["BeVietnamPro-Regular.ttf", `${base}/bevietnampro/BeVietnamPro-Regular.ttf`],
	["BeVietnamPro-SemiBold.ttf", `${base}/bevietnampro/BeVietnamPro-SemiBold.ttf`],
	["Kanit-SemiBoldItalic.ttf", `${base}/kanit/Kanit-SemiBoldItalic.ttf`],
	["NotoSans-Bold.ttf", noto],
	["NotoSans-Regular.ttf", noto],
	["NotoSans-SemiBold.ttf", noto]
];

function download(url, dest) {
	return new Promise((resolve, reject) => {
		https.get(url, (res) => {
			if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
				res.resume();
				download(res.headers.location, dest).then(resolve, reject);
				return;
			}
			if (res.statusCode !== 200) {
				res.resume();
				reject(new Error(`${res.statusCode} ${url}`));
				return;
			}
			const file = fs.createWriteStream(dest);
			res.pipe(file);
			file.on("finish", () => file.close(resolve));
			file.on("error", reject);
		}).on("error", reject);
	});
}

async function main() {
	fs.mkdirSync(fontDir, { recursive: true });
	for (const [name, url] of fonts) {
		const dest = path.join(fontDir, name);
		if (fs.existsSync(dest) && fs.statSync(dest).size > 0)
			continue;
		try {
			await download(url, dest);
			console.log(`[fonts] downloaded ${name} (${fs.statSync(dest).size} bytes)`);
		}
		catch (err) {
			console.log(`[fonts] failed ${name}: ${err.message}`);
			if (fs.existsSync(dest) && fs.statSync(dest).size === 0)
				fs.unlinkSync(dest);
		}
	}
}

main();
