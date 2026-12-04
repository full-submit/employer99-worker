// Employer99: Cloudflare Worker for login, points-for-boosts economy, anti-spam bot posting,
// new-member mentions, 8-15 minute post digests, 7-day auto-expiry, and owner analytics (KV binding: DB)
// Secrets: BOT_TOKEN, WEBHOOK_SECRET
// Variables: ALLOWED_ORIGIN, BOT_USERNAME (default Employer99_bot), OWNER_TELEGRAM_ID (optional numeric Telegram user ID)
// wrangler.toml cron example: [triggers] crons = ["*/10 * * * *"]
const enc = new TextEncoder();
const MAX_POSTING_USERS = 5;
const POST_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 1 week auto-expiry
const POST_COOLDOWN_MS = 10 * 60 * 1000; // 10-minute anti-spam cooldown per user
const MIN_DESC_LEN = 15;

const POINTS_WELCOME = 10;
const POINTS_POST_DAILY = 5;
const POINTS_CHECKIN_DAILY = 2;
const BOOST_COSTS = {
  standard: { cost: 15, durationMs: 24 * 60 * 60 * 1000, label: "Standard Boost (24h)" },
  spotlight: { cost: 30, durationMs: 48 * 60 * 60 * 1000, label: "Spotlight Boost (48h)" }
};
const MAX_ACTIVE_SPOTLIGHTS = 2;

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
      if (req.method === "POST" && p === "/boost") {
        return json(await boostPostHandler(await req.json(), env));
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

const utcDayKey = (now = Date.now()) => new Date(now).toISOString().slice(0, 10);
const getUsers = async env => JSON.parse((await env.DB.get("users")) || "[]");
const getBalances = async env => JSON.parse((await env.DB.get("balances")) || "{}");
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

function getBoostTierRank(post, now = Date.now()) {
  if (!post || !post.boostType || Number(post.boostUntil || 0) <= now) return 0;
  return post.boostType === "spotlight" ? 2 : 1;
}

function decoratePostForClient(post, now = Date.now()) {
  const active = post.boostType && Number(post.boostUntil || 0) > now;
  return Object.assign({}, post, {
    activeBoost: active ? post.boostType : null,
    boostUntil: active ? Number(post.boostUntil) : 0
  });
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

/* ---------- 10-minute scheduled alert + 7-day expired post cleanup ---------- */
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

/* ---------- User login, starter bonus (+10 pts), and daily check-in (+2 pts) ---------- */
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

  const balances = await getBalances(env);
  const uidKey = String(a.id);
  const today = utcDayKey();
  let bal = balances[uidKey] || { pts: 0, lastCheckinDay: "", lastPostRewardDay: "" };
  let earnedNow = 0;

  if (isNew && Number(bal.pts || 0) === 0 && !bal.welcomed) {
    bal.pts = POINTS_WELCOME;
    bal.welcomed = true;
    earnedNow += POINTS_WELCOME;
  }
  if (bal.lastCheckinDay !== today) {
    bal.pts = Number(bal.pts || 0) + POINTS_CHECKIN_DAILY;
    bal.lastCheckinDay = today;
    earnedNow += POINTS_CHECKIN_DAILY;
  }
  if (earnedNow > 0 || !balances[uidKey]) {
    balances[uidKey] = bal;
    await env.DB.put("balances", JSON.stringify(balances));
  }

  if (b && b.loggedInWebApp) {
    tg(env, "sendMessage", {
      chat_id: a.id,
      text: "You are logged into Employer99 (Balance: " + bal.pts + " pts). Create your posts right here in the bot—posts auto-delete after 1 week, and alerts go out every 8–15 minutes."
    }).catch(() => {});
  }

  return { ok: true, isNew, me: rec, users: pub(users), balance: bal.pts, earnedNow };
}

/* ---------- Read-only posts fetch + user point balance for Mini App ---------- */
async function getPostsHandler(b, env) {
  const a = await resolveAuth(b, env);
  if (!a) return { error: "login" };
  const now = Date.now();
  const posts = (await getPosts(env)).map(p => decoratePostForClient(p, now));
  const balances = await getBalances(env);
  const bal = balances[String(a.id)] || { pts: 0 };
  return { ok: true, posts, balance: Number(bal.pts || 0) };
}

/* ---------- Spend points to boost a user's own active post ---------- */
async function boostPostHandler(b, env) {
  const a = await resolveAuth(b, env);
  if (!a) return { error: "login" };

  const tierKey = b && b.tier === "spotlight" ? "spotlight" : "standard";
  const tier = BOOST_COSTS[tierKey];
  const postId = Number(b && b.postId);
  if (!postId) return { error: "invalid_post" };

  const now = Date.now();
  const posts = await getPosts(env);
  const idx = posts.findIndex(p => Number(p.id) === postId);
  if (idx < 0) return { error: "post_not_found" };
  if (Number(posts[idx].uid) !== Number(a.id)) return { error: "not_owner" };

  if (tierKey === "spotlight") {
    const activeSpotlights = posts.filter(
      p => p.id !== postId && p.boostType === "spotlight" && Number(p.boostUntil || 0) > now
    ).length;
    if (activeSpotlights >= MAX_ACTIVE_SPOTLIGHTS) {
      return { error: "spotlight_full", message: "Both Spotlight slots are currently active. Try Standard Boost or wait for a slot to open." };
    }
  }

  const balances = await getBalances(env);
  const uidKey = String(a.id);
  const bal = balances[uidKey] || { pts: 0, lastCheckinDay: "", lastPostRewardDay: "" };
  if (Number(bal.pts || 0) < tier.cost) {
    return { error: "insufficient_points", balance: Number(bal.pts || 0), required: tier.cost };
  }

  bal.pts = Number(bal.pts || 0) - tier.cost;
  balances[uidKey] = bal;

  const baseTime = Math.max(now, Number(posts[idx].boostUntil || 0));
  const maxAllowedExpiry = Number(posts[idx].ts || now) + POST_TTL_MS;
  posts[idx].boostType = tierKey;
  posts[idx].boostUntil = Math.min(baseTime + tier.durationMs, maxAllowedExpiry);

  await env.DB.put("balances", JSON.stringify(balances));
  await env.DB.put("posts", JSON.stringify(posts));

  return {
    ok: true,
    balance: bal.pts,
    post: decoratePostForClient(posts[idx], now),
    posts: posts.map(p => decoratePostForClient(p, now))
  };
}

/* ---------- Telegram bot webhook: anti-spam + points + 5-user post cap ---------- */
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
  const isNewUser = existingIdx < 0;

  if (isNewUser) {
    users.push(rec);
    await env.DB.put("users", JSON.stringify(users.slice(-500)));
    await announceNewMember(env, rec, users);
  } else if (users[existingIdx].name !== rec.name || users[existingIdx].username !== rec.username) {
    users[existingIdx] = rec;
    await env.DB.put("users", JSON.stringify(users.slice(-500)));
  }

  const balances = await getBalances(env);
  const uidKey = String(from.id);
  const bal = balances[uidKey] || { pts: 0, lastCheckinDay: "", lastPostRewardDay: "" };
  if (isNewUser && !bal.welcomed) {
    bal.pts = Number(bal.pts || 0) + POINTS_WELCOME;
    bal.welcomed = true;
    balances[uidKey] = bal;
    await env.DB.put("balances", JSON.stringify(balances));
  }

  const stats = await recordBotEngagement(env, from.id);
  const handle = formatHandle(rec);
  const ownerUser = isOwner(from.id, env, users);

  if (cmd === "/id") {
    await say("Your Telegram ID: " + from.id);
    return { ok: true };
  }

  if (cmd === "/points") {
    await say(
      "Your Employer99 Points: " + Number(bal.pts || 0) + " pts\n\n" +
      "How to earn:\n" +
      "• +" + POINTS_WELCOME + " pts: New member welcome\n" +
      "• +" + POINTS_POST_DAILY + " pts: First valid link post each day\n" +
      "• +" + POINTS_CHECKIN_DAILY + " pts: Daily Mini App check-in\n\n" +
      "Boost your posts in the Mini App:\n" +
      "• Standard Boost (24h): " + BOOST_COSTS.standard.cost + " pts\n" +
      "• Spotlight Boost (48h, top pin): " + BOOST_COSTS.spotlight.cost + " pts"
    );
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
    await say(
      "Welcome " + handle + "! Balance: " + Number(bal.pts || 0) + " pts.\n" +
      "Send a description (15+ chars) with your https:// link(s) to publish a post (+" + POINTS_POST_DAILY + " pts/day). Posts auto-expire after 1 week, and the app updates every 8–15 minutes. Use /points anytime."
    );
    return { ok: true };
  }

  if (!text.startsWith("/")) {
    const now = Date.now();
    const posts = await getPosts(env);
    const authorId = Number(from.id);

    // Anti-spam check 1: 10-minute cooldown per user
    const userPosts = posts.filter(p => Number(p.uid) === authorId);
    const lastUserPostTs = userPosts.reduce((mx, p) => Math.max(mx, Number(p.ts || 0)), 0);
    if (lastUserPostTs && (now - lastUserPostTs) < POST_COOLDOWN_MS) {
      const waitMin = Math.ceil((POST_COOLDOWN_MS - (now - lastUserPostTs)) / 60000);
      await say("Anti-spam cooldown: please wait " + waitMin + " more minute" + (waitMin === 1 ? "" : "s") + " before posting again.");
      return { ok: true };
    }

    // Anti-spam check 2: require valid https:// link + minimum 15-character description
    const links = extractLinks(text).filter(u => /^https:\/\//i.test(u));
    const description = text.replace(/https?:\/\/[^\s<>()]+/gi, "").replace(/\s{2,}/g, " ").trim();
    if (!links.length || description.length < MIN_DESC_LEN) {
      await say("Please include at least one https:// link and a description of at least " + MIN_DESC_LEN + " characters so members know what your link is about.");
      return { ok: true };
    }

    // Anti-spam check 3: block duplicate URL by same user within 7 days
    const existingUrls = new Set(userPosts.flatMap(p => Array.isArray(p.links) ? p.links.map(x => x.toLowerCase()) : []));
    if (links.some(l => existingUrls.has(l.toLowerCase()))) {
      await say("You already posted that link within the last 7 days. Wait for it to expire or share a different link.");
      return { ok: true };
    }

    // Enforce 5 active posting users cap
    const activeAuthorIds = new Set(posts.map(p => Number(p.uid)).filter(Boolean));
    let allowedList = (await getAllowedPostUsers(env)).map(Number).filter(id => activeAuthorIds.has(id));
    if (!allowedList.length && activeAuthorIds.size) {
      allowedList = [...activeAuthorIds].slice(0, MAX_POSTING_USERS);
    }
    const allowedAuthors = new Set(allowedList.map(Number));
    if (!allowedAuthors.has(authorId)) {
      if (allowedAuthors.size >= MAX_POSTING_USERS) {
        await say("Posting limit reached: only " + MAX_POSTING_USERS + " users can publish posts at a time.");
        return { ok: true };
      }
      allowedAuthors.add(authorId);
      await env.DB.put("allowed_post_users", JSON.stringify([...allowedAuthors]));
    }

    // Award +5 pts once per UTC day for valid link post
    const today = utcDayKey(now);
    let earnedPostPts = 0;
    if (bal.lastPostRewardDay !== today) {
      bal.pts = Number(bal.pts || 0) + POINTS_POST_DAILY;
      bal.lastPostRewardDay = today;
      earnedPostPts = POINTS_POST_DAILY;
      balances[uidKey] = bal;
      await env.DB.put("balances", JSON.stringify(balances));
    }

    const nextId = posts.length ? Math.max(...posts.map(x => Number(x.id) || 0)) + 1 : 1;
    const post = {
      id: nextId,
      uid: from.id,
      username: from.username || "",
      name: from.first_name || from.username || "friend",
      description,
      links,
      ts: now,
      boostType: null,
      boostUntil: 0
    };
    posts.push(post);
    await env.DB.put("posts", JSON.stringify(posts.slice(-300)));

    stats.postsCreated = Number(stats.postsCreated || 0) + 1;
    await env.DB.put("stats", JSON.stringify(stats));

    const ptsNote = earnedPostPts
      ? " (+" + earnedPostPts + " pts earned! Balance: " + bal.pts + " pts)"
      : " (Balance: " + bal.pts + " pts)";

    await say(
      "Saved your post as " + handle + " with " + links.length + " link" + (links.length > 1 ? "s" : "") + ptsNote +
      ". Open the Mini App to spend points on a Boost. Posts auto-delete after 1 week; alerts run every 8–15 minutes."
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
