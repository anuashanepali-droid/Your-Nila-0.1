<div align="center">

<img src="assets/hero.svg" alt="Your Nila — Official Repository by JABED · Author: JABED" width="100%"/>

<img src="assets/typing.svg" alt="239+ Commands · Real Avatar Effects · Music Stickers · Powered by pro-vao · Author: JABED" width="100%"/>

# 🤖 Your Nila

### Official Repository · by JABED

**Author: JABED** — owner & maintainer

*One bot. 239+ commands. Real Messenger effects, music, media, games, group management, and self-healing session recovery — engineered to stay online.*

</div>

<img src="assets/divider.svg" alt="" width="100%"/>

<img src="assets/heading-overview.svg" alt="Overview" width="100%"/>

> [!IMPORTANT]
> **Your Nila** is the Messenger chat bot and this is its **official repository** by **JABED** — bot and repository share one name: **Your Nila**, powered by **[pro-vao](https://www.npmjs.com/package/pro-vao)**, the Messenger FCA library designed, built, and maintained by **JABED**.

> [!NOTE]
> One bot, one name, one author. Everything here — engine, effects, design — is engineered by **JABED**.

| | |
|---|---|
| 🤖 **Bot** | Your Nila — Messenger chat bot, prefix `.`, Node.js 20.x |
| 🧩 **Commands** | 239+ — media, games, economy, group tools, AI utilities |
| 🔌 **Engine** | pro-vao FCA by JABED — 130+ API modules, published on npm |

<img src="assets/hero.svg" alt="Your Nila — Official Repository by JABED · Author: JABED" width="100%"/>

<img src="assets/stats.svg" alt="239+ Commands · 130+ FCA Modules · 24/7 Session Recovery · 1 Author JABED" width="100%"/>

<img src="assets/divider.svg" alt="" width="100%"/>

<img src="assets/heading-features.svg" alt="Features" width="100%"/>

<img src="assets/features.svg" alt="Avatar Effect · Music Sticker · 239+ Commands · Session Recovery" width="100%"/>

| ✨ Feature | 📖 What it does |
|---|---|
| 🎭 **Avatar Effects** | Messenger avatar text effects (love, anger, laugh, cry) with pop-up animation and tap-to-replay |
| 🎵 **Music Stickers** | Real music sticker cards, song search, and instant audio previews inside chat |
| 💥 **Message Effects** | Love, gift wrap, celebration, and fire power-up effects on any message |
| 🛡️ **Session Recovery** | Watchdog reconnect with backoff, health checks, checkpoint protection, automatic runtime refresh |
| 🧠 **Human-Like Sending** | Send queue, smart pacing, typing indicators, duplicate-event filtering |
| 👥 **Group Management** | Admin tools, welcome/leave messages, moderation, rank, and economy systems |
| 🖼️ **Media Engine** | Image, video, sticker, GIF, and canvas-generated artwork commands |
| 🌐 **Multi-Language** | English and Bengali command support with per-group language settings |

> [!TIP]
> Try `.provaotest avatar anger Ohho` and `.provaotest music` to see the flagship effects live.

<details>
<summary><b>🔍 More about the engine</b></summary>

<br>

| ⚙️ System | 📖 Detail |
|---|---|
| 🔌 **FCA** | pro-vao by JABED — 130+ API modules in one package |
| 🔐 **Login** | Cookie login, email/password with web fallback, checkpoint protection |
| ❤️ **Health** | Live health checks, MQTT watchdog, automatic reconnect |
| 🔔 **Updates** | Update notifications — the library never downloads code by itself |

</details>

<img src="assets/divider.svg" alt="" width="100%"/>

<img src="assets/heading-commands.svg" alt="Commands" width="100%"/>

<img src="assets/terminal.svg" alt="Your Nila live terminal — avatar effect, music sticker, health OK" width="100%"/>

```console
$ .help
  → full command list

$ .provaotest avatar anger Ohho
  → avatar effect test

$ .provaotest music
  → music sticker test

$ .provaotest effect celebration Hello
  → message effect test

$ .provaotest health
  → live bot health status
```

| ⌨️ Command | 🎯 Purpose |
|---|---|
| `.help` | Full command list |
| `.provaotest avatar anger Ohho` | Avatar effect test |
| `.provaotest music` | Music sticker test |
| `.provaotest effect celebration Hello` | Message effect test |
| `.provaotest health` | Live bot health status |

> [!TIP]
> Prefix is `.` — type `.help` in any chat to explore all 239+ commands.

<img src="assets/divider.svg" alt="" width="100%"/>

<img src="assets/heading-install.svg" alt="Install" width="100%"/>

| #️⃣ Step | 💻 Command |
|---|---|
| 1️⃣ Clone | `git clone https://github.com/anuashanepali-droid/Your-Nila.git` |
| 2️⃣ Enter | `cd Your-Nila` |
| 3️⃣ Install | `npm install` |
| 4️⃣ Start | `npm start` |

> [!NOTE]
> Requires **Node.js 20.x**. Set your variables first (see Config below), then start the bot.

<img src="assets/divider.svg" alt="" width="100%"/>

<img src="assets/heading-config.svg" alt="Config" width="100%"/>

> [!IMPORTANT]
> Set these in your host's **Variables** (Railway / Render). Never commit secrets to GitHub and never share them with anyone.

| Variable | Description |
|---|---|
| `FB_COOKIE` | Facebook cookie / appstate for cookie login (recommended) |
| `FB_EMAIL` | Bot account email (email/password login) |
| `FB_PASSWORD` | Bot account password |
| `FB_2FA_SECRET` | Two-factor secret, if 2FA is enabled |
| `FB_LOGIN_PROXY` | Optional login-only proxy for home-IP login |

> [!WARNING]
> 🔒 **Security:** your cookie, password, and tokens are account keys. Keep them only in your host's Variables — never in chat, never in code, never in screenshots.

<img src="assets/divider.svg" alt="" width="100%"/>

<img src="assets/heading-deploy.svg" alt="Deploy" width="100%"/>

| ☁️ Host | #️⃣ Steps |
|---|---|
| 🚂 **Railway** ⭐ recommended | 1. Create a project from this GitHub repository<br>2. Add variables under **Variables**<br>3. Deploy — bot starts with `npm start` |
| 🎨 **Render** | 1. Create a **Web Service** from this repository<br>2. Build: `npm install` · Start: `npm start`<br>3. Add variables, then deploy |

> [!TIP]
> **Powered by pro-vao — the FCA by JABED.** Your Nila runs on **[pro-vao](https://www.npmjs.com/package/pro-vao)**: 130+ API modules, avatar effects, music stickers, message effects, cookie and email/password login with web fallback, checkpoint protection, login-only proxy support, session recovery, health checks, and update notifications.

<details>
<summary><b>🔌 Use pro-vao in your own project</b></summary>

<br>

```bash
npm install pro-vao
```

| 📦 Package | 👑 Author |
|---|---|
| [pro-vao on npm](https://www.npmjs.com/package/pro-vao) | **JABED** |

</details>

<img src="assets/divider.svg" alt="" width="100%"/>

<img src="assets/heading-roadmap.svg" alt="Roadmap" width="100%"/>

- [x] pro-vao FCA published on npm
- [x] 239+ commands running on Railway
- [x] Message effects rendering live
- [x] Automatic session recovery & health monitoring
- [ ] Avatar effect rendering from the bot account
- [ ] Music sticker card rendering from the bot account
- [ ] One-click deploy template

> [!NOTE]
> Avatar and music rendering from the bot account are the flagship goals — in active testing.

<img src="assets/divider.svg" alt="" width="100%"/>

<img src="assets/heading-author.svg" alt="About the Author — JABED" width="100%"/>

<img src="assets/about.svg" alt="JABED — Creator of pro-vao · Author of Your Nila" width="100%"/>

> [!IMPORTANT]
> **JABED** is a Messenger bot developer and the author & owner of this project — **creator of [pro-vao](https://www.npmjs.com/package/pro-vao)** (130+ API modules on npm) and **author of Your Nila**, both the bot and this official repository.

| 🛠️ JABED builds | 📖 Detail |
|---|---|
| 🎭 **Avatar text effects** | Real Messenger avatar pop-up effects |
| 🎵 **Music stickers** | Real music sticker cards in chat |
| 🧠 **Human-like sending** | Pacing, typing indicators, send queue |
| 🛡️ **Session recovery** | Keeps the bot online automatically |
| 🧩 **239+ commands** | Media, games, economy, group management |

<details>
<summary><b>👑 More about JABED</b></summary>

<br>

Everything in Your Nila — the engine, the effects, the design — is engineered and maintained by **JABED** himself. He builds Messenger automation end to end and publishes his own FCA library, **pro-vao**, for the community.

</details>

| | |
|---|---|
| 👑 **Author & Owner** | **JABED** |
| 🤖 **Bot & Repository** | Your Nila — official repository by JABED |
| 🔌 **Library** | pro-vao FCA by JABED — [npm](https://www.npmjs.com/package/pro-vao) |
| 🐙 **GitHub** | [anuashanepali-droid](https://github.com/anuashanepali-droid) |

<div align="center">

*Crafted with care by **JABED** — for the Messenger bot community.*

</div>

<img src="assets/divider.svg" alt="" width="100%"/>

<img src="assets/heading-anti-copy.svg" alt="Anti-Copy" width="100%"/>

> [!CAUTION]
> **All Rights Reserved © 2026 JABED** — copying, redistributing, or reusing Your Nila's code, branding, or assets without written permission from **JABED** is prohibited.

Proprietary — **All Rights Reserved © 2026 JABED**. See [LICENSE](LICENSE) for details.

<sub>Credits: built on the GoatBot V2 framework; upstream MIT copyright notices are retained in the license and credits files. This is an independent project by JABED and is not affiliated with Meta. Use responsibly and at your own risk.</sub>

<img src="assets/marquee.svg" alt="Your Nila by JABED · Official Repository · pro-vao" width="100%"/>

<img src="assets/footer.svg" alt="Crafted by JABED" width="100%"/>

<div align="center">

### 👀 Visitors

<img src="https://komarev.com/ghpvc/?username=anuashanepali-droid&label=Visitors&style=flat-square&color=7c3aed" alt="Visitor counter"/>

</div>
