// Employer99: Login-only Cloudflare Worker (KV binding: DB)
// Secrets: BOT_TOKEN, WEBHOOK_SECRET
// Variables: ALLOWED_ORIGIN, BOT_USERNAME (default Employer99_bot)
const enc = new TextEncoder();

export default {
  async fetch(req, env) {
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
    } catch (e) {
      return json({ error: "server error" }, 500);
    }
    return json({ error: "not found" }, 404);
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
const pub = users => users.map(u => ({ id: u.id, name: u.name, username: u.username }));

/* ---------- User login & registration ---------- */
async function login(b, env) {
  const a = await resolveAuth(b, env);
  if (!a) return { error: "login" };

  const users = await getUsers(env);
  const rec = { id: a.id, name: a.first_name || a.username || "user", username: a.username || "" };
  const i = users.findIndex(u => u.id === a.id);
  const isNew = i < 0;

  if (isNew || users[i].name !== rec.name || users[i].username !== rec.username) {
    if (isNew) users.push(rec);
    else users[i] = rec;
    await env.DB.put("users", JSON.stringify(users.slice(-500)));
  }

  if (b && b.loggedInWebApp) {
    tg(env, "sendMessage", {
      chat_id: a.id,
      text: "You are logged into our web app."
    }).catch(() => {});
  }

  return { ok: true, isNew, me: rec, users: pub(users) };
}

/* ---------- Telegram bot webhook (login check only) ---------- */
async function webhook(u, env) {
  const m = u.message;
  if (!m || !m.text || m.chat.type !== "private") return { ok: true };
  const text = m.text.trim();
  const from = { id: m.from.id, first_name: m.from.first_name, username: m.from.username };
  const say = (t, extra = {}) => tg(env, "sendMessage", Object.assign({ chat_id: m.chat.id, text: t }, extra));
  const cmd = text.startsWith("/") ? text.split(/\s+/)[0].split("@")[0].toLowerCase() : "";

  if (cmd === "/id") {
    await say("Your Telegram ID: " + from.id);
    return { ok: true };
  }

  const users = await getUsers(env);
  if (!users.some(x => x.id === from.id)) {
    await say("Login first on the site.");
    return { ok: true };
  }

  if (cmd === "/start") {
    const uname = from.username ? "@" + from.username : (from.first_name || "friend");
    await say("Welcome " + uname + "! Open the Mini App to use voice input.");
    return { ok: true };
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