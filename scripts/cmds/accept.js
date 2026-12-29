const moment = require("moment-timezone");

function parseBody(raw) {
  if (raw && typeof raw === "object") return raw;
  const text = String(raw || "").replace(/^for\s*\(;;\);/, "").trim();
  return JSON.parse(text);
}

function checkError(data) {
  if (!data || typeof data !== "object") throw new Error("Bad response");
  if (data.errors) throw new Error(JSON.stringify(data.errors));
  if (data.error) throw new Error(JSON.stringify(data.error));
  return data;
}

async function fetchPage(api, cursor, seen) {
  seen = seen || [];
  if (typeof api.httpPost === "function") {
    try {
      let cur = cursor || null;
      for (let i = 0; i < 3; i++) {
        const variables = { scale: 3 };
        if (cur) variables.cursor = cur;
        const raw = await api.httpPost("https://www.facebook.com/api/graphql/", {
          av: api.getCurrentUserID(),
          fb_api_req_friendly_name: "FriendingCometFriendRequestsRootQueryRelayPreloader",
          fb_api_caller_class: "RelayModern",
          doc_id: "4499164963466303",
          variables: JSON.stringify(variables)
        });
        const data = checkError(parseBody(raw));
        const connection = data.data && data.data.viewer && data.data.viewer.friending_possibilities;
        if (!connection || !Array.isArray(connection.edges)) break;
        const pageInfo = connection.page_info || {};
        const list = connection.edges.map(edge => ({
          id: edge.node.id,
          name: edge.node.name,
          url: edge.node.url || "",
          time: edge.time
        })).filter(user => user.id && !seen.includes(String(user.id)));
        const hasNextPage = pageInfo.has_next_page !== undefined
          ? !!(pageInfo.has_next_page && pageInfo.end_cursor)
          : connection.edges.length > 0;
        if (list.length > 0 || !hasNextPage || !pageInfo.end_cursor) {
          return { list, hasNextPage, cursor: pageInfo.end_cursor || null };
        }
        cur = pageInfo.end_cursor;
      }
    } catch (e) {
      if (typeof api.getPendingRequests !== "function") throw e;
    }
  }
  const requests = await api.getPendingRequests();
  const list = (requests || []).map(user => ({
    id: user.id || user.userID,
    name: user.name,
    url: user.url || "",
    time: user.time
  })).filter(user => user.id && !seen.includes(String(user.id)));
  return { list, hasNextPage: list.length > 0, cursor: null };
}

async function addFriend(api, id) {
  if (api.friend && typeof api.friend.accept === "function") {
    try {
      await api.friend.accept(id);
      return;
    } catch (e) {
      if (typeof api.httpPost !== "function") throw e;
    }
  }
  const raw = await api.httpPost("https://www.facebook.com/api/graphql/", {
    av: api.getCurrentUserID(),
    fb_api_req_friendly_name: "FriendingCometFriendRequestConfirmMutation",
    fb_api_caller_class: "RelayModern",
    doc_id: "24630768433181357",
    variables: JSON.stringify({
      input: {
        friend_requester_id: id,
        friending_channel: "FRIENDS_HOME_MAIN",
        actor_id: api.getCurrentUserID(),
        client_mutation_id: Math.round(Math.random() * 19).toString()
      },
      scale: 3
    })
  });
  checkError(parseBody(raw));
}

async function delFriend(api, id) {
  if (typeof api.httpPost === "function") {
    try {
      const raw = await api.httpPost("https://www.facebook.com/api/graphql/", {
        av: api.getCurrentUserID(),
        fb_api_req_friendly_name: "FriendingCometFriendRequestDeleteMutation",
        fb_api_caller_class: "RelayModern",
        doc_id: "4108254489275063",
        variables: JSON.stringify({
          input: {
            friend_requester_id: id,
            friending_channel: "FRIENDS_HOME_MAIN",
            actor_id: api.getCurrentUserID(),
            client_mutation_id: Math.round(Math.random() * 19).toString()
          },
          scale: 3
        })
      });
      checkError(parseBody(raw));
      return;
    } catch (e) {
      if (typeof api.handleFriendRequest !== "function") throw e;
    }
  }
  await api.handleFriendRequest(id, false);
}

function buildListText(listRequest, pageNum) {
  let msg = `📄 Page ${pageNum}\n`;
  let i = 0;
  for (const user of listRequest) {
    i++;
    msg += `\n${i}. Name: ${user.name}`
      + `\nID: ${user.id}`
      + `\nUrl: ${String(user.url).replace("www.facebook", "fb")}`
      + `\nTime: ${user.time ? moment(user.time * 1000).tz("Asia/Dhaka").format("DD/MM/YYYY HH:mm:ss") : "-"}\n`;
  }
  return msg;
}

async function sendPage({ api, event, commandName, threadID, page, pageNum, author, seen }) {
  const text = buildListText(page.list, pageNum);
  const footer = `\nReply <add: del> <number: or "all"> to take action.` +
    (page.hasNextPage ? `\nOr react to this message to jump to the next batch.` : `\n(This is the last batch — no more pending requests.)`);

  return new Promise((resolve) => {
    api.sendMessage(`${text}${footer}`, threadID, (err, info) => {
      if (err || !info) return resolve(null);
      const context = {
        commandName,
        messageID: info.messageID,
        listRequest: page.list,
        cursor: page.cursor,
        hasNextPage: page.hasNextPage,
        pageNum,
        author,
        seen: seen.concat(page.list.map(user => String(user.id)))
      };
      global.GoatBot.onReply.set(info.messageID, context);
      if (global.GoatBot.onReaction) global.GoatBot.onReaction.set(info.messageID, context);
      resolve(info);
    }, event.messageID);
  });
}

module.exports = {
  config: {
    name: "accept",
    aliases: ["acp"],
    version: "2.1",
    author: "JABED",
    countDown: 8,
    role: 2,
    shortDescription: "accept friend requests",
    longDescription: "accept or delete pending friend requests",
    category: "Utility",
    guide: { en: "{pn}" }
  },

  onStart: async function ({ event, api, commandName }) {
    let page;
    try {
      page = await fetchPage(api, null, []);
    } catch (e) {
      return api.sendMessage("Failed to load pending friend requests.", event.threadID, event.messageID);
    }
    if (!page.list.length) {
      return api.sendMessage("No pending friend requests found.", event.threadID, event.messageID);
    }
    await sendPage({
      api, event, commandName,
      threadID: event.threadID,
      page,
      pageNum: 1,
      author: event.senderID,
      seen: []
    });
  },

  onReaction: async function ({ event, Reaction, api, commandName }) {
    const ctx = Reaction;
    if (!ctx || ctx.author !== event.userID) return;
    if (!ctx.hasNextPage) {
      return api.sendMessage("এটাই শেষ ব্যাচ — আর কোনো pending request নেই।", event.threadID);
    }
    let page;
    try {
      page = await fetchPage(api, ctx.cursor, ctx.seen || []);
    } catch (e) {
      return api.sendMessage("পরের ব্যাচ আনতে গিয়ে সমস্যা হয়েছে।", event.threadID);
    }
    if (!page.list.length) {
      return api.sendMessage("এটাই শেষ ব্যাচ — আর কোনো pending request নেই।", event.threadID);
    }
    global.GoatBot.onReply.delete(ctx.messageID);
    if (global.GoatBot.onReaction) global.GoatBot.onReaction.delete(ctx.messageID);
    await sendPage({
      api, event, commandName,
      threadID: event.threadID,
      page,
      pageNum: ctx.pageNum + 1,
      author: ctx.author,
      seen: ctx.seen || []
    });
  },

  onReply: async function ({ Reply, event, api, commandName }) {
    const ctx = Reply;
    const { author, listRequest, messageID } = ctx;
    if (author !== event.senderID) return;

    const args = event.body.replace(/ +/g, " ").toLowerCase().split(" ").filter(Boolean);
    if (args[0] !== "add" && args[0] !== "del") {
      return api.sendMessage('Please reply <add: del> <target number: or "all">', event.threadID, event.messageID);
    }

    const isAll = args[1] === "all";
    const targetIDs = isAll
      ? listRequest.map((user, i) => i + 1)
      : args.slice(1);

    const success = [];
    const failed = [];

    for (const stt of targetIDs) {
      const user = listRequest[parseInt(stt) - 1];
      if (!user) {
        failed.push(`Can't find stt ${stt} in the list`);
        continue;
      }
      try {
        if (args[0] === "add") await addFriend(api, user.id);
        else await delFriend(api, user.id);
        success.push(user.name);
      } catch (e) {
        failed.push(user.name);
      }
    }

    if (success.length === 0) {
      return api.sendMessage("Invalid response, or nothing was processed successfully.", event.threadID, event.messageID);
    }

    const resultMsg = `» The ${args[0] === "add" ? "friend request" : "friend request deletion"} processed for ${success.length} people:\n\n${success.join("\n")}` +
      (failed.length > 0 ? `\n\n» The following ${failed.length} people encountered errors:\n${failed.join("\n")}` : "");
    api.sendMessage(resultMsg, event.threadID, event.messageID);

    if (isAll) {
      global.GoatBot.onReply.delete(messageID);
      if (global.GoatBot.onReaction) global.GoatBot.onReaction.delete(messageID);
      api.unsendMessage(messageID);

      if (!ctx.hasNextPage) {
        return api.sendMessage("সব pending friend request প্রসেস করা শেষ — আর কোনো ব্যাচ নেই।", event.threadID);
      }
      let page;
      try {
        page = await fetchPage(api, ctx.cursor, ctx.seen || []);
      } catch (e) {
        return api.sendMessage("পরের ব্যাচ আনতে গিয়ে সমস্যা হয়েছে।", event.threadID);
      }
      if (!page.list.length) {
        return api.sendMessage("সব pending friend request প্রসেস করা শেষ — আর কোনো ব্যাচ নেই।", event.threadID);
      }
      await sendPage({
        api, event, commandName,
        threadID: event.threadID,
        page,
        pageNum: ctx.pageNum + 1,
        author,
        seen: ctx.seen || []
      });
    } else {
      global.GoatBot.onReply.set(messageID, ctx);
      if (global.GoatBot.onReaction) global.GoatBot.onReaction.set(messageID, ctx);
    }
  }
};
