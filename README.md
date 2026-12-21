<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0f2027,50:203a43,100:2c5364&height=220&section=header&text=pro-max%20by%20JABED&fontSize=64&fontColor=ffffff&animation=fadeIn&fontAlignY=38&desc=Official%20Fork%20by%20JABED&descAlignY=58&descSize=22" alt="pro-max by JABED" width="100%"/>

[![Typing SVG](https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=24&pause=1000&color=2C9CDB&center=true&vCenter=true&width=720&lines=Your+Nila+%E2%80%94+Messenger+Chat+Bot;239%2B+Commands+%C2%B7+Prefix+.+;Real+Avatar+Effects+%C2%B7+Music+Stickers;Powered+by+pro-vao+FCA+by+JABED)](https://github.com/anuashanepali-droid/pro-max-)

<br/>

![Node.js](https://img.shields.io/badge/Node.js-20.x-339933?style=for-the-badge&logo=node.js&logoColor=white)
![Messenger](https://img.shields.io/badge/Messenger-Bot-00B2FF?style=for-the-badge&logo=messenger&logoColor=white)
![pro-vao](https://img.shields.io/npm/v/pro-vao?style=for-the-badge&label=pro-vao&color=CB3837&logo=npm&logoColor=white)
![Commands](https://img.shields.io/badge/Commands-239%2B-8A2BE2?style=for-the-badge)
![Author](https://img.shields.io/badge/Author-JABED-FF6B6B?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)

<br/>

<img src="https://skillicons.dev/icons?i=nodejs,js,github,sqlite&theme=dark" alt="Tech Stack"/>

</div>

---

## ✨ About

**pro-max by JABED** is the official fork of the **Your Nila** Messenger chat bot, built on the GoatBot V2 framework and powered by **[pro-vao](https://www.npmjs.com/package/pro-vao)** — the Messenger FCA library created and maintained by **JABED**.

Fast, stable, and feature-rich: real Messenger avatar effects, music stickers, message effects, human-like sending, and automatic session recovery — all in one bot.

| | |
|---|---|
| 🤖 **Bot name** | Your Nila |
| ⌨️ **Prefix** | `.` |
| 🧩 **Commands** | 239+ |
| ⚙️ **Runtime** | Node.js 20.x |
| 🔌 **FCA library** | [pro-vao](https://www.npmjs.com/package/pro-vao) by JABED |
| 👑 **Author & Owner** | **JABED** |

---

## 🚀 Features

- 🎭 **Real avatar effects** — love, anger, laugh, and cry avatar text effects
- 🎵 **Music stickers & music search** — send songs, search, and play previews
- 💥 **Message effects** — love, gift wrap, celebration, and fire
- 🛡️ **Automatic session recovery** — watchdog reconnect with backoff, session checks
- 🔄 **Automatic runtime refresh** — live LightSpeed version and page-token refresh
- 🧠 **Human-like sending** — send queue, pacing, and typing indicators
- 🖼️ **Media commands** — image, video, sticker, GIF, and canvas tools
- 🎮 **Games & fun** — quizzes, rank, economy, and group entertainment
- 👥 **Group management** — admin tools, welcome/leave messages, moderation
- 🌐 **Multi-language support** — English and Bengali

---

## ⌨️ Command Highlights

```text
.provaotest avatar anger Ohho   →  real avatar effect test
.provaotest music               →  music sticker test
.provaotest effect celebration Hello
.provaotest health              →  bot health status
.help                           →  full command list
```

> Type `.help` in any chat with the bot to see every available command.

---

## 📦 Installation

```bash
git clone https://github.com/anuashanepali-droid/pro-max-.git
cd pro-max-
npm install
npm start
```

---

## ⚙️ Configuration

Set these as **environment variables** on your host (Railway / Render → Variables). Never commit secrets to GitHub and never share them with anyone.

| Variable | Description |
|---|---|
| `FB_COOKIE` | Facebook cookie / appstate for cookie login (recommended) |
| `FB_EMAIL` | Bot account email (email/password login) |
| `FB_PASSWORD` | Bot account password |
| `FB_2FA_SECRET` | Two-factor secret, if 2FA is enabled |
| `FB_LOGIN_PROXY` | Optional login-only proxy (home-IP login) |

> 🔒 **Security:** your cookie, password, and tokens are account keys. Keep them only in your host's Variables — never in chat, never in code, never in screenshots.

---

## ☁️ Deployment

### Railway (recommended)

1. Create a new project and deploy from this GitHub repository.
2. Add the environment variables above under **Variables**.
3. Deploy — the bot starts automatically with `npm start`.

### Render

1. Create a **Web Service** from this repository.
2. Build command: `npm install` · Start command: `npm start`
3. Add the environment variables, then deploy.

---

## 🔌 Powered by pro-vao

This bot runs on **[pro-vao](https://www.npmjs.com/package/pro-vao)**, the Messenger FCA library by **JABED**:

- 130+ API modules in one package
- Avatar effects, music stickers, and message effects
- Cookie login, email/password login with web fallback, checkpoint protection
- Login-only proxy support for home-IP login
- Session recovery, health checks, and update notifications

```bash
npm install pro-vao
```

---

## 👑 Author

<div align="center">

### JABED

**Author & Owner — pro-max · pro-vao**

[![GitHub](https://img.shields.io/badge/GitHub-anuashanepali--droid-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/anuashanepali-droid)
[![npm](https://img.shields.io/badge/npm-pro--vao-CB3837?style=for-the-badge&logo=npm&logoColor=white)](https://www.npmjs.com/package/pro-vao)

*Crafted with care by **JABED** — for the Messenger bot community.*

</div>

---

## 📄 License

Released under the **MIT License**. See [LICENSE](LICENSE) for details.

<sub>Credits: built on the GoatBot V2 framework; upstream MIT copyright notices are retained in the license and credits files. This is an independent project by JABED and is not affiliated with Meta. Use responsibly and at your own risk.</sub>

---

<div align="center">

### 👀 Visitors

<img src="https://komarev.com/ghpvc/?username=anuashanepali-droid&label=Visitors&style=flat-square&color=2c5364" alt="Visitor counter"/>

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:2c5364,50:203a43,100:0f2027&height=120&section=footer&animation=fadeIn" alt="footer" width="100%"/>

</div>
