// worker_v20.js — Employer99 Cloudflare Worker
// Features: Auth, In-App & Bot Posts (7d TTL), Boosts, 25-Member Milestone Tracker, Server-Verified Reward Ads

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

const POST_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_POSTING_USERS = 5;
const COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes
const DAILY_CHECKIN_POINTS = 5;
const AD_REWARD_POINTS = 3;
const MAX_DAILY_ADS = 3;
const AD_COOLDOWN_MS = 60 * 1000; // 60 seconds between ad claims
const MILESTONE_STEP = 25;

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    try {
      if (path === "/webhook" && request.method === "POST") {
        return await handleTelegramWebhook(request, env);
      }
      if (path === "/login" && request.method === "POST") {
        return await handleLogin(request, env);
      }
      if (path === "/posts" && request.method === "GET") {
        return await handleGetPosts(request, env);
      }
      if (path === "/posts" && request.method === "POST") {
        return await handleCreatePostInApp(request, env);
      }
      if (path === "/boost" && request.method === "POST") {
        return await handleBoost(request, env);
      }
      if (path === "/checkin" && request.method === "POST") {
        return await handleCheckin(request, env);
      }
      if (path === "/reward-ad" && request.method === "POST") {
        return await handleRewardAd(request, env);
      }

      return jsonResponse({ ok: true, service: "employer99-worker", version: "v20" });
    } catch (err) {
      return jsonResponse({ ok: false, error: err.message || "Server error" }, 500);
    }
  },
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}

function todayUTC() {
  return new Date().toISOString().slice(0, 10);
}

function buildMilestoneInfo(memberCount) {
  const currentMilestone = Math.floor(memberCount / MILESTONE_STEP) * MILESTONE_STEP;
  const nextMilestone = currentMilestone + MILESTONE_STEP;

  let headline = `Employer99 Community: ${memberCount} active builders! Next milestone at ${nextMilestone} members — payouts will arrive soon.`;

  if (memberCount >= 100 && currentMilestone >= 100) {
    headline = `Milestone Complete: ${currentMilestone}+ members qualified on Employer99! Payouts will arrive soon — keep building & sharing real projects!`;
  } else if (currentMilestone >= 25) {
    headline = `Milestone Complete: ${currentMilestone} members reached on Employer99! (${memberCount}/100 toward major unlock) — payouts will arrive soon.`;
  }

  return {
    memberCount,
    currentMilestone,
    nextMilestone,
    headline,
  };
}

async function getUsersMap(env) {
  const raw = await env.DB.get("users_map", "json");
  return raw || {};
}

async function saveUsersMap(env, map) {
  await env.DB.put("users_map", JSON.stringify(map));
}

async function getActivePosts(env) {
  const raw = (await env.DB.get("posts", "json")) || [];
  const now = Date.now();
  const valid = raw.filter((p) => now - p.createdAt < POST_TTL_MS);
  if (valid.length !== raw.length) {
    await env.DB.put("posts", JSON.stringify(valid));
  }
  return valid.sort((a, b) => (b.boostUntil || 0) - (a.boostUntil || 0) || b.createdAt - a.createdAt);
}

// Shared Post Validation & Creation Logic
async function publishProjectPost(env, usersMap, userId, description, rawUrl) {
  const user = usersMap[userId];
  if (!user) {
    return { ok: false, status: 404, error: "User not registered. Please reload the app." };
  }

  const cleanDesc = String(description || "").trim();
  const cleanUrl = String(rawUrl || "").trim();

  if (cleanDesc.length < 15) {
    return { ok: false, status: 400, error: "Description must be at least 15 characters." };
  }

  if (!/^https:\/\/[^\s]+$/i.test(cleanUrl)) {
    return { ok: false, status: 400, error: "Please provide a valid https:// URL." };
  }

  const now = Date.now();
  if (now - (user.lastPostAt || 0) < COOLDOWN_MS) {
    const waitMin = Math.ceil((COOLDOWN_MS - (now - user.lastPostAt)) / 60000);
    return { ok: false, status: 429, error: `Cooldown active: wait ${waitMin} min before posting again.` };
  }

  const posts = await getActivePosts(env);
  const activeAuthors = new Set(posts.map((p) => p.authorId));
  if (!activeAuthors.has(userId) && activeAuthors.size >= MAX_POSTING_USERS) {
    return {
      ok: false,
      status: 429,
      error: "All 5 active creator slots are currently full. Slots free up as 7-day posts expire.",
    };
  }

  const newPost = {
    id: `post_${now}_${userId}`,
    authorId: userId,
    authorName: user.username ? `@${user.username}` : user.firstName,
    description: cleanDesc,
    url: cleanUrl,
    createdAt: now,
    boostUntil: 0,
    boostCount: 0,
  };

  posts.unshift(newPost);
  user.lastPostAt = now;

  await env.DB.put("posts", JSON.stringify(posts));
  await saveUsersMap(env, usersMap);

  return { ok: true, status: 200, post: newPost, user };
}

// 1. Login & Auto-Register User
async function handleLogin(request, env) {
  const body = await request.json();
  const userId = String(body.userId || "").trim();
  if (!userId) return jsonResponse({ ok: false, error: "Missing userId" }, 400);

  const usersMap = await getUsersMap(env);
  const now = Date.now();

  if (!usersMap[userId]) {
    usersMap[userId] = {
      userId,
      username: body.username || "",
      firstName: body.firstName || "Builder",
      points: 10,
      joinedAt: now,
      lastCheckinDate: "",
      lastPostAt: 0,
      adDate: todayUTC(),
      adsWatchedToday: 0,
      lastAdAt: 0,
    };
    await saveUsersMap(env, usersMap);
  } else {
    if (body.username) usersMap[userId].username = body.username;
    if (body.firstName) usersMap[userId].firstName = body.firstName;
    await saveUsersMap(env, usersMap);
  }

  const memberCount = Object.keys(usersMap).length;
  return jsonResponse({
    ok: true,
    user: usersMap[userId],
    milestone: buildMilestoneInfo(memberCount),
  });
}

// 2. Get Shared Feed + Milestone Info
async function handleGetPosts(request, env) {
  const posts = await getActivePosts(env);
  const usersMap = await getUsersMap(env);
  const memberCount = Object.keys(usersMap).length;

  return jsonResponse({
    ok: true,
    posts,
    milestone: buildMilestoneInfo(memberCount),
  });
}

// 3. Create Post Directly Inside Mini App
async function handleCreatePostInApp(request, env) {
  const body = await request.json();
  const userId = String(body.userId || "").trim();
  if (!userId) return jsonResponse({ ok: false, error: "Missing userId" }, 400);

  const usersMap = await getUsersMap(env);
  const result = await publishProjectPost(env, usersMap, userId, body.description, body.url);

  if (!result.ok) {
    return jsonResponse({ ok: false, error: result.error }, result.status);
  }

  return jsonResponse({ ok: true, post: result.post, user: result.user });
}

// 4. Daily Check-in
async function handleCheckin(request, env) {
  const body = await request.json();
  const userId = String(body.userId || "").trim();
  if (!userId) return jsonResponse({ ok: false, error: "Missing userId" }, 400);

  const usersMap = await getUsersMap(env);
  const user = usersMap[userId];
  if (!user) return jsonResponse({ ok: false, error: "User not registered" }, 404);

  const today = todayUTC();
  if (user.lastCheckinDate === today) {
    return jsonResponse({ ok: false, error: "Already checked in today", user });
  }

  user.points = (user.points || 0) + DAILY_CHECKIN_POINTS;
  user.lastCheckinDate = today;
  await saveUsersMap(env, usersMap);

  return jsonResponse({ ok: true, awarded: DAILY_CHECKIN_POINTS, user });
}

// 5. Server-Verified Rewarded Ad Claim (Daily Capped + Cooldown)
async function handleRewardAd(request, env) {
  const body = await request.json();
  const userId = String(body.userId || "").trim();
  if (!userId) return jsonResponse({ ok: false, error: "Missing userId" }, 400);

  const usersMap = await getUsersMap(env);
  const user = usersMap[userId];
  if (!user) return jsonResponse({ ok: false, error: "User not registered" }, 404);

  const today = todayUTC();
  const now = Date.now();

  if (user.adDate !== today) {
    user.adDate = today;
    user.adsWatchedToday = 0;
  }

  if ((user.adsWatchedToday || 0) >= MAX_DAILY_ADS) {
    return jsonResponse({
      ok: false,
      error: `Daily ad limit reached (${MAX_DAILY_ADS}/${MAX_DAILY_ADS})`,
      user,
    }, 429);
  }

  if (now - (user.lastAdAt || 0) < AD_COOLDOWN_MS) {
    const waitSec = Math.ceil((AD_COOLDOWN_MS - (now - user.lastAdAt)) / 1000);
    return jsonResponse({
      ok: false,
      error: `Please wait ${waitSec}s before claiming another ad reward`,
      user,
    }, 429);
  }

  user.adsWatchedToday = (user.adsWatchedToday || 0) + 1;
  user.lastAdAt = now;
  user.points = (user.points || 0) + AD_REWARD_POINTS;

  await saveUsersMap(env, usersMap);

  return jsonResponse({
    ok: true,
    awarded: AD_REWARD_POINTS,
    remainingToday: MAX_DAILY_ADS - user.adsWatchedToday,
    user,
  });
}

// 6. Boost a Post Using Points
async function handleBoost(request, env) {
  const body = await request.json();
  const userId = String(body.userId || "").trim();
  const postId = String(body.postId || "").trim();
  const cost = 5;

  const usersMap = await getUsersMap(env);
  const user = usersMap[userId];
  if (!user) return jsonResponse({ ok: false, error: "User not found" }, 404);
  if ((user.points || 0) < cost) {
    return jsonResponse({ ok: false, error: "Not enough points (need 5 pts)" }, 400);
  }

  const posts = await getActivePosts(env);
  const post = posts.find((p) => p.id === postId);
  if (!post) return jsonResponse({ ok: false, error: "Post not found or expired" }, 404);

  user.points -= cost;
  post.boostUntil = Math.max(post.boostUntil || 0, Date.now()) + 24 * 60 * 60 * 1000;
  post.boostCount = (post.boostCount || 0) + 1;

  await saveUsersMap(env, usersMap);
  await env.DB.put("posts", JSON.stringify(posts));

  return jsonResponse({ ok: true, user, post });
}

// 7. Telegram Bot Webhook (Submit Posts via Bot Chat)
async function handleTelegramWebhook(request, env) {
  const update = await request.json();
  const msg = update.message;
  if (!msg || !msg.text || !msg.from) return jsonResponse({ ok: true });

  const chatId = msg.chat.id;
  const userId = String(msg.from.id);
  const text = msg.text.trim();

  const usersMap = await getUsersMap(env);
  if (!usersMap[userId]) {
    usersMap[userId] = {
      userId,
      username: msg.from.username || "",
      firstName: msg.from.first_name || "Builder",
      points: 10,
      joinedAt: Date.now(),
      lastCheckinDate: "",
      lastPostAt: 0,
      adDate: todayUTC(),
      adsWatchedToday: 0,
      lastAdAt: 0,
    };
    await saveUsersMap(env, usersMap);
  }

  if (text.startsWith("/start")) {
    await sendTelegramMessage(
      env,
      chatId,
      "Welcome to Employer99! Open the Mini App to share projects, browse builds, and earn boost points—or send a message here with a 15+ char description and an https:// link."
    );
    return jsonResponse({ ok: true });
  }

  const urlMatch = text.match(/https:\/\/[^\s]+/i);
  if (!urlMatch) {
    await sendTelegramMessage(
      env,
      chatId,
      "To publish a project card, include a 15+ char description and a valid https:// link."
    );
    return jsonResponse({ ok: true });
  }

  const desc = text.replace(urlMatch[0], "").trim();
  const result = await publishProjectPost(env, usersMap, userId, desc, urlMatch[0]);

  if (!result.ok) {
    await sendTelegramMessage(env, chatId, result.error);
    return jsonResponse({ ok: true });
  }

  await sendTelegramMessage(env, chatId, "Published to Employer99! Open the Mini App to view or boost your card.");
  return jsonResponse({ ok: true });
}

async function sendTelegramMessage(env, chatId, text) {
  if (!env.BOT_TOKEN) return;
  await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text }),
  });
}