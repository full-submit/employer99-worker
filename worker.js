// Employer99: Cloudflare Worker for login, bot-only link promo posts, new-member mentions & 2-hour alerts (KV binding: DB)
// Secrets: BOT_TOKEN, WEBHOOK_SECRET
// Variables: ALLOWED_ORIGIN, BOT_USERNAME (default Employer99_bot)
// wrangler.toml cron example: [triggers] crons = ["0 */2 * * *"]
const enc = new TextEncoder();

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
    ctx.waitUntil(runTwoHourPostDigest(env));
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
const getPosts = async env => JSON.parse((await env.DB.get("posts")) || "[]");
const pub = users => users.map(u => ({ id: u.id, name: u.name, username: u.username }));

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

/* ---------- 2-hour scheduled alert: "<N> new posts added" ---------- */
async function runTwoHourPostDigest(env) {
  const posts = await getPosts(env);
  const users = await getUsers(env);
  if (!users.length) return;

  const lastAlertedPostId = Number((await env.DB.get("last_alerted_post_id")) || "0");
  const newPosts = posts.filter(p => Number(p.id) > lastAlertedPostId);
  const count = newPosts.length;
  if (count <= 0) return;

  const maxId = Math.max(...newPosts.map(p => Number(p.id) || 0), lastAlertedPostId);
  const label = count + " new " + (count === 1 ? "post" : "posts") + " added";
  const botUsername = env.BOT_USERNAME || "Employer99_bot";

  await Promise.allSettled(
    users.map(u => tg(env, "sendMessage", {
      chat_id: u.id,
      text: label + " in the last 2 hours. Open the bot or app to check them out.",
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
      text: "You are logged into Employer99. Create your posts right here in the bot (description + link(s))—posts cannot be created on the web app, and new post digests go out every 2 hours."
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

/* ---------- Telegram bot webhook: new member registration/mention + bot-only post creation ---------- */
async function webhook(u, env) {
  const m = u.message;
  if (!m || !m.text) return { ok: true };
  if (m.chat.type !== "private") return { ok: true };

  const text = m.text.trim();
  const from = { id: m.from.id, first_name: m.from.first_name, username: m.from.username };
  const say = (t, extra = {}) => tg(env, "sendMessage", Object.assign({ chat_id: m.chat.id, text: t }, extra));
  const cmd = text.startsWith("/") ? text.split(/\s+/)[0].split("@")[0].toLowerCase() : "";

  if (cmd === "/id") {
    await say("Your Telegram ID: " + from.id);
    return { ok: true };
  }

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

  const handle = formatHandle(rec);

  if (cmd === "/start") {
    await say("Welcome " + handle + "! Send a message here in the bot with your description and link(s) to create a post. New post summaries are sent every 2 hours.");
    return { ok: true };
  }

  if (!text.startsWith("/")) {
    const links = extractLinks(text);
    const description = text.replace(/https?:\/\/[^\s<>()]+/gi, "").replace(/\s{2,}/g, " ").trim() || text;
    const posts = await getPosts(env);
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

    await say(
      links.length
        ? "Saved your post as " + handle + " with " + links.length + " link" + (links.length > 1 ? "s" : "") + ". New post alerts run every 2 hours."
        : "Saved your post as " + handle + ". Include https:// links anytime to attach clickable links. New post alerts run every 2 hours."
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