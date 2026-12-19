const NAME = "settings";
const VERSION = "2.0.0";
const NICK_MAX = 50;          // নিকনেমের সর্বোচ্চ অক্ষর
const GROUP_DELAY_MS = 2000;  // প্রতি গ্রুপের মাঝে বিরতি (স্প্যাম/সাসপেন্ড ঝুঁকি কমাতে)

let nickRunning = false;
let lastNick = null; // শুধু দেখানোর জন্য, কনফিগে কিছু লেখা হয় না

const sleep = ms => new Promise(r => setTimeout(r, ms));

// fca-র callback স্টাইলের ফাংশনকে promise বানানো (১৫ সেকেন্ডে সাড়া না এলে ব্যর্থ)
function callApi(fn, ...args) {
	return new Promise((resolve, reject) => {
		const timer = setTimeout(() => reject(new Error("timeout")), 15000);
		try {
			fn(...args, (err, data) => {
				clearTimeout(timer);
				if (err) reject(err);
				else resolve(data);
			});
		} catch (e) {
			clearTimeout(timer);
			reject(e);
		}
	});
}

async function safeName(usersData, uid) {
	try {
		return (await usersData.getName(uid)) || "Unknown";
	} catch (e) {
		return "Unknown";
	}
}


// বটের আসল গ্রুপ: ফেসবুকের ইনবক্স থেকে (যেসব গ্রুপে বট এখন সত্যিই আছে)।
// ডাটাবেসে পুরনো/ছেড়ে আসা গ্রুপও জমে থাকে, তাই সেটা শুধু ব্যাকআপ হিসেবে ব্যবহার হয়।
async function getRealGroups(api, threadsData, botID) {
	try {
		const map = new Map();
		let timestamp = null;
		for (let page = 0; page < 20; page++) {
			const list = await callApi(api.getThreadList, 100, timestamp, ["INBOX"]);
			if (!Array.isArray(list) || !list.length) break;
			for (const t of list) {
				if (t && t.isGroup) {
					map.set(String(t.threadID), { threadID: String(t.threadID), name: t.name || t.threadName || "Unnamed" });
				}
			}
			if (list.length < 100) break;
			timestamp = list[list.length - 1].timestamp;
		}
		return { groups: [...map.values()], source: "Facebook" };
	} catch (e) {
		console.error("settings: getThreadList failed, using database:", e && (e.message || e.error || e));
	}

	// ব্যাকআপ: ডাটাবেস, তবে শুধু যেসব গ্রুপে বট এখনো সদস্য বলে নিশ্চিত
	const all = await threadsData.getAll();
	const groups = all
		.filter(t => t.isGroup !== false && Array.isArray(t.members))
		.filter(t => {
			const me = t.members.find(m => String(m.userID) === String(botID));
			return me && me.inGroup !== false;
		})
		.map(t => ({ threadID: String(t.threadID), name: t.threadName || "Unnamed" }));
	return { groups, source: "database" };
}

module.exports = {
	config: {
		name: NAME,
		version: VERSION,
		author: "JABED VAO",
		countDown: 5,
		role: 2, // Only bot owner can use
		shortDescription: {
			vi: "Bảng điều khiển cài đặt bot",
			en: "Bot configuration panel"
		},
		longDescription: {
			vi: "Bảng điều khiển cài đặt và quản lý bot",
			en: "Configuration and management panel for the bot"
		},
		category: "SYSTEM",
		guide: {
			vi: "Gửi lệnh để xem bảng điều khiển",
			en: "Send command to view control panel"
		}
	},

	langs: {
		vi: {
			panelTitle: "🛠 | Bảng Điều Khiển Bot | 🛠",
			settingsTitle: "=== Quản Lý Cài Đặt ===",
			activityTitle: "=== Quản Lý Hoạt Động ===",
			option1: "[1] Tiền tố lệnh",
			option2: "[2] Tên bot (đổi biệt danh ở mọi nhóm)",
			option3: "[3] Danh sách admin",
			option4: "[4] Ngôn ngữ",
			option5: "[5] Tự động khởi động lại",
			option6: "[6] Kiểm tra phiên bản",
			option7: "[7] Danh sách người dùng bị cấm",
			option8: "[8] Danh sách nhóm bị cấm",
			option9: "[9] Gửi thông báo tới tất cả nhóm",
			option10: "[10] Tìm UID theo tên",
			option11: "[11] Tìm ID nhóm theo tên",
			option12: "[12] Đổi biểu tượng nhóm",
			option13: "[13] Đổi tên nhóm",
			option14: "[14] Xem thông tin nhóm",
			option15: "[15] Danh sách nhóm thật của bot",
			selectPrompt: "-> Để chọn, phản hồi tin nhắn này với số tương ứng <-",
			autoRestart: "[⚜️] Bot sẽ tự động khởi động lại lúc 12:00 trưa",
			currentVersion: "[⚜️] Phiên bản hiện tại: ",
			bannedUsers: "[⚜️] Hiện có %1 người dùng bị cấm\n\n%2",
			bannedThreads: "[⚜️] Hiện có %1 nhóm bị cấm\n\n%2",
			announcementPrompt: "[⚜️] Phản hồi với nội dung bạn muốn gửi tới tất cả nhóm",
			findUidPrompt: "[⚜️] Phản hồi với tên người dùng để tìm UID",
			findThreadPrompt: "[⚜️] Phản hồi với tên nhóm để tìm ID",
			emojiPrompt: "[⚜️] Phản hồi với biểu tượng bạn muốn đổi",
			namePrompt: "[⚜️] Phản hồi với tên nhóm mới",
			announcementSent: "[⚜️] Đã gửi thông báo tới: %1 nhóm\n\n[⚜️] Thất bại: %2 nhóm",
			threadInfo: "✨ Tên: %1\n🤖 ID nhóm: %2\n👀 Chế độ phê duyệt: %3\n🧠 Biểu tượng: %4\n👉 Thông tin: %5 thành viên\n👦 Nam: %6 thành viên\n👩‍🦰 Nữ: %7 thành viên\nVới %8 quản trị viên\n🕵️‍♀️ Tổng số tin nhắn: %9\n",
			noResult: "Không tìm thấy kết quả nào phù hợp",
			botNamePrompt: "[⚜️] Biệt danh hiện tại: %1\n\nPhản hồi tin nhắn này với biệt danh mới, bot sẽ đổi ở tất cả các nhóm.",
			botNameEmpty: "[⚜️] Biệt danh không được để trống.",
			botNameTooLong: "[⚜️] Biệt danh quá dài (tối đa %1 ký tự).",
			botNameBusy: "[⚜️] Đang đổi biệt danh, vui lòng chờ xong.",
			botNameStart: "[⚜️] Biệt danh mới: %1\n⏳ Đang đổi ở %2 nhóm (nguồn: %3), vui lòng chờ...",
			groupsCount: "📊 Số nhóm thật của bot: %1",
			groupsList: "[⚜️] Số nhóm thật của bot: %1 (nguồn: %2)\n\n%3",
			botNameDone: "[⚜️] Hoàn tất đổi biệt danh: %1\n\n✅ Thành công: %2 nhóm\n❌ Thất bại: %3 nhóm%4"
		},
		en: {
			panelTitle: "🛠 | Bot Configuration Panel | 🛠",
			settingsTitle: "=== Settings Management ===",
			activityTitle: "=== Activity Management ===",
			option1: "[1] Prefix",
			option2: "[2] Bot name (changes nickname in all groups)",
			option3: "[3] Admin list",
			option4: "[4] Language",
			option5: "[5] Auto-restart",
			option6: "[6] Check updates",
			option7: "[7] Banned users list",
			option8: "[8] Banned groups list",
			option9: "[9] Send announcement to all groups",
			option10: "[10] Find UID by username",
			option11: "[11] Find group ID by name",
			option12: "[12] Change group emoji",
			option13: "[13] Change group name",
			option14: "[14] View group info",
			option15: "[15] Bot's real groups (count & list)",
			selectPrompt: "-> To select, reply to this message with a number <-",
			autoRestart: "[⚜️] Bot will auto-restart at 12:00 PM",
			currentVersion: "[⚜️] Current bot version: ",
			bannedUsers: "[⚜️] Currently %1 banned users\n\n%2",
			bannedThreads: "[⚜️] Currently %1 banned groups\n\n%2",
			announcementPrompt: "[⚜️] Reply with the message you want to send to all groups",
			findUidPrompt: "[⚜️] Reply with the username to find UID",
			findThreadPrompt: "[⚜️] Reply with the group name to find ID",
			emojiPrompt: "[⚜️] Reply with the emoji to change",
			namePrompt: "[⚜️] Reply with the new group name",
			announcementSent: "[⚜️] Successfully sent to: %1 groups\n\n[⚜️] Failed: %2 groups",
			threadInfo: "✨ Name: %1\n🤖 Group ID: %2\n👀 Approval: %3\n🧠 Emoji: %4\n👉 Info: %5 members\n👦 Male: %6 members\n👩‍🦰 Female: %7 members\nWith %8 admins\n🕵️‍♀️ Total messages: %9\n",
			noResult: "There is no result with your input",
			botNamePrompt: "[⚜️] Current nickname: %1\n\nReply to this message with the new nickname. The bot will change it in all groups.",
			botNameEmpty: "[⚜️] Nickname can't be empty.",
			botNameTooLong: "[⚜️] Nickname is too long (max %1 characters).",
			botNameBusy: "[⚜️] A nickname change is already running, please wait.",
			botNameStart: "[⚜️] New nickname: %1\n⏳ Changing in %2 groups (source: %3), please wait...",
			groupsCount: "📊 Bot's real groups: %1",
			groupsList: "[⚜️] Bot's real groups: %1 (source: %2)\n\n%3",
			botNameDone: "[⚜️] Nickname update finished: %1\n\n✅ Success: %2 groups\n❌ Failed: %3 groups%4"
		}
	},

	onStart: async function ({ api, event, message, threadsData, getLang }) {
		// প্যানেল খোলার সময় বট নিজে খোঁজ করে আসল গ্রুপ সংখ্যা বের করে
		let countLine = null;
		try {
			const { groups, source } = await getRealGroups(api, threadsData, String(api.getCurrentUserID()));
			countLine = getLang("groupsCount", groups.length) + (source === "Facebook" ? "" : " ⚠️ (Facebook lookup failed, from database)");
		} catch (e) {}

		const panelMessage = [
			getLang("panelTitle"),
			countLine,
			getLang("settingsTitle"),
			getLang("option1"),
			getLang("option2"),
			getLang("option3"),
			getLang("option4"),
			getLang("option5"),
			getLang("activityTitle"),
			getLang("option6"),
			getLang("option7"),
			getLang("option8"),
			getLang("option9"),
			getLang("option10"),
			getLang("option11"),
			getLang("option12"),
			getLang("option13"),
			getLang("option14"),
			getLang("option15"),
			getLang("selectPrompt")
		].filter(Boolean).join("\n");

		return message.reply(panelMessage, (err, info) => {
			if (err || !info) return;
			global.GoatBot.onReply.set(info.messageID, {
				commandName: NAME,
				author: event.senderID,
				type: "choose"
			});
		});
	},

	onReply: async function ({ api, event, message, Reply, threadsData, usersData, getLang }) {
		const { type, author } = Reply;
		if (String(author) !== String(event.senderID)) return;

		// পরের ধাপে রিপ্লাই নেওয়ার জন্য প্রম্পট পাঠানো
		const askNext = (text, nextType) => message.reply(text, (err, info) => {
			if (err || !info) return;
			global.GoatBot.onReply.set(info.messageID, {
				commandName: NAME,
				author: event.senderID,
				type: nextType
			});
		});

		const config = global.GoatBot.config;

		switch (type) {
			case "choose": {
				const choice = String(event.body || "").trim();
				switch (choice) {
					case "1":
						return message.reply(`Bot prefix: ${config.prefix}`);

					case "2": {
						const current = lastNick || "(not set)";
						return askNext(getLang("botNamePrompt", current), "changeBotName");
					}

					case "3": {
						const admins = config.adminBot || [];
						const adminList = [];
						for (const adminID of admins) {
							adminList.push(`${await safeName(usersData, adminID)} - ${adminID}`);
						}
						return message.reply(`[⚜️] Admin List [⚜️]\n\n${adminList.join("\n") || "-"}`);
					}

					case "4":
						return message.reply(`Language: ${config.language}`);

					case "5": {
						if (config.autoRestart) {
							return message.reply(`[⚜️] Auto-restart: ${JSON.stringify(config.autoRestart)}`);
						}
						return message.reply(getLang("autoRestart"));
					}

					case "6":
						return message.reply(getLang("currentVersion") + VERSION);

					case "7": {
						const all = await usersData.getAll();
						const banned = all.filter(u => u.banned && u.banned.status);
						const list = banned.map((u, i) =>
							`${i + 1}. ${u.name || "Unknown"}\n[⚜️] UID: ${u.userID}\nReason: ${u.banned.reason || "-"}`);
						return message.reply(getLang("bannedUsers", banned.length, list.join("\n\n")));
					}

					case "8": {
						const all = await threadsData.getAll();
						const banned = all.filter(t => t.banned && t.banned.status);
						const list = banned.map((t, i) =>
							`${i + 1}. ${t.threadName || "Unknown"}\n[⚜️] TID: ${t.threadID}\nReason: ${t.banned.reason || "-"}`);
						return message.reply(getLang("bannedThreads", banned.length, list.join("\n\n")));
					}

					case "9":
						return askNext(getLang("announcementPrompt"), "sendAnnouncement");
					case "10":
						return askNext(getLang("findUidPrompt"), "findUid");
					case "11":
						return askNext(getLang("findThreadPrompt"), "findThread");
					case "12":
						return askNext(getLang("emojiPrompt"), "changeEmoji");
					case "13":
						return askNext(getLang("namePrompt"), "changeName");

					case "14": {
						const threadInfo = await threadsData.get(event.threadID);
						const members = (threadInfo.members || []).filter(m => m.inGroup !== false);
						let maleCount = 0;
						let femaleCount = 0;
						for (const member of members) {
							try {
								const u = await usersData.get(member.userID);
								if (u && u.gender === "MALE") maleCount++;
								else if (u && u.gender === "FEMALE") femaleCount++;
							} catch (e) {}
						}
						return message.reply(getLang("threadInfo",
							threadInfo.threadName || "-",
							event.threadID,
							threadInfo.approvalMode ? "on" : "off",
							threadInfo.emoji || "-",
							members.length,
							maleCount,
							femaleCount,
							(threadInfo.adminIDs || []).length,
							threadInfo.messageCount != null ? threadInfo.messageCount : "N/A"
						));
					}

					case "15": {
						const { groups, source } = await getRealGroups(api, threadsData, String(api.getCurrentUserID()));
						const lines = groups.slice(0, 60).map((g, i) => `${i + 1}. ${g.name} - ${g.threadID}`);
						if (groups.length > 60) lines.push(`...+${groups.length - 60}`);
						return message.reply(getLang("groupsList", groups.length, source, lines.join("\n") || "-"));
					}

					default:
						return message.reply(getLang("noResult"));
				}
			}

			// ---- বটের নিকনেম: সব গ্রুপে পরিবর্তন ----
			case "changeBotName": {
				const nick = String(event.body || "").trim();
				if (!nick) return message.reply(getLang("botNameEmpty"));
				if (nick.length > NICK_MAX) return message.reply(getLang("botNameTooLong", NICK_MAX));
				if (nickRunning) return message.reply(getLang("botNameBusy"));

				nickRunning = true;
				try {
					const botID = String(api.getCurrentUserID());
					const { groups: found, source } = await getRealGroups(api, threadsData, botID);

					// যে গ্রুপে কমান্ড দিয়েছেন সেটা আগে
					const groups = found.slice().sort((x, y) =>
						(String(y.threadID) === String(event.threadID)) - (String(x.threadID) === String(event.threadID)));

					lastNick = nick;
					await message.reply(getLang("botNameStart", nick, groups.length, source));

					let ok = 0;
					const failed = [];
					for (const t of groups) {
						try {
							await callApi(api.changeNickname, nick, t.threadID, botID);
							ok++;
						} catch (e) {
							failed.push(t.threadID);
							console.error(`settings: nickname failed in ${t.threadID}:`, e && (e.message || e.error || e));
						}
						await sleep(GROUP_DELAY_MS);
					}

					const failText = failed.length
						? "\n\n⚠️ Failed IDs:\n" + failed.slice(0, 10).join("\n") + (failed.length > 10 ? `\n...+${failed.length - 10}` : "")
						: "";
					const doneText = getLang("botNameDone", nick, ok, failed.length, failText);
					try {
						return await message.reply(doneText);
					} catch (e) {
						return api.sendMessage(doneText, event.threadID);
					}
				} finally {
					nickRunning = false;
				}
			}

			case "sendAnnouncement": {
				const { groups } = await getRealGroups(api, threadsData, String(api.getCurrentUserID()));
				const senderName = await safeName(usersData, event.senderID);
				let successCount = 0;
				const failedThreads = [];

				for (const thread of groups) {
					if (String(thread.threadID) === String(event.threadID)) continue;
					try {
						// অন্য গ্রুপে পাঠাতে api.sendMessage লাগে (message.send শুধু বর্তমান গ্রুপে যায়)
						await callApi(api.sendMessage, `[⚜️] Announcement from admin ${senderName}\n\n${event.body}`, thread.threadID);
						successCount++;
					} catch (e) {
						failedThreads.push(thread.threadID);
					}
					await sleep(GROUP_DELAY_MS);
				}

				return message.reply(getLang("announcementSent", successCount, failedThreads.length));
			}

			case "findUid": {
				try {
					const name = String(event.body || "").trim();
					const users = await callApi(api.getUserID, name);
					let result = "";
					for (const user of users || []) {
						result += `Name: ${user.name}\nUID: ${user.userID}\n\n`;
					}
					return message.reply(result || getLang("noResult"));
				} catch (e) {
					return message.reply(getLang("noResult"));
				}
			}

			case "findThread": {
				try {
					const name = String(event.body || "").toLowerCase().trim();
					const allThreads = await threadsData.getAll();
					const found = allThreads
						.filter(t => (t.threadName || "").toLowerCase().includes(name))
						.map((t, i) => `${i + 1}. ${t.threadName} - ${t.threadID}`);
					return message.reply(found.length ? found.join("\n") : getLang("noResult"));
				} catch (e) {
					return message.reply(getLang("noResult"));
				}
			}

			case "changeEmoji": {
				try {
					await callApi(api.changeThreadEmoji, String(event.body || "").trim(), event.threadID);
					return message.reply(`[⚜️] Successfully changed emoji to: ${event.body}`);
				} catch (e) {
					return message.reply("[⚜️] An error occurred");
				}
			}

			case "changeName": {
				try {
					await callApi(api.setTitle, String(event.body || "").trim(), event.threadID);
					return message.reply(`[⚜️] Changed group name to ${event.body}`);
				} catch (e) {
					return message.reply("[⚜️] An error occurred");
				}
			}
		}
	}
};
