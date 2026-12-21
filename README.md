<div align="center">

<img src="https://capsule-render.vercel.app/api?type=venom&color=0:0D1117,35:1a0533,70:3b0764,100:0ea5e9&height=280&section=header&text=pro-max%20by%20JABED&fontSize=72&fontColor=ffffff&animation=fadeIn&fontAlignY=42&desc=Official%20Fork%20by%20JABED&descAlignY=62&descSize=24&descFontColor=a5f3fc" alt="pro-max by JABED — Official Fork by JABED" width="100%"/>

<a href="https://github.com/anuashanepali-droid/pro-max-">
  <img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=700&size=26&duration=2600&pause=900&color=22D3EE&center=true&vCenter=true&width=820&height=44&lines=Your+Nila+%E2%80%94+Messenger+Chat+Bot;239%2B+Commands+%C2%B7+Prefix+.+;Avatar+Effects+%C2%B7+Music+Stickers+%C2%B7+Message+Effects;Powered+by+pro-vao+FCA+by+JABED" alt="Typing animation"/>
</a>

<br/>

<img src="https://img.shields.io/badge/Node.js-20.x-0D1117?style=for-the-badge&logo=node.js&logoColor=3fb950&labelColor=161B22" alt="Node.js 20.x"/>
<img src="https://img.shields.io/badge/Messenger-Bot-0D1117?style=for-the-badge&logo=messenger&logoColor=00B2FF&labelColor=161B22" alt="Messenger Bot"/>
<a href="https://www.npmjs.com/package/pro-vao"><img src="https://img.shields.io/npm/v/pro-vao?style=for-the-badge&label=pro-vao&color=0D1117&logo=npm&logoColor=CB3837&labelColor=161B22" alt="pro-vao on npm"/></a>
<img src="https://img.shields.io/badge/Commands-239%2B-0D1117?style=for-the-badge&logo=terminal&logoColor=a78bfa&labelColor=161B22" alt="239+ commands"/>
<img src="https://img.shields.io/badge/Author-JABED-0D1117?style=for-the-badge&logo=github&logoColor=facc15&labelColor=161B22" alt="Author JABED"/>
<img src="https://img.shields.io/badge/License-MIT-0D1117?style=for-the-badge&logo=opensourceinitiative&logoColor=22d3ee&labelColor=161B22" alt="MIT License"/>

<br/><br/>

<img src="https://skillicons.dev/icons?i=nodejs,js,github,sqlite,railway&theme=dark&perline=5" alt="Tech stack"/>

</div>

<img src="https://capsule-render.vercel.app/api?type=slice&color=0:0ea5e9,50:7c3aed,100:0D1117&height=70&section=header&text=&fontSize=1" alt="divider" width="100%"/>

## ⚡ Overview

**pro-max by JABED** is the **official fork** of **Your Nila**, a next-generation Messenger chat bot powered by **[pro-vao](https://www.npmjs.com/package/pro-vao)** — the Messenger FCA library designed, built, and maintained by **JABED**.

One bot. 239+ commands. Real Messenger effects, music, media, games, group management, and self-healing session recovery — engineered to stay online.

<table>
  <tr>
    <td align="center" width="33%">
      <h3>🤖 Your Nila</h3>
      <p>Messenger chat bot<br/>Prefix <code>.</code> · Node.js 20.x</p>
    </td>
    <td align="center" width="33%">
      <h3>🧩 239+ Commands</h3>
      <p>Media · Games · Economy<br/>Group tools · AI utilities</p>
    </td>
    <td align="center" width="33%">
      <h3>🔌 pro-vao FCA</h3>
      <p>130+ API modules<br/>by <b>JABED</b> · on npm</p>
    </td>
  </tr>
</table>

## 🚀 Feature Grid

<table>
  <tr>
    <td width="50%">
      <h4>🎭 Avatar Effects</h4>
      <p>Messenger avatar text effects — love, anger, laugh, cry — with pop-up animation and tap-to-replay.</p>
    </td>
    <td width="50%">
      <h4>🎵 Music Stickers</h4>
      <p>Real music sticker cards, song search, and instant audio previews inside chat.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <h4>💥 Message Effects</h4>
      <p>Love, gift wrap, celebration, and fire power-up effects on any message.</p>
    </td>
    <td width="50%">
      <h4>🛡️ Session Recovery</h4>
      <p>Watchdog reconnect with backoff, health checks, checkpoint protection, and automatic runtime refresh.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <h4>🧠 Human-Like Sending</h4>
      <p>Send queue, smart pacing, typing indicators, and duplicate-event filtering.</p>
    </td>
    <td width="50%">
      <h4>👥 Group Management</h4>
      <p>Admin tools, welcome/leave messages, moderation, rank, and economy systems.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <h4>🖼️ Media Engine</h4>
      <p>Image, video, sticker, GIF, and canvas-generated artwork commands.</p>
    </td>
    <td width="50%">
      <h4>🌐 Multi-Language</h4>
      <p>English and Bengali command support with per-group language settings.</p>
    </td>
  </tr>
</table>

## 🏗️ Architecture

```mermaid
flowchart LR
    U[👤 Messenger Users] -->|commands| FB[💬 Messenger]
    FB -->|MQTT events| FCA[🔌 pro-vao FCA<br/>by JABED]
    FCA --> CORE[🤖 pro-max Core<br/>Your Nila]
    CORE --> CMD[🧩 239+ Commands]
    CORE --> DB[(🗄️ SQLite)]
    CORE -->|replies + effects| FCA
    FCA -->|avatar · music · effects| FB
    HOST[☁️ Railway / Render] -.->|hosts| CORE
```

## ⌨️ Command Highlights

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

## 📦 Installation

```bash
git clone https://github.com/anuashanepali-droid/pro-max-.git
cd pro-max-
npm install
npm start
```

<details>
<summary><b>⚙️ Configuration — environment variables</b></summary>

<br/>

Set these in your host's **Variables** (Railway / Render). Never commit secrets to GitHub and never share them with anyone.

| Variable | Description |
|---|---|
| `FB_COOKIE` | Facebook cookie / appstate for cookie login (recommended) |
| `FB_EMAIL` | Bot account email (email/password login) |
| `FB_PASSWORD` | Bot account password |
| `FB_2FA_SECRET` | Two-factor secret, if 2FA is enabled |
| `FB_LOGIN_PROXY` | Optional login-only proxy for home-IP login |

> 🔒 **Security:** your cookie, password, and tokens are account keys. Keep them only in your host's Variables — never in chat, never in code, never in screenshots.

</details>

<details>
<summary><b>☁️ Deployment — Railway &amp; Render</b></summary>

<br/>

**Railway (recommended)**

1. Create a new project and deploy from this GitHub repository.
2. Add the environment variables under **Variables**.
3. Deploy — the bot starts automatically with `npm start`.

**Render**

1. Create a **Web Service** from this repository.
2. Build command: `npm install` · Start command: `npm start`
3. Add the environment variables, then deploy.

</details>

<details>
<summary><b>🔌 Powered by pro-vao — the FCA by JABED</b></summary>

<br/>

This bot runs on **[pro-vao](https://www.npmjs.com/package/pro-vao)**, the Messenger FCA library by **JABED**:

- 130+ API modules in one package
- Avatar effects, music stickers, and message effects
- Cookie login, email/password login with web fallback, checkpoint protection
- Login-only proxy support for home-IP login
- Session recovery, health checks, and update notifications

```bash
npm install pro-vao
```

</details>

## 🗺️ Roadmap

- [x] pro-vao FCA published on npm
- [x] 239+ commands running on Railway
- [x] Message effects rendering live
- [x] Automatic session recovery & health monitoring
- [ ] Avatar effect rendering from the bot account
- [ ] Music sticker card rendering from the bot account
- [ ] One-click deploy template

<img src="https://capsule-render.vercel.app/api?type=slice&color=0:0D1117,50:7c3aed,100:0ea5e9&height=70&section=footer&text=&fontSize=1" alt="divider" width="100%"/>

## 👑 Author

<div align="center">

### JABED

**Author & Owner — pro-max · pro-vao**

<a href="https://github.com/anuashanepali-droid"><img src="https://img.shields.io/badge/GitHub-anuashanepali--droid-0D1117?style=for-the-badge&logo=github&logoColor=white&labelColor=161B22" alt="GitHub"/></a>
<a href="https://www.npmjs.com/package/pro-vao"><img src="https://img.shields.io/badge/npm-pro--vao-0D1117?style=for-the-badge&logo=npm&logoColor=CB3837&labelColor=161B22" alt="npm pro-vao"/></a>

<br/><br/>

<img height="170" src="https://github-readme-stats.vercel.app/api?username=anuashanepali-droid&show_icons=true&theme=tokyonight&hide_border=true&bg_color=0D1117&title_color=22d3ee&icon_color=a78bfa&text_color=c9d1d9" alt="JABED GitHub stats"/>
<img height="170" src="https://github-readme-stats.vercel.app/api/top-langs/?username=anuashanepali-droid&layout=compact&theme=tokyonight&hide_border=true&bg_color=0D1117&title_color=22d3ee&text_color=c9d1d9" alt="Top languages"/>

<br/>

<img src="https://streak-stats.demolab.com/?user=anuashanepali-droid&theme=tokyonight&hide_border=true&background=0D1117&ring=22d3ee&fire=a78bfa&currStreakLabel=22d3ee" alt="GitHub streak"/>

<br/>

<img src="https://github-readme-activity-graph.vercel.app/graph?username=anuashanepali-droid&theme=tokyo-night&hide_border=true&bg_color=0D1117&color=22d3ee&line=a78bfa&point=ffffff&area=true&area_color=7c3aed" alt="Contribution activity graph" width="100%"/>

<br/>

<img src="https://github-profile-trophy.vercel.app/?username=anuashanepali-droid&theme=tokyonight&no-frame=true&no-bg=true&column=7&margin-w=8" alt="GitHub trophies"/>

*Crafted with care by **JABED** — for the Messenger bot community.*

</div>

## 📄 License

Released under the **MIT License**. See [LICENSE](LICENSE) for details.

<sub>Credits: built on the GoatBot V2 framework; upstream MIT copyright notices are retained in the license and credits files. This is an independent project by JABED and is not affiliated with Meta. Use responsibly and at your own risk.</sub>

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0ea5e9,50:3b0764,100:0D1117&height=140&section=footer&animation=fadeIn" alt="footer" width="100%"/>

### 👀 Visitors

<img src="https://komarev.com/ghpvc/?username=anuashanepali-droid&label=Visitors&style=for-the-badge&color=7c3aed" alt="Visitor counter"/>

</div>
