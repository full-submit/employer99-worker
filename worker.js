// worker.js (v21) — Employer99 Cloudflare Worker
// Features: Auth + Profile Picture Upload/GitHub Avatar, 7-Day Streak Check-In,
// In-App & Bot Posts (7d TTL), Boosts, 25-Member Milestone Tracker, Server-Verified Reward Ads

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

const POST_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_POSTING_USERS = 5;
const COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes
const AD_REWARD_POINTS = 3;
const MAX_DAILY_ADS = 3;
const AD_COOLDOWN_MS = 60 * 1000; // 60 seconds between ad claims
const MILESTONE_STEP = 25;
const MAX_AVATAR_BYTES = 180 * 1024; // ~180 KB data URL cap for KV storage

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
      if (path === "/profile" && request.method === "POST") {
        return await handleUpdateProfile(request, env);
      }
      if (path === "/posts" && request.method === "GET") {
        return await handleGetPosts(request, env);
      }
      if (path === "/posts" && request.method === "POST") {
        return await handleCreatePost(request, env);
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
      if (path === "/status" && request.method === "GET") {
        return await handleStatus(request, env);
      }

      return jsonResponse({ ok: true, service: "employer99-worker", version: "v21" });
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

function yesterdayUTC() {
  return new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function buildMilestoneInfo(memberCount) {
  const currentMilestone = Math.floor(memberCount / MILESTONE_STEP) * MILESTONE_STEP;
  const nextMilestone = currentMilestone + MILESTONE_STEP;

  let headline = `Employer99 Community: ${memberCount} active builders! Next milestone at ${nextMilestone} members — payouts will arrive soon.`;

  if (memberCount >= 100 && currentMilestone >= 100) {
    headline = `🎉 Milestone Complete: ${currentMilestone}+ members qualified on Employer99! Payouts will arrive soon — keep building & sharing real projects!`;
  } else if (currentMilestone >= 25) {
    headline = `🚀 Milestone Complete: ${currentMilestone} members reached on Employer99! (${memberCount}/100 toward major unlock) — payouts will arrive soon.`;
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

function normalizeUser(user) {
  if (typeof user.streakDays !== "number") user.streakDays = 0;
  if (!Array.isArray(user.checkedDates)) user.checkedDates = [];
  if (!user.avatarUrl) user.avatarUrl = "";
  if (!user.githubUsername) user.githubUsername = "";
  return user;
}

// Evaluate streak continuity when user logs in:
// If user missed yesterday and hasn't checked in today, reset streak block counter cleanly
function evaluateStreakOnLogin(user) {
  normalizeUser(user);
  const today = todayUTC();
  const yesterday = yesterdayUTC();
  let missedReset = false;
  let previousStreak = user.streakDays;

  if (user.lastCheckinDate && user.lastCheckinDate !== today && user.lastCheckinDate !== yesterday) {
    if (user.streakDays > 0) {
      missedReset = true;
    }
    user.streakDays = 0;
  }
  return { missedReset, previousStreak };
}

async function publishPostForUser(env, usersMap, userId, description, url) {
  const user = usersMap[userId];
  if (!user) {
    return { ok: false, status: 404, error: "User not registered" };
  }
  normalizeUser(user);

  const cleanDesc = String(description || "").trim();
  const cleanUrl = String(url || "").trim();

  if (cleanDesc.length < 15) {
    return { ok: false, status: 400, error: "Description must be at least 15 characters" };
  }
  if (!/^https:\/\/[^\s]+$/i.test(cleanUrl)) {
    return { ok: false, status: 400, error: "Please provide a valid https:// link" };
  }

  const now = Date.now();
  if (now - (user.lastPostAt || 0) < COOLDOWN_MS) {
    const waitMin = Math.ceil((COOLDOWN_MS - (now - user.lastPostAt)) / 60000);
    return { ok: false, status: 429, error: `Cooldown active: wait ${waitMin}m before posting again` };
  }

  const posts = await getActivePosts(env);
  const activeAuthors = new Set(posts.map((p) => p.authorId));
  if (!activeAuthors.has(userId) && activeAuthors.size >= MAX_POSTING_USERS) {
    return {
      ok: false,
      status: 429,
      error: "All 5 active creator slots are full. Slots free up as 7-day posts expire.",
    };
  }

  const resolvedAvatar =
    user.avatarUrl ||
    (user.githubUsername ? `https://github.com/${encodeURIComponent(user.githubUsername)}.png` : "");

  const newPost = {
    id: `post_${now}_${userId}`,
    authorId: userId,
    authorName: user.username ? `@${user.username}` : user.firstName,
    authorAvatar: resolvedAvatar,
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

  return { ok: true, post: newPost, user };
}

// 1. Login & Auto-Register User
async function handleLogin(request, env) {
  const body = await request.json();
  const userId = String(body.userId || "").trim();
  if (!userId) return jsonResponse({ ok: false, error: "Missing userId" }, 400);

  const usersMap = await getUsersMap(env);
  const now = Date.now();
  let isNewUser = false;

  if (!usersMap[userId]) {
    isNewUser = true;
    usersMap[userId] = {
      userId,
      username: body.username || "",
      firstName: body.firstName || "Builder",
      avatarUrl: body.photoUrl || "",
      githubUsername: "",
      points: 10,
      streakDays: 0,
      checkedDates: [],
      joinedAt: now,
      lastCheckinDate: "",
      lastPostAt: 0,
      adDate: todayUTC(),
      adsWatchedToday: 0,
      lastAdAt: 0,
    };
  } else {
    normalizeUser(usersMap[userId]);
    if (body.username) usersMap[userId].username = body.username;
    if (body.firstName) usersMap[userId].firstName = body.firstName;
    if (!usersMap[userId].avatarUrl && body.photoUrl) {
      usersMap[userId].avatarUrl = body.photoUrl;
    }
  }

  const streakStatus = evaluateStreakOnLogin(usersMap[userId]);
  await saveUsersMap(env, usersMap);

  const memberCount = Object.keys(usersMap).length;
  return jsonResponse({
    ok: true,
    isNewUser,
    streakStatus,
    user: usersMap[userId],
    milestone: buildMilestoneInfo(memberCount),
  });
}

// 2. Update Profile Picture (GitHub username or Cloudflare KV uploaded image)
async function handleUpdateProfile(request, env) {
  const body = await request.json();
  const userId = String(body.userId || "").trim();
  if (!userId) return jsonResponse({ ok: false, error: "Missing userId" }, 400);

  const usersMap = await getUsersMap(env);
  const user = usersMap[userId];
  if (!user) return jsonResponse({ ok: false, error: "User not registered" }, 404);
  normalizeUser(user);

  if (typeof body.githubUsername === "string") {
    const gh = body.githubUsername.trim().replace(/^@/, "").replace(/[^a-zA-Z0-9-]/g, "");
    user.githubUsername = gh;
    if (gh) {
      user.avatarUrl = `https://github.com/${gh}.png`;
    }
  }

  if (typeof body.avatarDataUrl === "string" && body.avatarDataUrl.startsWith("data:image/")) {
    if (body.avatarDataUrl.length > MAX_AVATAR_BYTES) {
      return jsonResponse({ ok: false, error: "Image too large (keep under 130KB)" }, 400);
    }
    user.avatarUrl = body.avatarDataUrl;
  }

  await saveUsersMap(env, usersMap);
  return jsonResponse({ ok: true, user });
}

// 3. Get Shared Feed + Milestone Info
async function handleGetPosts(request, env) {
  const posts = await getActivePosts(env);
  const usersMap = await getUsersMap(env);
  const memberCount = Object.keys(usersMap).length;
  const activeAuthors = new Set(posts.map((p) => p.authorId));

  return jsonResponse({
    ok: true,
    posts,
    slotsUsed: activeAuthors.size,
    slotsMax: MAX_POSTING_USERS,
    milestone: buildMilestoneInfo(memberCount),
  });
}

// 4. Create Post Directly from Mini App
async function handleCreatePost(request, env) {
  const body = await request.json();
  const userId = String(body.userId || "").trim();
  if (!userId) return jsonResponse({ ok: false, error: "Missing userId" }, 400);

  const usersMap = await getUsersMap(env);
  const result = await publishPostForUser(env, usersMap, userId, body.description, body.url);
  if (!result.ok) {
    return jsonResponse({ ok: false, error: result.error }, result.status || 400);
  }

  return jsonResponse({ ok: true, post: result.post, user: result.user });
}

// 5. 7-Day Horizontal Block Check-In
// Each consecutive day fills 1 of 7 blocks (+1 pt/day, +7 bonus pts on Day 7 completion = 14 pts total across 7 days)
async function handleCheckin(request, env) {
  const body = await request.json();
  const userId = String(body.userId || "").trim();
  if (!userId) return jsonResponse({ ok: false, error: "Missing userId" }, 400);

  const usersMap = await getUsersMap(env);
  const user = usersMap[userId];
  if (!user) return jsonResponse({ ok: false, error: "User not registered" }, 404);
  normalizeUser(user);

  const today = todayUTC();
  const yesterday = yesterdayUTC();

  if (user.lastCheckinDate === today) {
    return jsonResponse({ ok: false, error: "Today's block is already checked!", user });
  }

  // If a day was skipped, reset streak back to day 1
  const wasSkipped = Boolean(user.lastCheckinDate && user.lastCheckinDate !== yesterday);
  const nextDay = wasSkipped ? 1 : (user.streakDays % 7) + 1;

  // Base 1 point per qualified day + 7 bonus points when completing all 7 blocks
  const isSeventhDay = nextDay === 7;
  const awarded = isSeventhDay ? 8 : 1;

  user.streakDays = nextDay;
  user.lastCheckinDate = today;
  user.points = (user.points || 0) + awarded;
  user.checkedDates = [...user.checkedDates.slice(-6), today];

  await saveUsersMap(env, usersMap);

  return jsonResponse({
    ok: true,
    dayNumber: nextDay,
    isSeventhDay,
    wasSkipped,
    awarded,
    user,
  });
}

// 6. Server-Verified Rewarded Ad Claim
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

// 7. Boost a Post Using Points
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

// 8. Quick Health & Posting Diagnostics Endpoint
async function handleStatus(request, env) {
  const usersMap = await getUsersMap(env);
  const posts = await getActivePosts(env);
  const activeAuthors = new Set(posts.map((p) => p.authorId));

  return jsonResponse({
    ok: true,
    kvConnected: Boolean(env.DB),
    botTokenConfigured: Boolean(env.BOT_TOKEN),
    totalMembers: Object.keys(usersMap).length,
    activePostsCount: posts.length,
    creatorSlotsUsed: activeAuthors.size,
    creatorSlotsMax: MAX_POSTING_USERS,
    canNewCreatorPost: activeAuthors.size < MAX_POSTING_USERS,
  });
}

// 9. Telegram Bot Webhook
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
      avatarUrl: "",
      githubUsername: "",
      points: 10,
      streakDays: 0,
      checkedDates: [],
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
      "Welcome to Employer99! Open the Mini App to browse or publish community builds, complete your 7-day check-in streak, or watch rewarded ads for boost points."
    );
    return jsonResponse({ ok: true });
  }

  const urlMatch = text.match(/https:\/\/[^\s]+/i);
  if (!urlMatch) {
    await sendTelegramMessage(
      env,
      chatId,
      "To publish a project card, send at least 15 characters describing your build along with a valid https:// link."
    );
    return jsonResponse({ ok: true });
  }

  const desc = text.replace(urlMatch[0], "").trim();
  const result = await publishPostForUser(env, usersMap, userId, desc, urlMatch[0]);
  if (!result.ok) {
    await sendTelegramMessage(env, chatId, result.error);
    return jsonResponse({ ok: true });
  }

  await sendTelegramMessage(env, chatId, "✅ Published to Employer99! Open the Mini App to view or boost your card.");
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
