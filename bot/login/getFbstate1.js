"use strict";
/**
 * Facebook login with email + password (+ 2FA) for the bot, through pro-vao.
 * Replaces the old scraper of the m.facebook.com web form. No cookies are needed.
 * Same call as before: getFbstate(email, password, userAgent, proxy) -> appstate array.
 *
 * The 2FA secret (the authenticator app's secret key) comes from the Railway Variable FB_2FA_SECRET,
 * else from config.json facebookAccount["2FASecret"]. A QR image file name cannot be read here.
 */
module.exports = async function getFbstate(email, password, userAgent, proxy) {
        const login = require("pro-vao");
        const account = (global.GoatBot && global.GoatBot.config && global.GoatBot.config.facebookAccount) || {};
        let secret = String(process.env.FB_2FA_SECRET || account["2FASecret"] || "").trim();
        if (/\.(png|jpe?g)$/i.test(secret)) secret = "";
        try {
                return await login.getAppStateFromCredentials(email, password, secret || null, { i_user: account.i_user || undefined });
        }
        catch (err) {
                const e = new Error(err && err.message ? err.message : "Facebook login failed");
                e.name = err && err.code === "CHECKPOINT" ? "CHECKPOINT_ERROR" : "LOGIN_ERROR";
                throw e;
        }
};
