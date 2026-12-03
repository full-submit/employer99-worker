// Employer99 group chat: Cloudflare Worker (KV binding: DB)
// Secrets: BOT_TOKEN, WEBHOOK_SECRET
// Variables: ALLOWED_ORIGIN (https://full-submit.github.io), SITE_URL (https://full-submit.github.io/employer99.github.io/), BOT_USERNAME (default Employer99_bot)
const enc = new TextEncoder();
const MAX_MSGS = 100, MAX_LEN = 500;
let cache = null;
const lastSend = {};

export default {
  async fetch(req, env) {
    const p = new URL(req.url).pathname;
    const cors = {
      "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS"
    };
    const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    try {
      if (req.method === "POST" && p === "/webhook/" + env.WEBHOOK_SECRET) return json(await webhook(await req.json(), env));
      const h = { "/login": login, "/sync": sync, "/send": send }[p];
      if (req.method === "POST" && h) return json(await h(await req.json(), env));
    } catch (e) {
      return json({ error: "server error" }, 500);
    }
    return json({ error: "not found" }, 404);
  }
};

async function tg(env, method, params) {
  const r = await fetch("https://api.telegram.org/bot" + env.BOT_TOKEN + "/" + method, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(params)
  });
  return r.json();
}

function getHostingUrl(env) {
  return env.SITE_URL || "https://full-submit.github.io/employer99.github.io/";
}

/* ---------- storage: one list of users, one list of recent messages ---------- */
const getUsers = async env => JSON.parse((await env.DB.get("users")) || "[]");
const pub = users => users.map(u => ({ id: u.id, name: u.name, username: u.username }));
async function getChat(env) {
  if (cache && Date.now() - cache.at < 2000) return cache.data;
  const data = JSON.parse((await env.DB.get("chat")) || "null") || { n: 0, msgs: [] };
  cache = { at: Date.now(), data };
  return data;
}

/* ---------- login: remember who is in the app & send bot confirmation ---------- */
async function login(b, env) {
  const a = await resolveAuth(b, env);
  if (!a) return { error: "login" };
  const users = await getUsers(env);
  const rec = { id: a.id, name: a.first_name || a.username || "user", username: a.username || "" };
  const i = users.findIndex(u => u.id === a.id);
  const isNew = i < 0;
  if (isNew || users[i].name !== rec.name || users[i].username !== rec.username) {
    if (isNew) users.push(rec); else users[i] = rec;
    await env.DB.put("users", JSON.stringify(users.slice(-500)));
  }
  const siteUrl = getHostingUrl(env);
  if (b && b.notifyBot) {
    tg(env, "sendMessage", {
      chat_id: a.id,
      text: "You are logged into our web app (Employer99).
Hosted on GitHub: " + siteUrl,
      reply_markup: { inline_keyboard: [[{ text: "Open WebApp", web_app: { url: siteUrl } }]] }
    }).catch(() => {});
  } else if (isNew) {
    tg(env, "sendMessage", {
      chat_id: a.id,
      text: "Welcome to Employer99! You are logged into our web app.
Hosted on GitHub: " + siteUrl
    }).catch(() => {});
  }
  return { me: rec, users: pub(users) };
}

/* ---------- read the chat ---------- */
async function sync(b, env) {
  const a = await resolveAuth(b, env);
  if (!a) return { error: "login" };
  const chat = await getChat(env), after = Number(b.after) || 0;
  const out = { msgs: chat.msgs.filter(m => m.id > after), last: chat.n };
  if (b.users) out.users = pub(await getUsers(env));
  return out;
}

/* ---------- post a message (from the site or from the bot) ---------- */
async function addMessage(env, a, text, replyId) {
  text = String(text || "").trim().slice(0, MAX_LEN);
  if (!text) return { error: "empty" };
  const now = Date.now();
  if (lastSend[a.id] && now - lastSend[a.id] < 800) return { error: "slow" };
  lastSend[a.id] = now;
  const chat = JSON.parse((await env.DB.get("chat")) || "null") || { n: 0, msgs: [] };
  const users = await getUsers(env);
  let reply = null;
  if (replyId) {
    const r = chat.msgs.find(m => m.id === Number(replyId));
    if (r) reply = { id: r.id, uid: r.uid, name: r.name, text: r.text.slice(0, 80) };
  }
  const msg = { id: ++chat.n, uid: a.id, name: a.first_name || a.username || "user", username: a.username || "", text, ts: now, reply };
  chat.msgs = chat.msgs.concat(msg).slice(-MAX_MSGS);
  await env.DB.put("chat", JSON.stringify(chat));
  cache = { at: Date.now(), data: chat };
  await alertUsers(env, msg, users);
  return { msg };
}

async function alertUsers(env, msg, users) {
  const targets = new Map();
  for (const m of msg.text.matchAll(/@([A-Za-z0-9_]{3,32})/g)) {
    const u = users.find(x => x.username && x.username.toLowerCase() === m[1].toLowerCase());
    if (u) targets.set(u.id, "mentioned you");
  }
  if (msg.reply && !targets.has(msg.reply.uid)) targets.set(msg.reply.uid, "replied to you");
  targets.delete(msg.uid);
  const bot = env.BOT_USERNAME || "Employer99_bot";
  const siteUrl = getHostingUrl(env);
  await Promise.allSettled([...targets].map(([uid, verb]) => tg(env, "sendMessage", {
    chat_id: uid,
    text: msg.name + " " + verb + " in the group chat:

" + msg.text,
    reply_markup: { inline_keyboard: [[{ text: "Reply in bot", url: "https://t.me/" + bot + "?start=r" + msg.id }, { text: "Open chat", url: siteUrl }]] }
  })));
}

async function send(b, env) {
  const a = await resolveAuth(b, env);
  if (!a) return { error: "login" };
  return addMessage(env, a, b.text, b.replyTo);
}

/* ---------- the bot: replies, GitHub hosting URL, and messages sent from Telegram ---------- */
async function webhook(u, env) {
  const m = u.message;
  if (!m || !m.text || m.chat.type !== "private") return { ok: true };
  const text = m.text.trim(), from = { id: m.from.id, first_name: m.from.first_name, username: m.from.username };
  const say = (t, extra = {}) => tg(env, "sendMessage", Object.assign({ chat_id: m.chat.id, text: t }, extra));
  const cmd = text.startsWith("/") ? text.split(/\s+/)[0].split("@")[0].toLowerCase() : "";
  const siteUrl = getHostingUrl(env);
  const hostNote = "Hosted on GitHub: " + siteUrl;

  if (cmd === "/id") { await say("Your Telegram ID: " + from.id + "
" + hostNote); return { ok: true }; }
  const users = await getUsers(env);
  if (!users.some(x => x.id === from.id)) {
    await say(
      "Log in on the site first so I can connect your account.
" + hostNote,
      { reply_markup: { inline_keyboard: [[{ text: "Open WebApp", web_app: { url: siteUrl } }]] } }
    );
    return { ok: true };
  }
  if (cmd === "/start") {
    const arg = text.split(/\s+/)[1] || "", rid = arg.startsWith("r") ? Number(arg.slice(1)) : 0;
    const r = rid ? (await getChat(env)).msgs.find(x => x.id === rid) : null;
    if (r) {
      await env.DB.put("pending:" + from.id, String(rid), { expirationTtl: 600 });
      await say("Replying to " + r.name + ":
“" + r.text + "”

Send your reply now. /cancel to stop.
" + hostNote);
    } else {
      await say(
        "Hi " + (from.first_name || "") + "! Send me a message and I'll post it in the group chat. Mention people with @username. I'll alert you here when someone mentions you.

" + hostNote,
        { reply_markup: { inline_keyboard: [[{ text: "Open Chat WebApp", web_app: { url: siteUrl } }]] } }
      );
    }
    return { ok: true };
  }
  if (cmd === "/cancel") { await env.DB.delete("pending:" + from.id); await say("Cancelled.
" + hostNote); return { ok: true }; }
  if (cmd) { await say("Send plain text to post it in the group chat. /cancel stops a reply.

" + hostNote); return { ok: true }; }

  const pend = await env.DB.get("pending:" + from.id);
  const r = await addMessage(env, from, text, pend ? Number(pend) : 0);
  if (pend) await env.DB.delete("pending:" + from.id);
  await say(
    (r.error === "slow" ? "Slow down a little." : r.error ? "Could not send." : "Sent ✓") + "
" + hostNote
  );
  return { ok: true };
}

/* ---------- Auth Verification (Telegram WebApp initData + fallback user id) ---------- */
async function verifyInitData(initData, botToken) {
  if (!initData || typeof initData !== "string") return null;
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return null;
  params.delete("hash");
  const checkString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("
");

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

async function check(a, env) {
  if (!a || !a.hash || !a.id) return null;
  const { hash, ...rest } = a;
  const str = Object.keys(rest).sort().map(k => k + "=" + rest[k]).join("
");
  const secret = await crypto.subtle.digest("SHA-256", enc.encode(env.BOT_TOKEN));
  const key = await crypto.subtle.importKey("raw", secret, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(str)));
  const hex = [...sig].map(x => x.toString(16).padStart(2, "0")).join("");
  if (hex !== hash) return null;
  if (Date.now() / 1000 - Number(rest.auth_date) > 2592000) return null;
  return rest;
}

async function resolveAuth(body, env) {
  if (body && body.initData) {
    const verified = await verifyInitData(body.initData, env.BOT_TOKEN);
    if (verified) return verified;
  }
  if (body && body.auth) {
    return await check(body.auth, env);
  }
  return null;
}