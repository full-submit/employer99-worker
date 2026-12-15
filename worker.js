// Employer99 network: Cloudflare Worker (KV binding: DB)
// Secrets: BOT_TOKEN (your main bot), WEBHOOK_SECRET, ADS_KEY (optional, for the AdsGram reward URL)
// Variables: ALLOWED_ORIGIN, SITE_URL, BOT_USERNAME, ADMIN_ID, FAKE ("1" allows the fake test login), AD_POINTS (10), AD_DAILY (20)
const enc = new TextEncoder();
const rd = async (env, k, d) => { const r = await env.DB.get(k); return r ? JSON.parse(r) : d; };
const wr = (env, k, v, o) => env.DB.put(k, JSON.stringify(v), o || {});
const COST = { 6: 15, 24: 40, 72: 100 };
const tokens = {};
const SEED = [
  { id: 1, title: "Install your own bot", text: "1. Open the Employer99 app and tap My bot.\n2. Tap Create my bot and confirm in Telegram.\n3. Open your new bot and press Start. It answers with the guide and these tutorials.\n4. Share its link so people join your network.", by: "Employer99", bot: "Employer99_bot", ts: 1 },
  { id: 2, title: "Earn points with ads", text: "Open Watch ads in the app and finish an ad to earn points. Spend points to feature a post from your channel at the top of the app.", by: "Employer99", bot: "Employer99_bot", ts: 2 }
];

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname, m = req.method;
    const cors = { "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Allow-Methods": "GET,POST,OPTIONS" };
    const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
    if (m === "OPTIONS") return new Response(null, { headers: cors });
    try {
      if (m === "POST" && p === "/webhook/" + env.WEBHOOK_SECRET) return json(await managerHook(await req.json(), env, url.origin));
      const c = p.match(/^\/b\/(\d+)\/([a-f0-9]+)$/);
      if (m === "POST" && c) return json(await childHook(await req.json(), env, c[1], c[2]));
      if (m === "GET" && p === "/hello") return json(await hello(env));
      if (m === "GET" && p === "/feed") return json(await feed(env));
      if (m === "GET" && p === "/ads/reward") return json(await adsReward(url, env));
      const h = { "/me": me, "/profile": profile, "/ads/start": adsStart, "/ads/claim": adsClaim, "/feature": feature, "/tutorial": tutorial }[p];
      if (m === "POST" && h) return json(await h(await req.json(), env));
    } catch (e) { return json({ error: "server error" }, 500); }
    return json({ error: "not found" }, 404);
  }
};

/* ---------- Telegram helpers ---------- */
async function call(token, method, params) {
  const r = await fetch("https://api.telegram.org/bot" + token + "/" + method, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(params) });
  return r.json();
}
const hmac = async (keyBytes, msg) => {
  const k = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
};
const hex = u8 => [...u8].map(x => x.toString(16).padStart(2, "0")).join("");
const sign = async (env, id) => hex(await hmac(enc.encode(env.WEBHOOK_SECRET), "bot:" + id)).slice(0, 32);
const isAdmin = (a, env) => String(a.id) === String(env.ADMIN_ID || "");

/* ---------- who is calling: Mini App, Telegram login button, or the fake test login ---------- */
async function who(b, env) {
  if (b.initData) return initData(b.initData, env);
  if (b.auth && b.auth.fake) return env.FAKE === "1" ? { id: 999001, first_name: "Tester", username: "tester" } : null;
  return widget(b.auth, env);
}
async function initData(raw, env) {
  const q = new URLSearchParams(raw), h = q.get("hash");
  if (!h) return null;
  q.delete("hash");
  const str = [...q.keys()].sort().map(k => k + "=" + q.get(k)).join("\n");
  const secret = await hmac(enc.encode("WebAppData"), env.BOT_TOKEN);
  if (hex(await hmac(secret, str)) !== h) return null;
  if (Date.now() / 1000 - Number(q.get("auth_date")) > 86400) return null;
  try { return JSON.parse(q.get("user")); } catch (e) { return null; }
}
async function widget(a, env) {
  if (!a || !a.hash || !a.id) return null;
  const { hash, ...rest } = a;
  const str = Object.keys(rest).sort().map(k => k + "=" + rest[k]).join("\n");
  const secret = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(env.BOT_TOKEN)));
  if (hex(await hmac(secret, str)) !== hash) return null;
  if (Date.now() / 1000 - Number(rest.auth_date) > 2592000) return null;
  return rest;
}

/* ---------- members, profile, points ---------- */
async function hello(env) {
  const m = await rd(env, "members", []);
  return { count: m.length, recent: m.slice(-6).map(x => ({ name: x.handle })) };
}
async function selfView(env, u) {
  const bot = await rd(env, "ob:" + u.id, null);
  return { id: u.id, handle: u.handle, name: u.name, channel: u.channel, link: u.link, photo: u.photo, points: u.points, bot, ads: u.ads };
}
async function me(b, env) {
  const a = await who(b, env);
  if (!a) return { error: "login" };
  const u = await rd(env, "u:" + a.id, null);
  const cap = Number(env.AD_DAILY || 20), day = new Date(Date.now()).toISOString().slice(0, 10);
  if (!u) return { registered: false, admin: isAdmin(a, env), user: { id: a.id, name: a.first_name || "", username: a.username || "" } };
  const sv = await selfView(env, u);
  sv.adsLeft = cap - (u.ads && u.ads.d === day ? u.ads.n : 0);
  return { registered: true, admin: isAdmin(a, env), user: sv };
}
async function profile(b, env) {
  const a = await who(b, env);
  if (!a) return { error: "login" };
  const handle = String(b.handle || "").trim().replace(/^@/, "");
  if (!/^[A-Za-z0-9_]{3,24}$/.test(handle)) return { error: "handle" };
  const channel = String(b.channel || "").trim().replace(/^https?:\/\/t\.me\//, "").replace(/^@/, "");
  if (channel && !/^[A-Za-z][A-Za-z0-9_]{3,31}$/.test(channel)) return { error: "channel" };
  const link = String(b.link || "").trim();
  if (link && !/^https:\/\/[^\s]{3,200}$/.test(link)) return { error: "link" };
  const members = await rd(env, "members", []);
  if (members.some(m => m.id !== a.id && m.handle.toLowerCase() === handle.toLowerCase())) return { error: "taken" };
  const u = (await rd(env, "u:" + a.id, null)) || { id: a.id, points: 0, ads: { d: "", n: 0 }, joined: Date.now() };
  Object.assign(u, { name: a.first_name || handle, photo: a.photo_url || "", handle, channel, link });
  await wr(env, "u:" + a.id, u);
  const row = { id: a.id, handle, name: u.name, channel, link, ts: u.joined }, i = members.findIndex(m => m.id === a.id);
  if (i < 0) members.push(row); else members[i] = row;
  await wr(env, "members", members.slice(-1000));
  return { user: await selfView(env, u) };
}

/* ---------- ads give points ---------- */
async function award(env, id) {
  const u = await rd(env, "u:" + id, null);
  if (!u) return { error: "signup" };
  const day = new Date(Date.now()).toISOString().slice(0, 10), cap = Number(env.AD_DAILY || 20), pts = Number(env.AD_POINTS || 10);
  if (!u.ads || u.ads.d !== day) u.ads = { d: day, n: 0 };
  if (u.ads.n >= cap) return { error: "cap", adsLeft: 0 };
  u.ads.n++; u.points += pts;
  await wr(env, "u:" + id, u);
  return { points: u.points, gain: pts, adsLeft: cap - u.ads.n };
}
async function adsStart(b, env) {
  const a = await who(b, env);
  if (!a) return { error: "login" };
  await env.DB.put("adstart:" + a.id, String(Date.now()), { expirationTtl: 300 });
  return { ok: true };
}
// Without the AdsGram reward URL the app claims the points itself (weaker); with ADS_KEY set, only AdsGram's callback pays
async function adsClaim(b, env) {
  const a = await who(b, env);
  if (!a) return { error: "login" };
  if (env.ADS_KEY) return { error: "callback" };
  const st = Number(await env.DB.get("adstart:" + a.id)) || 0;
  if (!st || Date.now() - st < 4500) return { error: "early" };
  await env.DB.delete("adstart:" + a.id);
  return award(env, a.id);
}
async function adsReward(url, env) {
  if (!env.ADS_KEY || url.searchParams.get("key") !== env.ADS_KEY) return { error: "key" };
  const id = Number(url.searchParams.get("userid"));
  return id ? award(env, id) : { error: "user" };
}

/* ---------- points feature a post from your channel ---------- */
async function feature(b, env) {
  const a = await who(b, env);
  if (!a) return { error: "login" };
  const u = await rd(env, "u:" + a.id, null);
  if (!u) return { error: "signup" };
  const hours = Number(b.hours), cost = COST[hours];
  if (!cost) return { error: "hours" };
  const url = String(b.url || "").trim(), m = url.match(/^https:\/\/t\.me\/([A-Za-z][A-Za-z0-9_]{3,31})\/(\d+)$/);
  if (!m) return { error: "url" };
  if (!u.channel || u.channel.toLowerCase() !== m[1].toLowerCase()) return { error: "channel" };
  if (u.points < cost) return { error: "points", need: cost };
  const now = Date.now(), list = (await rd(env, "featured", [])).filter(f => f.until > now);
  const key = m[1].toLowerCase() + "/" + m[2], ex = list.find(f => f.key === key);
  if (!ex && list.filter(f => f.uid === a.id).length >= 3) return { error: "limit" };
  u.points -= cost;
  if (ex) { ex.until = Math.max(ex.until, now) + hours * 3600000; ex.ts = now; }
  else list.push({ id: now, uid: a.id, handle: u.handle, key, channel: m[1], post: Number(m[2]), url, until: now + hours * 3600000, ts: now });
  await wr(env, "u:" + a.id, u);
  await wr(env, "featured", list.slice(-60));
  return { points: u.points };
}

/* ---------- tutorials shared between my bot and their bots ---------- */
async function addTutorial(env, title, text, by, bot) {
  const list = (await rd(env, "tutorials", null)) || SEED.slice();
  list.push({ id: Date.now(), title, text, by, bot, ts: Date.now() });
  await wr(env, "tutorials", list.slice(-30));
}
async function tutorial(b, env) {
  const a = await who(b, env);
  if (!a) return { error: "login" };
  const u = await rd(env, "u:" + a.id, null), bot = await rd(env, "ob:" + a.id, null);
  if (!isAdmin(a, env) && !(u && bot)) return { error: "owner" };
  const title = String(b.title || "").trim().slice(0, 80), text = String(b.text || "").trim().slice(0, 800);
  if (!title || !text) return { error: "empty" };
  await addTutorial(env, title, text, u ? u.handle : "Employer99", bot ? bot.username : env.BOT_USERNAME || "Employer99_bot");
  return { ok: true };
}

/* ---------- feed for the app: featured posts, members, tutorials, network ---------- */
async function feed(env) {
  const now = Date.now();
  const featured = (await rd(env, "featured", [])).filter(f => f.until > now).sort((a, b) => b.ts - a.ts).map(({ uid, ...f }) => f);
  const members = await rd(env, "members", []);
  const tutorials = ((await rd(env, "tutorials", null)) || SEED).slice(-20).reverse();
  const bots = await rd(env, "botlist", []);
  const list = bots.slice().sort((a, b) => b.members - a.members).slice(0, 10).map(x => ({ username: x.username, members: x.members }));
  return { now, featured, count: members.length, members: members.slice().reverse().slice(0, 200), tutorials, net: { bots: bots.length, members: bots.reduce((s, x) => s + x.members, 0), list } };
}

/* ---------- bots: my main bot and the bots members create ---------- */
async function getToken(env, id) {
  const c = tokens[id];
  if (c && Date.now() - c.at < 600000) return c.t;
  const r = await call(env.BOT_TOKEN, "getManagedBotToken", { user_id: id, bot_user_id: id });
  if (!r || !r.ok) return null;
  tokens[id] = { t: r.result, at: Date.now() };
  return r.result;
}
// A member made a bot from the app: connect it, count it, tell the owner
async function registerChild(mb, env, origin) {
  const bot = mb.bot, owner = mb.user;
  const token = await getToken(env, bot.id);
  if (!token) return { ok: true };
  await call(token, "setWebhook", { url: origin + "/b/" + bot.id + "/" + (await sign(env, bot.id)), allowed_updates: ["message"] });
  const bl = await rd(env, "botlist", []), ex = bl.find(x => String(x.id) === String(bot.id));
  if (ex) ex.username = bot.username; else bl.push({ id: bot.id, username: bot.username, owner: owner.id, members: 0, ts: Date.now() });
  await wr(env, "botlist", bl);
  await wr(env, "ob:" + owner.id, { id: bot.id, username: bot.username });
  await call(env.BOT_TOKEN, "sendMessage", { chat_id: owner.id, text: "Your bot @" + bot.username + " is live and joined the Employer99 network. Open it and press Start." });
  return { ok: true };
}
async function addMember(env, key, uid) {
  const k = "bm:" + key, arr = await rd(env, k, []);
  if (arr.includes(uid)) return;
  arr.push(uid);
  await wr(env, k, arr.slice(-5000));
  const bl = await rd(env, "botlist", []);
  let b = bl.find(x => String(x.id) === String(key));
  if (!b && key === "main") { b = { id: "main", username: env.BOT_USERNAME || "Employer99_bot", owner: "admin", members: 0, ts: Date.now() }; bl.push(b); }
  if (b) { b.members = arr.length; await wr(env, "botlist", bl); }
}
async function managerHook(u, env, origin) {
  if (u.managed_bot) return registerChild(u.managed_bot, env, origin);
  const m = u.message;
  if (!m || !m.text || m.chat.type !== "private") return { ok: true };
  return botCommands(env, { token: env.BOT_TOKEN, key: "main", name: env.BOT_USERNAME || "Employer99_bot", owner: env.ADMIN_ID }, m);
}
async function childHook(u, env, id, sig) {
  if (sig !== (await sign(env, id))) return { ok: true };
  const bot = (await rd(env, "botlist", [])).find(x => String(x.id) === String(id));
  const m = u.message;
  if (!bot || !m || !m.text || m.chat.type !== "private") return { ok: true };
  const token = await getToken(env, id);
  if (!token) return { ok: true };
  return botCommands(env, { token, key: String(id), name: bot.username, owner: bot.owner }, m);
}
// Same commands in my bot and in every member's bot
async function botCommands(env, ctx, m) {
  const text = m.text.trim(), uid = m.from.id, isOwner = String(uid) === String(ctx.owner);
  const say = t => call(ctx.token, "sendMessage", { chat_id: m.chat.id, text: t, disable_web_page_preview: true });
  const cmd = text.startsWith("/") ? text.split(/\s+/)[0].split("@")[0].toLowerCase() : "";
  const rest = text.replace(/^\S+\s*/, "");
  if (cmd === "/id") await say("Your Telegram ID: " + uid);
  else if (cmd === "/start") {
    await addMember(env, ctx.key, uid);
    await say("Welcome to @" + ctx.name + "! Powered by Employer99.\n\n/tutorials - guides from the network\n/members - how many members\n\nMake your own bot and get featured: " + (env.SITE_URL || ""));
  } else if (cmd === "/tutorials") {
    const list = ((await rd(env, "tutorials", null)) || SEED).slice(-5).reverse();
    await say(list.map(t => t.title + "\n" + t.text + "\n(by " + t.by + " via @" + t.bot + ")").join("\n\n"));
  } else if (cmd === "/members") {
    const bl = await rd(env, "botlist", []), mine = bl.find(x => String(x.id) === ctx.key);
    await say("@" + ctx.name + ": " + (mine ? mine.members : 0) + " members\nNetwork: " + bl.reduce((s, x) => s + x.members, 0) + " members across " + bl.length + " bots");
  } else if (cmd === "/tutorial" && isOwner) {
    const [title, ...body] = rest.split("|"), t = (title || "").trim().slice(0, 80), x = body.join("|").trim().slice(0, 800);
    if (!t || !x) await say("Use: /tutorial Title | text");
    else { await addTutorial(env, t, x, ctx.name, ctx.name); await say("Tutorial shared with the network ✓"); }
  } else if (cmd === "/removetutorial" && ctx.key === "main" && isOwner) {
    const list = ((await rd(env, "tutorials", null)) || SEED).filter(t => String(t.id) !== rest.trim());
    await wr(env, "tutorials", list);
    await say("Removed.");
  } else if (cmd === "/unfeature" && ctx.key === "main" && isOwner) {
    const list = (await rd(env, "featured", [])).filter(f => String(f.id) !== rest.trim());
    await wr(env, "featured", list);
    await say("Removed.");
  } else await say("Try /tutorials or /members.");
  return { ok: true };
}
