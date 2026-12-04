// Employer99: Cloudflare Worker for login, bot-only link promo posts (max 5 posting users),
// new-member mentions, 8-15 minute post digests, and owner-only engagement analytics (KV binding: DB)
// Secrets: BOT_TOKEN, WEBHOOK_SECRET
// Variables: ALLOWED_ORIGIN, BOT_USERNAME (default Employer99_bot), OWNER_TELEGRAM_ID (optional numeric Telegram user ID)
// wrangler.toml cron example: [triggers] crons = ["*/10 * * * *"] # runs every 10 min (inside the 8–15 min window)
const enc = new TextEncoder();
const MAX_POSTING_USERS = 5;
const POST_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 1 week auto-expiry

export default {
  async fetch(req, env, ctx) {
    const p = new URL(req.url).pathname;
    const cors = {
      "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS"
    };
    const json = (o, s = 200) => new Response(JSON.stringify(o), {
      status: s,
      headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" }
    });
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });

    try {
      if (req.method === "POST" && p === "/webhook/" + env.WEBHOOK_SECRET) {
        return json(await webhook(await req.json(), env));
      }
      if (req.method === "POST" && p === "/login") {
        return json(await login(await req.json(), env));
      }
      if (req.method === "POST" && p === "/posts") {
        return json(await getPostsHandler(await req.json(), env));
      }
    } catch (e) {
      return json({ error: "server error" }, 500);
    }
    return json({ error: "not found" }, 404);
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(runTenMinutePostDigest(env));
  }
};

async function tg(env, method, params) {
  const r = await fetch("https://api.telegram.org/bot" + env.BOT_TOKEN + "/" + method, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params)
  });
  return r.json();
}

const getUsers = async env => JSON.parse((await env.DB.get("users")) || "[]");
const filterActivePosts = (list, now = Date.now()) =>
  (Array.isArray(list) ? list : []).filter(p => p && (now - Number(p.ts || 0)) < POST_TTL_MS);
const getPosts = async env => {
  const raw = JSON.parse((await env.DB.get("posts")) || "[]");
  return filterActivePosts(raw);
};
const getAllowedPostUsers = async env => JSON.parse((await env.DB.get("allowed_post_users")) || "[]");
const getStats = async env => JSON.parse((await env.DB.get("stats")) || '{"botInteractions":0,"linkClicks":0,"postsCreated":0,"activeUserIds":[]}');
const pub = users => users.map(u => ({ id: u.id, name: u.name, username: u.username }));

function isOwner(userId, env, users) {
  const numericId = Number(userId);
  if (env.OWNER_TELEGRAM_ID && String(numericId) === String(env.OWNER_TELEGRAM_ID).trim()) {
    return true;
  }
  const ownerByUsername = users.find(u => u && String(u.username || "").toLowerCase() === "employer99");
  return !!(ownerByUsername && Number(ownerByUsername.id) === numericId);
}

async function recordBotEngagement(env, userId) {
  const stats = await getStats(env);
  stats.botInteractions = Number(stats.botInteractions || 0) + 1;
  const set = new Set((stats.activeUserIds || []).map(Number));
  if (userId) set.add(Number(userId));
  stats.activeUserIds = [...set].slice(-1000);
  await env.DB.put("stats", JSON.stringify(stats));
  return stats;
}

function formatHandle(u) {
  if (!u) return "member";
  if (u.username) return "@" + String(u.username).replace(/^@+/, "");
  return u.first_name || u.name || ("user_" + u.id);
}

function extractLinks(text) {
  const matches = String(text || "").match(/https?:\/\/[^\s<>()]+/gi) || [];
  const clean = [];
  for (const raw of matches) {
    const trimmed = raw.replace(/[.,!?;:]+$/, "");
    if (trimmed && !clean.includes(trimmed)) clean.push(trimmed);
  }
  return clean.slice(0, 10);
}

/* ---------- Mention new members to existing users in Telegram ---------- */
async function announceNewMember(env, newUser, allUsers) {
  const others = allUsers.filter(u => u && u.id && u.id !== newUser.id);
  if (!others.length) return;
  const handle = formatHandle(newUser);
  const text = "New member joined: " + handle + "! Welcome to Employer99.";
  await Promise.allSettled(
    others.map(u => tg(env, "sendMessage", { chat_id: u.id, text }))
  );
}

/* ---------- 10-minute scheduled alert: "<N> new posts added" + owner-only analytics ---------- */
async function runTenMinutePostDigest(env) {
  const now = Date.now();
  const rawPosts = JSON.parse((await env.DB.get("posts")) || "[]");
  const posts = filterActivePosts(rawPosts, now);
  if (posts.length !== rawPosts.length) {
    await env.DB.put("posts", JSON.stringify(posts));
    const activeAuthorIds = new Set(posts.map(p => Number(p.uid)).filter(Boolean));
    const allowedList = await getAllowedPostUsers(env);
    const prunedAllowed = allowedList.map(Number).filter(id => activeAuthorIds.has(id));
    if (prunedAllowed.length !== allowedList.length) {
      await env.DB.put("allowed_post_users", JSON.stringify(prunedAllowed));
    }
  }
  const users = await getUsers(env);
  const stats = await getStats(env);
  if (!users.length) return;

  const lastAlertedPostId = Number((await env.DB.get("last_alerted_post_id")) || "0");
  const newPosts = posts.filter(p => Number(p.id) > lastAlertedPostId);
  const count = newPosts.length;
  if (count <= 0) return;

  const maxId = Math.max(...newPosts.map(p => Number(p.id) || 0), lastAlertedPostId);
  const label = count + " new " + (count === 1 ? "post" : "posts") + " added";
  const botUsername = env.BOT_USERNAME || "Employer99_bot";

  // Regular users get post link digests only (no analytics)
  const regularUsers = users.filter(u => !isOwner(u.id, env, users));
  await Promise.allSettled(
    regularUsers.map(u => tg(env, "sendMessage", {
      chat_id: u.id,
      text: label + " every 8–15 minutes. Open the bot or app to view the post links.",
      reply_markup: {
        inline_keyboard: [[{ text: "Open Bot", url: "https://t.me/" + botUsername }]]
      }
    }))
  );

  // Owner (Employer99) receives the digest + private engagement analytics
  const owners = users.filter(u => isOwner(u.id, env, users));
  const uniqueEngagedUsers = Array.isArray(stats.activeUserIds) ? stats.activeUserIds.length : 0;
  const allowedAuthorsList = await getAllowedPostUsers(env);
  const postingAuthors = allowedAuthorsList.length || new Set(posts.map(p => Number(p.uid))).size;
  const totalLinks = posts.reduce((acc, p) => acc + (Array.isArray(p.links) ? p.links.length : 0), 0);

  const ownerReport =
    label + " every 8–15 minutes.\n\n" +
    "[Employer99 Engagement Analysis]\n" +
    "• Engaged bot users: " + uniqueEngagedUsers + "\n" +
    "• Registered users: " + users.length + "\n" +
    "• Active posting users: " + postingAuthors + " / " + MAX_POSTING_USERS + "\n" +
    "• Total posts: " + posts.length + " (" + totalLinks + " links)\n" +
    "• Bot interactions: " + Number(stats.botInteractions || 0);

  await Promise.allSettled(
    owners.map(o => tg(env, "sendMessage", {
      chat_id: o.id,
      text: ownerReport,
      reply_markup: {
        inline_keyboard: [[{ text: "Open Bot", url: "https://t.me/" + botUsername }]]
      }
    }))
  );

  await env.DB.put("last_alerted_post_id", String(maxId));
}

/* ---------- User login & registration (no web post creation) ---------- */
async function login(b, env) {
  const a = await resolveAuth(b, env);
  if (!a) return { error: "login" };

  const users = await getUsers(env);
  const rec = { id: a.id, name: a.first_name || a.username || "user", username: a.username || "" };
  const i = users.findIndex(u => u.id === a.id);
  const isNew = i < 0;

  if (isNew) {
    users.push(rec);
    await env.DB.put("users", JSON.stringify(users.slice(-500)));
    await announceNewMember(env, rec, users);
  } else if (users[i].name !== rec.name || users[i].username !== rec.username) {
    users[i] = rec;
    await env.DB.put("users", JSON.stringify(users.slice(-500)));
  }

  if (b && b.loggedInWebApp) {
    tg(env, "sendMessage", {
      chat_id: a.id,
      text: "You are logged into Employer99. Create your posts right here in the bot (description + link(s))—new post alerts go out every 8–15 minutes."
    }).catch(() => {});
  }

  return { ok: true, isNew, me: rec, users: pub(users) };
}

/* ---------- Read-only posts fetch for Mini App ---------- */
async function getPostsHandler(b, env) {
  const a = await resolveAuth(b, env);
  if (!a) return { error: "login" };
  const posts = await getPosts(env);
  return { ok: true, posts };
}

/* ---------- Telegram bot webhook: new member mention + 5-user post cap + 10-min alerts ---------- */
async function webhook(u, env) {
  const m = u.message;
  if (!m || !m.text) return { ok: true };
  if (m.chat.type !== "private") return { ok: true };

  const text = m.text.trim();
  const from = { id: m.from.id, first_name: m.from.first_name, username: m.from.username };
  const say = (t, extra = {}) => tg(env, "sendMessage", Object.assign({ chat_id: m.chat.id, text: t }, extra));
  const cmd = text.startsWith("/") ? text.split(/\s+/)[0].split("@")[0].toLowerCase() : "";

  const users = await getUsers(env);
  const existingIdx = users.findIndex(x => x.id === from.id);
  const rec = { id: from.id, name: from.first_name || from.username || "user", username: from.username || "" };

  if (existingIdx < 0) {
    users.push(rec);
    await env.DB.put("users", JSON.stringify(users.slice(-500)));
    await announceNewMember(env, rec, users);
  } else if (users[existingIdx].name !== rec.name || users[existingIdx].username !== rec.username) {
    users[existingIdx] = rec;
    await env.DB.put("users", JSON.stringify(users.slice(-500)));
  }

  const stats = await recordBotEngagement(env, from.id);
  const handle = formatHandle(rec);
  const ownerUser = isOwner(from.id, env, users);

  if (cmd === "/id") {
    await say("Your Telegram ID: " + from.id);
    return { ok: true };
  }

  if (cmd === "/stats") {
    if (!ownerUser) {
      await say("Only Employer99 can view engagement analytics.");
      return { ok: true };
    }
    const posts = await getPosts(env);
    const allowedList = await getAllowedPostUsers(env);
    const uniqueEngagedUsers = Array.isArray(stats.activeUserIds) ? stats.activeUserIds.length : 0;
    const postingAuthors = allowedList.length || new Set(posts.map(p => Number(p.uid))).size;
    await say(
      "[Employer99 Engagement Analysis]\n" +
      "• Engaged bot users: " + uniqueEngagedUsers + "\n" +
      "• Registered users: " + users.length + "\n" +
      "• Active posting users: " + postingAuthors + " / " + MAX_POSTING_USERS + "\n" +
      "• Total posts: " + posts.length + "\n" +
      "• Bot interactions: " + Number(stats.botInteractions || 0)
    );
    return { ok: true };
  }

  if (cmd === "/clearcap") {
    if (!ownerUser) {
      await say("Only Employer99 can clear the posting user cap.");
      return { ok: true };
    }
    await env.DB.put("allowed_post_users", "[]");
    await say("Cleared the 5-user posting cap. Up to " + MAX_POSTING_USERS + " users can now claim posting slots.");
    return { ok: true };
  }

  if (cmd === "/resetposts") {
    if (!ownerUser) {
      await say("Only Employer99 can reset posts.");
      return { ok: true };
    }
    await env.DB.put("posts", "[]");
    await env.DB.put("allowed_post_users", "[]");
    await env.DB.put("last_alerted_post_id", "0");
    await say("Reset all posts, cleared the 5-user posting cap, and reset the 8–15 minute alert tracker.");
    return { ok: true };
  }

  if (cmd === "/start") {
    await say("Welcome " + handle + "! Send a message here in the bot with your description and link(s) to create a post. Posts automatically expire after 1 week, and the app updates every 8–15 minutes.");
    return { ok: true };
  }

  if (!text.startsWith("/")) {
    const posts = await getPosts(env);
    const activeAuthorIds = new Set(posts.map(p => Number(p.uid)).filter(Boolean));
    let allowedList = (await getAllowedPostUsers(env)).map(Number).filter(id => activeAuthorIds.has(id));
    if (!allowedList.length && activeAuthorIds.size) {
      allowedList = [...activeAuthorIds].slice(0, MAX_POSTING_USERS);
    }
    const allowedAuthors = new Set(allowedList.map(Number));
    const authorId = Number(from.id);
    if (!allowedAuthors.has(authorId)) {
      if (allowedAuthors.size >= MAX_POSTING_USERS) {
        await say("Posting limit reached: only " + MAX_POSTING_USERS + " users can publish posts at a time.");
        return { ok: true };
      }
      allowedAuthors.add(authorId);
      await env.DB.put("allowed_post_users", JSON.stringify([...allowedAuthors]));
    }

    const links = extractLinks(text);
    const description = text.replace(/https?:\/\/[^\s<>()]+/gi, "").replace(/\s{2,}/g, " ").trim() || text;
    const nextId = posts.length ? Math.max(...posts.map(x => Number(x.id) || 0)) + 1 : 1;
    const post = {
      id: nextId,
      uid: from.id,
      username: from.username || "",
      name: from.first_name || from.username || "friend",
      description,
      links,
      ts: Date.now()
    };
    posts.push(post);
    await env.DB.put("posts", JSON.stringify(posts.slice(-300)));

    stats.postsCreated = Number(stats.postsCreated || 0) + 1;
    await env.DB.put("stats", JSON.stringify(stats));

    await say(
      links.length
        ? "Saved your post as " + handle + " with " + links.length + " link" + (links.length > 1 ? "s" : "") + ". Posts auto-delete after 1 week; alerts run every 8–15 minutes."
        : "Saved your post as " + handle + ". Include https:// links anytime to attach clickable links. Posts auto-delete after 1 week; alerts run every 8–15 minutes."
    );
  }

  return { ok: true };
}

/* ---------- Auth Verification (Telegram WebApp initData + fallback) ---------- */
async function verifyInitData(initData, botToken) {
  if (!initData || typeof initData !== "string") return null;
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return null;
  params.delete("hash");
  const checkString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("\n");

  const secretKey = await crypto.subtle.sign(
    "HMAC",
    await crypto.subtle.importKey("raw", enc.encode("WebAppData"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]),
    enc.encode(botToken)
  );
  const sig = new Uint8Array(await crypto.subtle.sign(
    "HMAC",
    await crypto.subtle.importKey("raw", secretKey, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]),
    enc.encode(checkString)
  ));
  const hex = [...sig].map(x => x.toString(16).padStart(2, "0")).join("");
  if (hex !== hash) return null;

  const authDate = Number(params.get("auth_date") || 0);
  if (Date.now() / 1000 - authDate > 2592000) return null;

  const rawUser = params.get("user");
  if (!rawUser) return null;
  const u = JSON.parse(rawUser);
  if (!u || !u.id) return null;
  return { id: u.id, first_name: u.first_name || "", username: u.username || "", auth_date: authDate };
}

function parseUnsafeUser(body) {
  const wa = body && body.waUser;
  if (!wa || !wa.id) return null;
  return {
    id: Number(wa.id),
    first_name: String(wa.first_name || ""),
    username: String(wa.username || "")
  };
}

async function resolveAuth(body, env) {
  if (body && body.initData && env.BOT_TOKEN) {
    const verified = await verifyInitData(body.initData, env.BOT_TOKEN);
    if (verified) return verified;
  }
  return parseUnsafeUser(body);
}