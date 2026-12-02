// Employer99: Cloudflare Worker
// KV binding: DB
// Secrets: BOT_TOKEN, WEBHOOK_SECRET
// Variables: CHANNEL (e.g. employerchannel), ALLOWED_ORIGIN (e.g. https://yourusername.github.io),
//            ADMIN_ID (your Telegram id, send /id to the bot to see it), SITE_URL (optional)
//
// Channel post format (first line may carry a tag):
//   #proof            -> Proof of work this week
//   #announce         -> Announcement (important news)
//   (no tag)          -> Daily challenge
// Then the title on the next line, a blank line, and the paragraph.
const enc = new TextEncoder();
const pad = id => "post:" + String(id).padStart(10, "0");
const KINDS = ["challenge", "proof", "announce"];
const LABEL = { challenge: "Challenge", proof: "Proof of work", announce: "Announcement" };
const idOf = x => (typeof x === "object" ? x.id : x);
let feedCache = {};

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const cors = {
      "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS"
    };
    const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    try {
      if (req.method === "POST" && url.pathname === "/webhook/" + env.WEBHOOK_SECRET) return json(await webhook(await req.json(), env));
      if (req.method === "GET" && url.pathname === "/feed") return json(await feed(env, url.searchParams.get("test") === "1"));
      if (req.method === "POST" && url.pathname === "/me") return json(await me(await req.json(), env));
      if (req.method === "POST" && url.pathname === "/like") return json(await like(await req.json(), env));
      if (req.method === "POST" && url.pathname === "/complete") return json(await complete(await req.json(), env));
      if (req.method === "POST" && url.pathname === "/member") return json(await member(await req.json(), env));
    } catch (e) {
      return json({ error: "server error" }, 500);
    }
    return json({ error: "not found" }, 404);
  }
};

/* ---------- Telegram helper ---------- */
async function tg(env, method, params) {
  const r = await fetch("https://api.telegram.org/bot" + env.BOT_TOKEN + "/" + method, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(params)
  });
  return r.json();
}

/* ---------- schedule: 7 posts a day, 7 days a week ---------- */
// Test mode: a "day" lasts 2 minutes. Normal mode: a day is 24 hours (UTC), weeks start Monday.
function timing(test) {
  const DAY = test ? 120000 : 86400000, off = test ? 0 : 3;
  const now = Date.now(), dn = Math.floor(now / DAY) + off, week = Math.floor(dn / 7);
  return { m: test ? "t" : "p", now, week, day: dn % 7, endsAt: (Math.floor(now / DAY) + 1) * DAY, weekStart: (week * 7 - off) * DAY };
}
function rng(seed) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
function makePlan(ids, week) {
  const s = ids.slice(), r = rng("w" + week);
  for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; }
  const days = [];
  for (let d = 0; d < 7; d++) {
    const set = [];
    for (let i = 0; i < 7 && s.length; i++) { const id = s[(d * 7 + i) % s.length]; if (!set.includes(id)) set.push(id); }
    days.push(set);
  }
  return days;
}

/* ---------- indexes (one list per kind of post) ---------- */
async function getIdx(env, kind) {
  if (kind !== "challenge") return JSON.parse((await env.DB.get("index:" + kind)) || "[]");
  let idx = JSON.parse((await env.DB.get("index")) || "null");
  if (!idx) {
    idx = (await env.DB.list({ prefix: "post:" })).keys.map(k => Number(k.name.slice(5))).sort((a, b) => a - b);
    if (idx.length) await env.DB.put("index", JSON.stringify(idx));
  }
  return idx;
}
const putIdx = (env, kind, arr) => env.DB.put(kind === "challenge" ? "index" : "index:" + kind, JSON.stringify(arr));

// The week's plan is saved the first time it is needed, so posts don't shuffle mid-week
async function getPlan(env, t) {
  const key = "plan:" + t.m + ":" + t.week;
  const saved = JSON.parse((await env.DB.get(key)) || "null");
  if (saved) return saved;
  const ids = await getIdx(env, "challenge");
  const plan = makePlan(ids, t.week);
  if (ids.length) await env.DB.put(key, JSON.stringify(plan), { expirationTtl: t.m === "t" ? 86400 : 1209600 });
  return plan;
}
// A new challenge joins today's set straight away; a removed one leaves every day
async function patchPlans(env, id, add) {
  for (const test of [false, true]) {
    const t = timing(test), key = "plan:" + t.m + ":" + t.week;
    const plan = JSON.parse((await env.DB.get(key)) || "null");
    if (!plan) continue;
    const present = plan.some(d => d.includes(id));
    if (add && present) continue;
    if (!add && !present) continue;
    for (let d = 0; d < 7; d++) plan[d] = plan[d].filter(x => x !== id);
    if (add) for (let d = t.day; d < 7; d++) if (plan[d].length < 7) { plan[d].push(id); break; }
    await env.DB.put(key, JSON.stringify(plan), { expirationTtl: t.m === "t" ? 86400 : 1209600 });
  }
}

/* ---------- channel posts: tag, title, paragraph ---------- */
function parsePost(text) {
  const lines = text.replace(/\r/g, "").split("\n");
  let type = "challenge";
  const m = lines[0].trim().match(/^#(announce\w*|important|proof\w*|challenge)\b\s*(.*)$/i);
  if (m) {
    const t = m[1].toLowerCase();
    type = t.startsWith("proof") ? "proof" : t === "challenge" ? "challenge" : "announce";
    lines[0] = m[2];
  }
  while (lines.length && !lines[0].trim()) lines.shift();
  const title = (lines.shift() || "").trim().slice(0, 100);
  return { type, title, body: lines.join("\n").trim().slice(0, 2000) };
}
async function reindex(env, id, type, date) {
  for (const k of KINDS) {
    let arr = await getIdx(env, k);
    const has = arr.some(x => idOf(x) === id);
    if (k === type) {
      if (!has) { arr.push(k === "challenge" ? id : { id, d: date }); await putIdx(env, k, arr); }
    } else if (has) {
      await putIdx(env, k, arr.filter(x => idOf(x) !== id));
    }
  }
  await patchPlans(env, id, type === "challenge");
}
async function removePost(env, id) {
  await env.DB.delete(pad(id));
  await env.DB.delete("count:" + id);
  for (const k of KINDS) {
    const a = await getIdx(env, k);
    if (a.some(x => idOf(x) === id)) await putIdx(env, k, a.filter(x => idOf(x) !== id));
  }
  await patchPlans(env, id, false);
  feedCache = {};
}

async function webhook(u, env) {
  if (u.message) return command(u.message, env);
  const m = u.channel_post || u.edited_channel_post;
  if (!m) return { ok: true };
  if (env.CHANNEL && m.chat.username && m.chat.username.toLowerCase() !== env.CHANNEL.toLowerCase()) return { ok: true };
  const text = m.text || m.caption || "";
  if (!text.trim()) return { ok: true };
  const p = parsePost(text), id = m.message_id;
  await env.DB.put(pad(id), JSON.stringify({
    id, type: p.type, title: p.title || LABEL[p.type], body: p.body, date: m.date,
    url: "https://t.me/" + env.CHANNEL + "/" + id
  }));
  await reindex(env, id, p.type, m.date);
  feedCache = {};
  return { ok: true };
}

// Private chat with the bot: /id for everyone, /posts and /remove for the admin
async function command(m, env) {
  const text = (m.text || "").trim();
  if (!text.startsWith("/")) return { ok: true };
  const parts = text.split(/\s+/), cmd = parts[0].split("@")[0].toLowerCase();
  const say = t => tg(env, "sendMessage", { chat_id: m.chat.id, text: t });
  if (cmd === "/id") { await say("Your Telegram ID: " + m.from.id); return { ok: true }; }
  if (cmd === "/start") { await say("Hi! Open the Employer99 site to do the daily challenges." + (env.SITE_URL ? "\n" + env.SITE_URL : "")); return { ok: true }; }
  if (String(m.from.id) !== String(env.ADMIN_ID || "")) return { ok: true };
  if (cmd === "/posts") {
    const all = [];
    for (const k of KINDS) (await getIdx(env, k)).forEach(x => all.push({ id: idOf(x), k }));
    all.sort((a, b) => b.id - a.id);
    const lines = await Promise.all(all.slice(0, 15).map(async x => {
      const raw = await env.DB.get(pad(x.id));
      return x.id + " [" + x.k + "] " + (raw ? JSON.parse(raw).title : "?");
    }));
    await say(lines.length ? lines.join("\n") + "\n\nRemove one: /remove ID" : "No posts yet.");
  } else if (cmd === "/remove") {
    const ids = parts.slice(1).map(Number).filter(Boolean);
    for (const id of ids) await removePost(env, id);
    await say(ids.length ? "Removed: " + ids.join(", ") : "Usage: /remove ID");
  } else {
    await say("/posts shows your latest posts. /remove ID deletes one from the site.");
  }
  return { ok: true };
}

/* ---------- feed: today's challenges, announcements, proof of work, top users ---------- */
const clean = p => ({ id: p.id, title: p.title, body: p.body != null ? p.body : (p.text || "").split("\n").slice(1).join("\n").trim(), date: p.date, url: p.url, likes: p.likes });
async function readPost(env, id) {
  const raw = await env.DB.get(pad(id));
  return raw ? JSON.parse(raw) : null;
}
async function feed(env, test) {
  const t = timing(test);
  const ck = t.m + ":" + t.week + ":" + t.day;
  const base = { now: t.now, week: t.week, day: t.day, endsAt: t.endsAt };
  const hit = feedCache[ck];
  if (hit && Date.now() - hit.at < 10000) return { ...base, ...hit.data };

  const days = await getPlan(env, t);
  const posts = (await Promise.all((days[t.day] || []).map(async id => {
    const p = await readPost(env, id);
    if (!p) return null;
    p.likes = Number((await env.DB.get("count:" + id)) || 0);
    return clean(p);
  }))).filter(Boolean);

  const weekSec = t.weekStart / 1000, nowSec = Date.now() / 1000;
  const proofIds = (await getIdx(env, "proof")).filter(x => x.d >= weekSec).slice(-20).reverse();
  const proofs = (await Promise.all(proofIds.map(x => readPost(env, x.id)))).filter(Boolean).map(clean);
  const newsIds = (await getIdx(env, "announce")).filter(x => nowSec - x.d < 604800).slice(-3).reverse();
  const news = (await Promise.all(newsIds.map(x => readPost(env, x.id)))).filter(Boolean).map(clean);

  const top = JSON.parse((await env.DB.get("top")) || "[]").map(u => ({ name: u.name, username: u.username, likes: u.likes }));
  const data = { posts, news, proofs, top };
  feedCache[ck] = { at: Date.now(), data };
  return { ...base, ...data };
}

/* ---------- stats ---------- */
const statsKey = (t, uid) => "stats:" + t.m + ":" + t.week + ":" + uid;
async function getStats(env, t, uid) {
  return JSON.parse((await env.DB.get(statsKey(t, uid))) || "null") || { posts: {}, quizzes: [] };
}
function summary(st, days, t) {
  const per = days.map((ids, d) => ({ done: (st.posts[d] || []).filter(x => ids.includes(x)).length, total: ids.length }));
  return { week: t.week, day: t.day, today: st.posts[t.day] || [], days: per, daysDone: per.filter(p => p.total && p.done >= p.total).length, quizzes: st.quizzes };
}
async function me(b, env) {
  const a = await check(b.auth, env);
  if (!a) return { error: "login" };
  const rec = JSON.parse((await env.DB.get("user:" + a.id)) || "null");
  const t = timing(b.test === true);
  const days = await getPlan(env, t);
  return { liked: rec ? rec.liked : [], stats: summary(await getStats(env, t, a.id), days, t) };
}
// A finished challenge (today's set only) or quiz is saved to the user's weekly stats
async function complete(b, env) {
  const a = await check(b.auth, env);
  if (!a) return { error: "login" };
  const t = timing(b.test === true);
  const days = await getPlan(env, t);
  const st = await getStats(env, t, a.id);
  if (b.kind === "quiz") {
    const q = String(b.id || "").slice(0, 100);
    if (!q) return { error: "quiz" };
    if (!st.quizzes.includes(q) && st.quizzes.length < 200) st.quizzes.push(q);
  } else {
    const id = Number(b.id);
    if (!(days[t.day] || []).includes(id)) return { error: "not today" };
    const arr = st.posts[t.day] || (st.posts[t.day] = []);
    if (!arr.includes(id)) arr.push(id);
  }
  st.name = a.first_name || a.username || "user";
  await env.DB.put(statsKey(t, a.id), JSON.stringify(st), t.m === "t" ? { expirationTtl: 604800 } : {});
  return summary(st, days, t);
}

/* ---------- channel membership ---------- */
async function member(b, env) {
  const a = await check(b.auth, env);
  if (!a) return { error: "login" };
  const r = await tg(env, "getChatMember", { chat_id: "@" + env.CHANNEL, user_id: a.id });
  if (!r || !r.ok) return { error: "check" };
  const s = r.result.status;
  const ok = s === "restricted" ? r.result.is_member === true : ["creator", "administrator", "member"].includes(s);
  return { member: ok };
}

/* ---------- likes: one per user per post ---------- */
async function like(b, env) {
  const a = await check(b.auth, env);
  if (!a) return { error: "login" };
  const pid = Number(b.postId);
  if (!pid || !(await env.DB.get(pad(pid)))) return { error: "post" };
  const rec = JSON.parse((await env.DB.get("user:" + a.id)) || "null") || { likes: 0, liked: [] };
  rec.name = a.first_name || a.username || "user";
  rec.username = a.username || "";
  if (rec.liked.includes(pid)) return { already: true, likes: Number((await env.DB.get("count:" + pid)) || 0) };
  rec.liked.push(pid);
  rec.likes = rec.liked.length;
  const likes = Number((await env.DB.get("count:" + pid)) || 0) + 1;
  await env.DB.put("count:" + pid, String(likes));
  await env.DB.put("user:" + a.id, JSON.stringify(rec));
  const top = JSON.parse((await env.DB.get("top")) || "[]").filter(x => x.id !== a.id);
  top.push({ id: a.id, name: rec.name, username: rec.username, likes: rec.likes });
  top.sort((x, y) => y.likes - x.likes);
  await env.DB.put("top", JSON.stringify(top.slice(0, 10)));
  return { likes, userLikes: rec.likes };
}

// Verifies the Telegram Login data really came from Telegram
async function check(a, env) {
  if (!a || !a.hash || !a.id) return null;
  const { hash, ...rest } = a;
  const str = Object.keys(rest).sort().map(k => k + "=" + rest[k]).join("\n");
  const secret = await crypto.subtle.digest("SHA-256", enc.encode(env.BOT_TOKEN));
  const key = await crypto.subtle.importKey("raw", secret, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(str)));
  const hex = [...sig].map(x => x.toString(16).padStart(2, "0")).join("");
  if (hex !== hash) return null;
  if (Date.now() / 1000 - Number(rest.auth_date) > 2592000) return null;
  return rest;
}
