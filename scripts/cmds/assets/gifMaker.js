/*
 * gifMaker.js — pure JavaScript animated GIF encoder
 * Author: JABED (Your Nila)
 * GIF89a, median-cut quantization to 256 colors, LZW compression,
 * animation loop and per-frame delay. No external dependencies.
 */

const fs = require("fs");
const path = require("path");

function medianCutPalette(frames, width, height) {
	const samples = [];
	const step = Math.max(1, Math.floor((width * height) / 20000));
	for (const frame of frames) {
		const d = frame.data;
		for (let i = 0; i < width * height; i += step) {
			const o = i * 4;
			samples.push([d[o], d[o + 1], d[o + 2]]);
		}
	}
	let boxes = [samples];
	while (boxes.length < 256) {
		let best = -1;
		let bestRange = -1;
		let bestChannel = 0;
		boxes.forEach((box, i) => {
			if (box.length < 2) return;
			for (let c = 0; c < 3; c++) {
				let mn = 255;
				let mx = 0;
				for (const p of box) {
					if (p[c] < mn) mn = p[c];
					if (p[c] > mx) mx = p[c];
				}
				if (mx - mn > bestRange) {
					bestRange = mx - mn;
					best = i;
					bestChannel = c;
				}
			}
		});
		if (best < 0 || bestRange === 0) break;
		const box = boxes.splice(best, 1)[0];
		box.sort((a, b) => a[bestChannel] - b[bestChannel]);
		const mid = box.length >> 1;
		boxes.push(box.slice(0, mid), box.slice(mid));
	}
	const palette = boxes.map(box => {
		let r = 0;
		let g = 0;
		let b = 0;
		for (const p of box) {
			r += p[0];
			g += p[1];
			b += p[2];
		}
		const n = Math.max(1, box.length);
		return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
	});
	while (palette.length < 256) palette.push([0, 0, 0]);
	return palette;
}

function indexFrame(frame, width, height, palette) {
	const cache = new Map();
	const out = new Uint8Array(width * height);
	const d = frame.data;
	for (let i = 0; i < width * height; i++) {
		const o = i * 4;
		const key = ((d[o] >> 3) << 10) | ((d[o + 1] >> 3) << 5) | (d[o + 2] >> 3);
		let idx = cache.get(key);
		if (idx === undefined) {
			let bestDist = Infinity;
			idx = 0;
			for (let p = 0; p < 256; p++) {
				const dr = d[o] - palette[p][0];
				const dg = d[o + 1] - palette[p][1];
				const db = d[o + 2] - palette[p][2];
				const dist = dr * dr + dg * dg + db * db;
				if (dist < bestDist) {
					bestDist = dist;
					idx = p;
					if (dist === 0) break;
				}
			}
			cache.set(key, idx);
		}
		out[i] = idx;
	}
	return out;
}

function lzwEncode(indices, minCodeSize) {
	const clearCode = 1 << minCodeSize;
	const eoiCode = clearCode + 1;
	let nextCode = eoiCode + 1;
	let codeSize = minCodeSize + 1;
	let dict = new Map();
	const bytes = [];
	let bitBuffer = 0;
	let bitCount = 0;
	const emit = code => {
		bitBuffer |= code << bitCount;
		bitCount += codeSize;
		while (bitCount >= 8) {
			bytes.push(bitBuffer & 0xff);
			bitBuffer >>= 8;
			bitCount -= 8;
		}
	};
	const reset = () => {
		dict = new Map();
		nextCode = eoiCode + 1;
		codeSize = minCodeSize + 1;
	};
	emit(clearCode);
	let prefix = indices[0];
	for (let i = 1; i < indices.length; i++) {
		const k = indices[i];
		const key = (prefix << 8) | k;
		const existing = dict.get(key);
		if (existing !== undefined) {
			prefix = existing;
			continue;
		}
		emit(prefix);
		if (nextCode < 4096) {
			dict.set(key, nextCode++);
			if (nextCode > (1 << codeSize) && codeSize < 12) codeSize++;
		} else {
			emit(clearCode);
			reset();
		}
		prefix = k;
	}
	emit(prefix);
	emit(eoiCode);
	if (bitCount > 0) bytes.push(bitBuffer & 0xff);
	const blocks = [];
	for (let i = 0; i < bytes.length; i += 255) {
		const chunk = bytes.slice(i, i + 255);
		blocks.push(chunk.length, ...chunk);
	}
	blocks.push(0);
	return Buffer.from(blocks);
}

function encodeGIF({ width, height, frames, repeat = 0 }) {
	if (!frames || !frames.length) throw new Error("gifMaker: no frames");
	const palette = medianCutPalette(frames, width, height);
	const parts = [];
	const header = Buffer.alloc(13);
	header.write("GIF89a", 0, "ascii");
	header.writeUInt16LE(width, 6);
	header.writeUInt16LE(height, 8);
	header[10] = 0xf7;
	header[11] = 0;
	header[12] = 0;
	parts.push(header);
	const pal = Buffer.alloc(768);
	palette.forEach((c, i) => {
		pal[i * 3] = c[0];
		pal[i * 3 + 1] = c[1];
		pal[i * 3 + 2] = c[2];
	});
	parts.push(pal);
	const loop = Buffer.alloc(19);
	loop.writeUInt8(0x21, 0);
	loop.writeUInt8(0xff, 1);
	loop.writeUInt8(11, 2);
	loop.write("NETSCAPE2.0", 3, "ascii");
	loop.writeUInt8(3, 14);
	loop.writeUInt8(1, 15);
	loop.writeUInt16LE(repeat, 16);
	loop.writeUInt8(0, 18);
	parts.push(loop);
	for (const frame of frames) {
		const delay = Math.max(2, Math.round((frame.delay || 100) / 10));
		const gce = Buffer.alloc(8);
		gce.writeUInt8(0x21, 0);
		gce.writeUInt8(0xf9, 1);
		gce.writeUInt8(4, 2);
		gce.writeUInt8(0, 3);
		gce.writeUInt16LE(delay, 4);
		gce.writeUInt8(0, 6);
		gce.writeUInt8(0, 7);
		parts.push(gce);
		const desc = Buffer.alloc(10);
		desc.writeUInt8(0x2c, 0);
		desc.writeUInt16LE(0, 1);
		desc.writeUInt16LE(0, 3);
		desc.writeUInt16LE(width, 5);
		desc.writeUInt16LE(height, 7);
		desc.writeUInt8(0, 9);
		parts.push(desc);
		parts.push(Buffer.from([8]));
		parts.push(lzwEncode(indexFrame(frame, width, height, palette), 8));
	}
	parts.push(Buffer.from([0x3b]));
	return Buffer.concat(parts);
}

async function sendWithGif(message, body, name, drawFrame, frameCount, delay, callback, options, fallback) {
	let filePath = null;
	let scheduled = false;
	let called = false;
	const wrapped = (err, info) => {
		if (!scheduled && options && options.unsend && options.api && info && info.messageID) {
			scheduled = true;
			setTimeout(() => {
				try {
					const p = options.api.unsendMessage(info.messageID);
					if (p && p.catch) p.catch(() => {});
				} catch (e) {}
			}, 40000);
		}
		if (callback && !called) {
			called = true;
			callback(err, info);
		}
	};
	try {
		const { createCanvas } = require("canvas");
		const width = 480;
		const height = 300;
		const frames = [];
		for (let i = 0; i < frameCount; i++) {
			const canvas = createCanvas(width, height);
			const ctx = canvas.getContext("2d");
			ctx.scale(width / 1000, height / 620);
			drawFrame(ctx, frameCount === 1 ? 1 : i / (frameCount - 1), i);
			const img = ctx.getImageData(0, 0, width, height);
			frames.push({ data: img.data, delay });
		}
		const gif = encodeGIF({ width, height, frames, repeat: 0 });
		const cacheDir = path.join(__dirname, "..", "cache");
		await fs.promises.mkdir(cacheDir, { recursive: true });
		filePath = path.join(cacheDir, `${name}_${Date.now()}_${Math.floor(Math.random() * 1e6)}.gif`);
		await fs.promises.writeFile(filePath, gif);
		const result = await message.reply({ body, attachment: fs.createReadStream(filePath) }, wrapped);
		if (result && result.messageID) wrapped(null, result);
		setTimeout(() => fs.promises.unlink(filePath).catch(() => {}), 30000);
		return result;
	} catch (e) {
		if (filePath) fs.promises.unlink(filePath).catch(() => {});
		if (fallback) return fallback(wrapped);
		try {
			const { createCanvas } = require("canvas");
			const canvas = createCanvas(480, 300);
			const ctx = canvas.getContext("2d");
			ctx.scale(480 / 1000, 300 / 620);
			drawFrame(ctx, 1, frameCount - 1);
			const cacheDir = path.join(__dirname, "..", "cache");
			await fs.promises.mkdir(cacheDir, { recursive: true });
			filePath = path.join(cacheDir, `${name}_${Date.now()}_${Math.floor(Math.random() * 1e6)}.png`);
			await fs.promises.writeFile(filePath, canvas.toBuffer("image/png"));
			const result = await message.reply({ body, attachment: fs.createReadStream(filePath) }, wrapped);
			if (result && result.messageID) wrapped(null, result);
			setTimeout(() => fs.promises.unlink(filePath).catch(() => {}), 30000);
			return result;
		} catch (e2) {
			if (filePath) fs.promises.unlink(filePath).catch(() => {});
		}
		const result = await message.reply(body, wrapped);
		if (result && result.messageID) wrapped(null, result);
		return result;
	}
}

module.exports = { encodeGIF, sendWithGif };
