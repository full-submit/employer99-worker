// Employer99 Daily challenges: Cloudflare Worker
// KV binding: DB
// Secrets/variables: BOT_TOKEN (secret), WEBHOOK_SECRET (secret), CHANNEL (e.g. employerchannel), ALLOWED_ORIGIN (e.g. https://yourusername.github.io)
const enc = new TextEncoder();
const pad = id => "post:" + String(id).padStart(10, "0");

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
    } catch (e) {
      return json({ error: "server error" }, 500);
    }
    return json({ error: "not found" }, 404);
  }
};

/* ---------- schedule: 7 posts a day, 7 days a week ---------- */
// Test mode: a "day" lasts 2 minutes. Normal mode: a day is 24 hours (UTC), weeks start Monday.
function timing(test) {
  const DAY = test ? 120000 : 86400000, off = test ? 0 : 3;
  const now = Date.now(), dn = Math.floor(now / DAY) + off;
  return {
    m: test ? "t" : "p", now,
    week: Math.floor(dn / 7), day: dn % 7,
    endsAt: (Math.floor(now / DAY) + 1) * DAY
  };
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
async function getIndex(env) {
  let idx = JSON.parse((await env.DB.get("index")) || "null");
  if (!idx) {
    idx = (await env.DB.list({ prefix: "post:" })).keys.map(k => Number(k.name.slice(5))).sort((a, b) => a - b);
    if (idx.length) await env.DB.put("index", JSON.stringify(idx));
  }
  return idx;
}
// The week's plan is saved the first time it is needed, so posts don't shuffle mid-week
async function getPlan(env, t) {
  const key = "plan:" + t.m + ":" + t.week;
  const saved = JSON.parse((await env.DB.get(key)) || "null");
  if (saved) return saved;
  const ids = await getIndex(env);
  const plan = makePlan(ids, t.week);
  if (ids.length) await env.DB.put(key, JSON.stringify(plan), { expirationTtl: t.m === "t" ? 86400 : 1209600 });
  return plan;
}

/* ---------- channel posts ---------- */
async function webhook(u, env) {
  const m = u.channel_post || u.edited_channel_post;
  if (!m) return { ok: true };
  if (env.CHANNEL && m.chat.username && m.chat.username.toLowerCase() !== env.CHANNEL.toLowerCase()) return { ok: true };
  const text = m.text || m.caption || "";
  if (!text) return { ok: true };
  const first = text.split("\n").find(l => l.trim()) || "Post " + m.message_id;
  await env.DB.put(pad(m.message_id), JSON.stringify({
    id: m.message_id,
    title: first.trim().slice(0, 80),
    text: text.slice(0, 2000),
    date: m.date,
    url: "https://t.me/" + env.CHANNEL + "/" + m.message_id
  }));
  const idx = await getIndex(env);
  if (!idx.includes(m.message_id)) { idx.push(m.message_id); await env.DB.put("index", JSON.stringify(idx)); }
  return { ok: true };
}

/* ---------- feed: today's posts + top users ---------- */
async function feed(env, test) {
  const t = timing(test);
  const days = await getPlan(env, t);
  const posts = (await Promise.all((days[t.day] || []).map(async id => {
    const raw = await env.DB.get(pad(id));
    if (!raw) return null;
    const p = JSON.parse(raw);
    p.likes = Number((await env.DB.get("count:" + id)) || 0);
    return p;
  }))).filter(Boolean);
  const top = JSON.parse((await env.DB.get("top")) || "[]").map(u => ({ name: u.name, username: u.username, likes: u.likes }));
  return { now: t.now, week: t.week, day: t.day, endsAt: t.endsAt, posts, top };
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

// A finished post (today's set only) or quiz is saved to the user's weekly stats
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
