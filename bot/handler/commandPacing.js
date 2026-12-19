"use strict";
/**
 * Pacing for command replies (Railway Variables, all optional):
 *   COMMAND_MIN_GAP_SECONDS  minimum seconds between two commands (default 6, 0 = off)
 *   COMMAND_GAP_SCOPE        "thread" (default: one command per gap in each chat) or "user" (per person)
 *   COMMAND_GAP_FOR_ADMINS   "true" = bot admins (role 2+) wait too (default: they do not)
 *   COMMAND_TYPING_SECONDS   "typing..." time before a command runs (default 3, 0 = off)
 */

function number(name, fallback) {
	const v = process.env[name];
	if (v === undefined || v === "" || isNaN(Number(v))) return fallback;
	return Number(v);
}

function settings() {
	return {
		gapSeconds: number("COMMAND_MIN_GAP_SECONDS", 6),
		typingSeconds: number("COMMAND_TYPING_SECONDS", 3),
		scope: process.env.COMMAND_GAP_SCOPE === "user" ? "user" : "thread",
		gapForAdmins: process.env.COMMAND_GAP_FOR_ADMINS === "true"
	};
}

/** { allowed, warn, waitSeconds } — warn is true only once per gap, so the "wait" notice itself cannot flood the chat */
function checkGap(GoatBot, info) {
	const s = settings();
	if (!(s.gapSeconds > 0)) return { allowed: true };
	if (info.role >= 2 && !s.gapForAdmins) return { allowed: true };
	const state = GoatBot.commandGap || (GoatBot.commandGap = { last: {}, warned: {} });
	if (Object.keys(state.last).length > 5000) { state.last = {}; state.warned = {}; }
	const key = s.scope === "user" ? "u" + String(info.senderID) : "t" + String(info.threadID);
	const gapMs = s.gapSeconds * 1000;
	const previous = state.last[key];
	const left = previous === undefined ? 0 : previous + gapMs - info.now;
	if (left > 0) {
		const warn = !state.warned[key] || info.now - state.warned[key] > gapMs;
		if (warn) state.warned[key] = info.now;
		return { allowed: false, warn: warn, waitSeconds: Math.ceil(left / 1000) };
	}
	state.last[key] = info.now;
	return { allowed: true };
}

/** shows "typing..." in the chat for the configured time (+0-30 %), then stops it */
function showTyping(api, threadID) {
	const ms = settings().typingSeconds * 1000;
	if (!(ms > 0) || !api || typeof api.sendTypingIndicator !== "function") return Promise.resolve();
	return new Promise(function (resolve) {
		let end;
		try { end = api.sendTypingIndicator(String(threadID), function () { }); }
		catch (e) { return resolve(); }
		setTimeout(function () {
			try { if (typeof end === "function") end(function () { }); } catch (e) { /* ignore */ }
			resolve();
		}, ms + Math.round(Math.random() * ms * 0.3));
	});
}

module.exports = { settings, checkGap, showTyping };
