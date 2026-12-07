// worker_v26.js — Employer99 Cloudflare Worker
// Features:
// - Red, Green & Blue Clans System (/clan/join, /clan/stats) + Community Reward Pool Share
// - Bot & Mini App Opens/Views Counter (/status)
// - 3-Day Expiring Task Chat Threads (Auto-"Hi" + Task Checklist on Accept, Interactive Checklists, Two-Way User Replies)
// - Task Owner Grant / Decline Controls + Optional Team / Followers Handshake Invite
// - Global Members Registry (/members) Sorted by Tasks Accepted, Per-User Post Count (e.g. 3/5), Blue & Red Bell Alerts
// - Live URL Favicon & Domain Metadata Extraction, 7-Day Streak Check-In, Rewarded Ads, Tiered Boosters, 25-Member Milestone Ticker

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

const POST_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const THREAD_TTL_MS = 3 * 24 * 60 * 60 * 1000; // 3 days for task messages
const MAX_POSTING_USERS = 5;
const COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes
const AD_REWARD_POINTS = 3;
const MAX_DAILY_ADS = 3;
const AD_COOLDOWN_MS = 60 * 1000;
const MILESTONE_STEP = 25;
const MAX_AVATAR_BYTES = 180 * 1024;
const TEAM_HANDSHAKE_COST_PTS = 2;

const CLANS = {
  red: { id: "red", name: "Red Forge", color: "#ef4444", badge: "🔴 Red" },
  green: { id: "green", name: "Green Pulse", color: "#22c55e", badge: "🟢 Green" },
  blue: { id: "blue", name: "Blue Wave", color: "#3b82f6", badge: "🔵 Blue" },
};

const BOOST_PLANS = {
  spark: { id: "spark", label: "Quick Spark", durationMs: 2 * 60 * 60 * 1000, cost: 2, tier: 1 },
  surge: { id: "surge", label: "Hot Surge", durationMs: 12 * 60 * 60 * 1000, cost: 5, tier: 2 },
  blaze: { id: "blaze", label: "Blazing 24h", durationMs: 24 * 60 * 60 * 1000, cost: 9, tier: 3 },
};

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
      if (path === "/clan/join" && request.method === "POST") {
        return await handleJoinClan(request, env);
      }
      if (path === "/clan/stats" && request.method === "GET") {
        return await handleClanStats(request, env);
      }
      if (path === "/members" && request.method === "GET") {
        return await handleGetMembers(request, env);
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
      if (path === "/threads" && request.method === "GET") {
        return await handleGetThreads(request, env);
      }
      if (path === "/threads/accept" && request.method === "POST") {
        return await handleAcceptTask(request, env);
      }
      if (path === "/threads/reply" && request.method === "POST") {
        return await handleThreadReply(request, env);
      }
      if (path === "/threads/toggle-check" && request.method === "POST") {
        return await handleToggleChecklistItem(request, env);
      }
      if (path === "/threads/decision" && request.method === "POST") {
        return await handleOwnerDecision(request, env);
      }
      if (path === "/threads/team-invite" && request.method === "POST") {
        return await handleTeamInvite(request, env);
      }
      if (path === "/threads/team-respond" && request.method === "POST") {
        return await handleTeamRespond(request, env);
      }
      if (path === "/status" && request.method === "GET") {
        return await handleStatus(request, env);
      }

      return jsonResponse({ ok: true, service: "employer99-worker", version: "v26" });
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

async function recordAppView(env, source = "miniapp") {
  const stats = (await env.DB.get("app_metrics", "json")) || {
    totalViews: 0,
    telegramViews: 0,
    browserViews: 0,
    botWebhookHits: 0,
    dailyViews: {},
  };
  const today = todayUTC();
  stats.totalViews = (stats.totalViews || 0) + 1;
  if (source === "telegram") stats.telegramViews = (stats.telegramViews || 0) + 1;
  else if (source === "bot") stats.botWebhookHits = (stats.botWebhookHits || 0) + 1;
  else stats.browserViews = (stats.browserViews || 0) + 1;

  stats.dailyViews = stats.dailyViews || {};
  stats.dailyViews[today] = (stats.dailyViews[today] || 0) + 1;

  // Keep only last 14 days of daily breakdown
  const keys = Object.keys(stats.dailyViews).sort();
  if (keys.length > 14) {
    for (const k of keys.slice(0, keys.length - 14)) {
      delete stats.dailyViews[k];
    }
  }
  await env.DB.put("app_metrics", JSON.stringify(stats));
  return stats;
}

async function getPoolState(env) {
  return (
    (await env.DB.get("clan_pool", "json")) || {
      totalPoolPts: 50, // Seed community reward pool; grows as ads, boosts, and tasks run
      contributionsCount: 0,
    }
  );
}

async function addToClanPool(env, pts) {
  const amount = Math.max(0, Number(pts) || 0);
  if (!amount) return;
  const pool = await getPoolState(env);
  pool.totalPoolPts = Number(((pool.totalPoolPts || 0) + amount).toFixed(2));
  pool.contributionsCount = (pool.contributionsCount || 0) + 1;
  await env.DB.put("clan_pool", JSON.stringify(pool));
}

function computeClanSummary(usersMap, poolState, viewerUser) {
  const clanTotals = {
    red: { ...CLANS.red, members: 0, points: 0, tasksCompleted: 0, sharePct: 0, estPoolPts: 0 },
    green: { ...CLANS.green, members: 0, points: 0, tasksCompleted: 0, sharePct: 0, estPoolPts: 0 },
    blue: { ...CLANS.blue, members: 0, points: 0, tasksCompleted: 0, sharePct: 0, estPoolPts: 0 },
  };

  let totalClanPoints = 0;
  for (const raw of Object.values(usersMap)) {
    const u = normalizeUser(raw);
    if (u.clan && clanTotals[u.clan]) {
      clanTotals[u.clan].members += 1;
      clanTotals[u.clan].points += u.points || 0;
      clanTotals[u.clan].tasksCompleted += u.tasksCompletedCount || 0;
      totalClanPoints += u.points || 0;
    }
  }

  const poolTotal = poolState.totalPoolPts || 50;
  for (const key of ["red", "green", "blue"]) {
    const share = totalClanPoints > 0 ? clanTotals[key].points / totalClanPoints : 1 / 3;
    clanTotals[key].sharePct = Math.round(share * 100);
    clanTotals[key].estPoolPts = Number((poolTotal * share).toFixed(1));
  }

  let viewerSharePct = 0;
  let viewerEstPayout = 0;
  if (viewerUser && viewerUser.clan && clanTotals[viewerUser.clan]) {
    const myClan = clanTotals[viewerUser.clan];
    const memberShareInClan =
      myClan.points > 0
        ? (viewerUser.points || 0) / myClan.points
        : myClan.members > 0
          ? 1 / myClan.members
          : 0;
    viewerSharePct = Number(((myClan.sharePct / 100) * memberShareInClan * 100).toFixed(1));
    viewerEstPayout = Number((myClan.estPoolPts * memberShareInClan).toFixed(2));
  }

  return {
    poolTotalPts: poolTotal,
    totalClanPoints,
    clans: clanTotals,
    viewerClan: viewerUser ? viewerUser.clan || "" : "",
    viewerSharePct,
    viewerEstPayout,
  };
}

function parseLinkMetadata(rawInput) {
  const str = String(rawInput || "").trim();
  const match =
    str.match(/https?:\/\/[^\s<>"']+/i) ||
    str.match(/(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s<>"']*)?/i);
  if (!match) return null;

  let extracted = match[0].replace(/[),.;!?]+$/, "");
  if (!/^https?:\/\//i.test(extracted)) {
    extracted = "https://" + extracted;
  }

  try {
    const parsed = new URL(extracted);
    if (!parsed.hostname || !parsed.hostname.includes(".")) return null;
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");

    let platform = host;
    if (host.includes("github.com")) platform = "GitHub";
    else if (host.includes("stackoverflow.com")) platform = "Stack Overflow";
    else if (host.includes("drive.google.com") || host.includes("docs.google.com")) platform = "Google Drive";
    else if (host.includes("facebook.com") || host.includes("fb.com")) platform = "Facebook";
    else if (host === "x.com" || host.includes("twitter.com")) platform = "X (Twitter)";
    else if (host.includes("youtube.com") || host.includes("youtu.be")) platform = "YouTube";
    else if (host.includes("t.me") || host.includes("telegram.org")) platform = "Telegram";

    const faviconUrl = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(parsed.hostname)}&sz=64`;
    return {
      url: parsed.toString(),
      hostname: parsed.hostname,
      platform,
      faviconUrl,
    };
  } catch (e) {
    return null;
  }
}

function buildMilestoneInfo(memberCount) {
  const currentMilestone = Math.floor(memberCount / MILESTONE_STEP) * MILESTONE_STEP;
  const nextMilestone = currentMilestone + MILESTONE_STEP;

  let headline = `Employer99 Community: ${memberCount} active builders! Next milestone at ${nextMilestone} members — Clan Stack Pool unlocks as community grows.`;
  if (memberCount >= 100 && currentMilestone >= 100) {
    headline = `🎉 Milestone Complete: ${currentMilestone}+ members qualified on Employer99! Clan Stack Pool active — keep building & earning!`;
  } else if (currentMilestone >= 25) {
    headline = `🚀 Milestone Complete: ${currentMilestone} members reached on Employer99! (${memberCount}/100 toward major unlock) — Clan Stack Pool growing!`;
  }

  return { memberCount, currentMilestone, nextMilestone, headline };
}

async function getUsersMap(env) {
  return (await env.DB.get("users_map", "json")) || {};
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
  return valid.sort((a, b) => {
    const aHot = (a.boostUntil || 0) > now ? (a.boostTier || 1) : 0;
    const bHot = (b.boostUntil || 0) > now ? (b.boostTier || 1) : 0;
    if (bHot !== aHot) return bHot - aHot;
    return (b.boostUntil || 0) - (a.boostUntil || 0) || b.createdAt - a.createdAt;
  });
}

async function getActiveThreads(env) {
  const raw = (await env.DB.get("task_threads", "json")) || [];
  const now = Date.now();
  const valid = raw.filter((t) => now - t.createdAt < THREAD_TTL_MS);
  if (valid.length !== raw.length) {
    await env.DB.put("task_threads", JSON.stringify(valid));
  }
  return valid;
}

async function saveActiveThreads(env, threads) {
  const now = Date.now();
  const valid = threads.filter((t) => now - t.createdAt < THREAD_TTL_MS).slice(0, 200);
  await env.DB.put("task_threads", JSON.stringify(valid));
}

function normalizeUser(user) {
  if (typeof user.streakDays !== "number") user.streakDays = 0;
  if (typeof user.tasksAcceptedCount !== "number") user.tasksAcceptedCount = 0;
  if (typeof user.tasksCompletedCount !== "number") user.tasksCompletedCount = 0;
  if (!Array.isArray(user.checkedDates)) user.checkedDates = [];
  if (!Array.isArray(user.teamConnections)) user.teamConnections = [];
  if (!user.avatarUrl) user.avatarUrl = "";
  if (!user.githubUsername) user.githubUsername = "";
  if (!user.authSource) user.authSource = "telegram";
  if (!user.clan || !CLANS[user.clan]) user.clan = "";
  if (typeof user.telegramChatId !== "string" && typeof user.telegramChatId !== "number") {
    user.telegramChatId = "";
  }
  return user;
}

function evaluateStreakOnLogin(user) {
  normalizeUser(user);
  const today = todayUTC();
  const yesterday = yesterdayUTC();
  let missedReset = false;
  let previousStreak = user.streakDays;

  if (user.lastCheckinDate && user.lastCheckinDate !== today && user.lastCheckinDate !== yesterday) {
    if (user.streakDays > 0) missedReset = true;
    user.streakDays = 0;
  }
  return { missedReset, previousStreak };
}

function parseChecklistSteps(rawChecklist) {
  const str = String(rawChecklist || "").trim();
  if (!str) {
    return [
      { id: "step_1", text: "Open project URL & inspect live build", done: false },
      { id: "step_2", text: "Verify core feature or repo link", done: false },
    ];
  }
  const parts = str
    .split(/
|,|;|\|/)
    .map((s) => s.replace(/^[-*•\d.)\s]+/, "").trim())
    .filter(Boolean)
    .slice(0, 6);

  if (!parts.length) {
    return [{ id: "step_1", text: str.slice(0, 120), done: false }];
  }
  return parts.map((text, idx) => ({
    id: `step_${idx + 1}_${Date.now().toString(36).slice(-3)}`,
    text: text.slice(0, 120),
    done: false,
  }));
}

async function publishPostForUser(env, usersMap, userId, description, rawUrl, taskCriteria, taskRewardPts) {
  const user = usersMap[userId];
  if (!user) return { ok: false, status: 404, error: "User not registered" };
  normalizeUser(user);

  const cleanDesc = String(description || "").trim();
  const linkMeta = parseLinkMetadata(rawUrl);

  if (cleanDesc.length < 15) {
    return { ok: false, status: 400, error: "Description must be at least 15 characters" };
  }
  if (!linkMeta) {
    return { ok: false, status: 400, error: "Please provide a valid URL (e.g. https://github.com/user/repo)" };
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

  const parsedReward = Math.max(1, Math.min(20, Number(taskRewardPts) || 2));
  const cleanCriteria = String(taskCriteria || "Open URL, inspect live build, check off steps")
    .trim()
    .slice(0, 220);

  const newPost = {
    id: `post_${now}_${userId}`,
    authorId: userId,
    authorName: user.username ? `@${user.username}` : user.firstName,
    authorAvatar: resolvedAvatar,
    authorClan: user.clan || "",
    description: cleanDesc,
    url: linkMeta.url,
    hostname: linkMeta.hostname,
    platform: linkMeta.platform,
    faviconUrl: linkMeta.faviconUrl,
    taskCriteria: cleanCriteria,
    taskRewardPts: parsedReward,
    completedCount: 0,
    createdAt: now,
    boostUntil: 0,
    boostCount: 0,
    boostPlan: "",
    boostTier: 0,
  };

  posts.unshift(newPost);
  user.lastPostAt = now;

  await env.DB.put("posts", JSON.stringify(posts));
  await saveUsersMap(env, usersMap);

  return { ok: true, post: newPost, user };
}

// 1. Login & Registration + App Views Counter
async function handleLogin(request, env) {
  const body = await request.json();
  const userId = String(body.userId || "").trim();
  const authSource = body.authSource || (userId.startsWith("web_") ? "browser" : "telegram");
  const metrics = await recordAppView(env, authSource);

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
      authSource,
      clan: "",
      telegramChatId: !userId.startsWith("web_") && /^\d+$/.test(userId) ? userId : "",
      points: 10,
      streakDays: 0,
      tasksAcceptedCount: 0,
      tasksCompletedCount: 0,
      checkedDates: [],
      teamConnections: [],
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
    if (!userId.startsWith("web_") && /^\d+$/.test(userId)) {
      usersMap[userId].telegramChatId = userId;
    }
  }

  const streakStatus = evaluateStreakOnLogin(usersMap[userId]);
  await saveUsersMap(env, usersMap);

  const memberCount = Object.keys(usersMap).length;
  const poolState = await getPoolState(env);
  const clanSummary = computeClanSummary(usersMap, poolState, usersMap[userId]);

  return jsonResponse({
    ok: true,
    isNewUser,
    streakStatus,
    user: usersMap[userId],
    clanSummary,
    metrics,
    milestone: buildMilestoneInfo(memberCount),
  });
}

// 2. Join or Switch Clan (Red / Green / Blue)
async function handleJoinClan(request, env) {
  const body = await request.json();
  const userId = String(body.userId || "").trim();
  const clanKey = String(body.clan || "").toLowerCase().trim();

  if (!userId || !CLANS[clanKey]) {
    return jsonResponse({ ok: false, error: "Choose red, green, or blue clan" }, 400);
  }

  const usersMap = await getUsersMap(env);
  const user = usersMap[userId];
  if (!user) return jsonResponse({ ok: false, error: "User not registered" }, 404);
  normalizeUser(user);

  const isFirstPick = !user.clan;
  user.clan = clanKey;
  if (isFirstPick) {
    user.points = (user.points || 0) + 2; // Welcome clan bonus
    await addToClanPool(env, 1);
  }

  await saveUsersMap(env, usersMap);
  const poolState = await getPoolState(env);
  const clanSummary = computeClanSummary(usersMap, poolState, user);

  return jsonResponse({
    ok: true,
    isFirstPick,
    clan: CLANS[clanKey],
    user,
    clanSummary,
  });
}

// 3. Get Clan Leaderboard & Stack Pool Share
async function handleClanStats(request, env) {
  const url = new URL(request.url);
  const viewerId = String(url.searchParams.get("userId") || "").trim();
  const usersMap = await getUsersMap(env);
  const poolState = await getPoolState(env);
  const viewer = usersMap[viewerId] ? normalizeUser(usersMap[viewerId]) : null;
  const clanSummary = computeClanSummary(usersMap, poolState, viewer);

  return jsonResponse({
    ok: true,
    clanSummary,
  });
}

// 4. Profile Photo Update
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
    if (gh) user.avatarUrl = `https://github.com/${gh}.png`;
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

// 5. Global Members List (Sorted by Tasks Accepted + Per-User Post Count + Blue/Red Bells + Clan Badge)
async function handleGetMembers(request, env) {
  const url = new URL(request.url);
  const viewerId = String(url.searchParams.get("userId") || "").trim();

  const usersMap = await getUsersMap(env);
  const threads = await getActiveThreads(env);
  const posts = await getActivePosts(env);
  const viewer = usersMap[viewerId] ? normalizeUser(usersMap[viewerId]) : null;
  const viewerTeam = new Set(viewer ? viewer.teamConnections : []);

  const postCountByUser = {};
  for (const p of posts) {
    postCountByUser[p.authorId] = (postCountByUser[p.authorId] || 0) + 1;
  }

  const members = Object.values(usersMap)
    .map((rawUser) => {
      const u = normalizeUser(rawUser);
      const avatar =
        u.avatarUrl ||
        (u.githubUsername ? `https://github.com/${encodeURIComponent(u.githubUsername)}.png` : "");

      const totalAcceptedByMember = Math.max(
        u.tasksAcceptedCount || 0,
        threads.filter((t) => t.workerId === u.userId).length
      );

      const memberActiveTasks = threads.filter(
        (t) =>
          t.workerId === u.userId &&
          (t.status === "active" || t.status === "ready_for_review")
      );

      const acceptedViewerTaskThread = threads.find(
        (t) =>
          t.ownerId === viewerId &&
          t.workerId === u.userId &&
          (t.status === "active" || t.status === "ready_for_review")
      );

      const anyThreadWithViewer = threads.find(
        (t) =>
          (t.ownerId === viewerId && t.workerId === u.userId) ||
          (t.workerId === viewerId && t.ownerId === u.userId)
      );

      const userPostCount = postCountByUser[u.userId] || 0;
      const clanObj = u.clan && CLANS[u.clan] ? CLANS[u.clan] : null;

      return {
        userId: u.userId,
        firstName: u.firstName || "Builder",
        username: u.username || "",
        displayHandle: u.username ? `@${u.username}` : u.firstName || "Builder",
        avatarUrl: avatar,
        clan: u.clan || "",
        clanBadge: clanObj ? clanObj.badge : "",
        points: u.points || 0,
        streakDays: u.streakDays || 0,
        joinedAt: u.joinedAt || 0,
        postCount: userPostCount,
        postSlotRatio: `${userPostCount}/${MAX_POSTING_USERS}`,
        tasksAccepted: totalAcceptedByMember,
        activeTasksCount: memberActiveTasks.length,
        hasBlueBell: memberActiveTasks.length > 0,
        hasRedBell: Boolean(acceptedViewerTaskThread),
        isTeammate: viewerTeam.has(u.userId),
        activeThreadId: acceptedViewerTaskThread
          ? acceptedViewerTaskThread.id
          : anyThreadWithViewer
            ? anyThreadWithViewer.id
            : "",
      };
    })
    .sort((a, b) => {
      if (a.hasRedBell !== b.hasRedBell) return a.hasRedBell ? -1 : 1;
      if (b.tasksAccepted !== a.tasksAccepted) return b.tasksAccepted - a.tasksAccepted;
      if (b.activeTasksCount !== a.activeTasksCount) return b.activeTasksCount - a.activeTasksCount;
      return b.points - a.points || b.joinedAt - a.joinedAt;
    });

  return jsonResponse({
    ok: true,
    totalMembers: members.length,
    maxSlots: MAX_POSTING_USERS,
    members,
  });
}

// 6. Shared Feed
async function handleGetPosts(request, env) {
  const posts = await getActivePosts(env);
  const usersMap = await getUsersMap(env);
  const memberCount = Object.keys(usersMap).length;
  const activeAuthors = new Set(posts.map((p) => p.authorId));

  const enrichedPosts = posts.map((p) => {
    const author = usersMap[p.authorId];
    const clanBadge = author && author.clan && CLANS[author.clan] ? CLANS[author.clan].badge : "";
    if (!p.faviconUrl || !p.platform) {
      const meta = parseLinkMetadata(p.url);
      if (meta) {
        return {
          ...p,
          authorClanBadge: clanBadge,
          hostname: p.hostname || meta.hostname,
          platform: p.platform || meta.platform,
          faviconUrl: p.faviconUrl || meta.faviconUrl,
        };
      }
    }
    return { ...p, authorClanBadge: clanBadge };
  });

  return jsonResponse({
    ok: true,
    posts: enrichedPosts,
    boostPlans: BOOST_PLANS,
    slotsUsed: activeAuthors.size,
    slotsMax: MAX_POSTING_USERS,
    milestone: buildMilestoneInfo(memberCount),
  });
}

// 7. Create Post
async function handleCreatePost(request, env) {
  const body = await request.json();
  const userId = String(body.userId || "").trim();
  if (!userId) return jsonResponse({ ok: false, error: "Missing userId" }, 400);

  const usersMap = await getUsersMap(env);
  const result = await publishPostForUser(
    env,
    usersMap,
    userId,
    body.description,
    body.url,
    body.taskCriteria,
    body.taskRewardPts
  );
  if (!result.ok) {
    return jsonResponse({ ok: false, error: result.error }, result.status || 400);
  }

  return jsonResponse({ ok: true, post: result.post, user: result.user });
}

// 8. Get 3-Day Task Threads for User
async function handleGetThreads(request, env) {
  const url = new URL(request.url);
  const userId = String(url.searchParams.get("userId") || "").trim();
  if (!userId) return jsonResponse({ ok: false, error: "Missing userId" }, 400);

  const threads = await getActiveThreads(env);
  const mine = threads
    .filter((t) => t.ownerId === userId || t.workerId === userId)
    .sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));

  const alertCount = mine.filter((t) => {
    if (t.ownerId === userId && (t.status === "active" || t.status === "ready_for_review")) return true;
    if (t.workerId === userId && t.teamInviteStatus === "pending") return true;
    return false;
  }).length;

  return jsonResponse({
    ok: true,
    threads: mine,
    alertCount,
    threadTtlDays: 3,
    teamHandshakeCost: TEAM_HANDSHAKE_COST_PTS,
  });
}

// 9. Worker Accepts a Feed URL Task
async function handleAcceptTask(request, env) {
  const body = await request.json();
  const workerId = String(body.userId || "").trim();
  const postId = String(body.postId || "").trim();
  if (!workerId || !postId) return jsonResponse({ ok: false, error: "Missing userId or postId" }, 400);

  const usersMap = await getUsersMap(env);
  const worker = usersMap[workerId];
  if (!worker) return jsonResponse({ ok: false, error: "User not registered" }, 404);
  normalizeUser(worker);

  const posts = await getActivePosts(env);
  const post = posts.find((p) => p.id === postId);
  if (!post) return jsonResponse({ ok: false, error: "Post not found or expired" }, 404);
  if (post.authorId === workerId) {
    return jsonResponse({ ok: false, error: "You cannot accept your own task" }, 400);
  }

  const threads = await getActiveThreads(env);
  const existing = threads.find((t) => t.postId === postId && t.workerId === workerId);
  if (existing) {
    return jsonResponse({ ok: true, thread: existing, alreadyExisted: true });
  }

  worker.tasksAcceptedCount = (worker.tasksAcceptedCount || 0) + 1;

  const now = Date.now();
  const workerName = worker.username ? `@${worker.username}` : worker.firstName;
  const workerAvatar =
    worker.avatarUrl ||
    (worker.githubUsername ? `https://github.com/${encodeURIComponent(worker.githubUsername)}.png` : "");

  const checklist = parseChecklistSteps(post.taskCriteria);

  const thread = {
    id: `thr_${now}_${workerId}`,
    postId: post.id,
    postUrl: post.url,
    postPlatform: post.platform || post.hostname || "Link",
    postFavicon: post.faviconUrl || "",
    rewardPts: Number(post.taskRewardPts) || 2,
    ownerId: post.authorId,
    ownerName: post.authorName,
    ownerAvatar: post.authorAvatar || "",
    workerId,
    workerName,
    workerAvatar,
    checklist,
    status: "active",
    teamInviteStatus: "none",
    createdAt: now,
    updatedAt: now,
    expiresAt: now + THREAD_TTL_MS,
    messages: [
      {
        id: `m_${now}_1`,
        senderId: workerId,
        senderName: workerName,
        kind: "auto_hi",
        text: `Hi ${post.authorName}! I accepted your URL task (${post.url}) and I'm checking the live link now.`,
        createdAt: now,
      },
      {
        id: `m_${now}_2`,
        senderId: post.authorId,
        senderName: post.authorName,
        kind: "checklist",
        text: `Checklist to complete: ${checklist.map((c) => c.text).join(" • ")}`,
        createdAt: now + 1,
      },
    ],
  };

  threads.unshift(thread);
  await saveUsersMap(env, usersMap);
  await saveActiveThreads(env, threads);

  const owner = usersMap[post.authorId];
  const ownerChatId = (owner && owner.telegramChatId) || (/^\d+$/.test(post.authorId) ? post.authorId : "");
  if (ownerChatId && ownerChatId !== workerId) {
    await sendTelegramMessage(
      env,
      ownerChatId,
      `🔔 ${workerName} accepted your URL task (${post.url})!
Open Employer99 Messages to track their checklist and Grant or Decline.`
    );
  }

  return jsonResponse({ ok: true, thread });
}

// 10. Toggle Live Checklist Step
async function handleToggleChecklistItem(request, env) {
  const body = await request.json();
  const userId = String(body.userId || "").trim();
  const threadId = String(body.threadId || "").trim();
  const itemId = String(body.itemId || "").trim();

  const threads = await getActiveThreads(env);
  const thread = threads.find((t) => t.id === threadId);
  if (!thread) return jsonResponse({ ok: false, error: "Message thread expired (3-day limit)" }, 404);
  if (thread.workerId !== userId && thread.ownerId !== userId) {
    return jsonResponse({ ok: false, error: "Not authorized" }, 403);
  }

  const item = (thread.checklist || []).find((c) => c.id === itemId);
  if (!item) return jsonResponse({ ok: false, error: "Checklist item not found" }, 404);

  item.done = !item.done;
  const allDone = thread.checklist.every((c) => c.done);
  if (allDone && thread.status === "active") {
    thread.status = "ready_for_review";
  } else if (!allDone && thread.status === "ready_for_review") {
    thread.status = "active";
  }

  thread.updatedAt = Date.now();
  await saveActiveThreads(env, threads);

  return jsonResponse({ ok: true, thread });
}

// 11. Two-Way Reply & Slash Commands (/checklist, /done, /thank)
async function handleThreadReply(request, env) {
  const body = await request.json();
  const userId = String(body.userId || "").trim();
  const threadId = String(body.threadId || "").trim();
  const rawText = String(body.text || "").trim();

  if (!userId || !threadId || !rawText) {
    return jsonResponse({ ok: false, error: "Missing reply text" }, 400);
  }

  const usersMap = await getUsersMap(env);
  const sender = usersMap[userId];
  if (!sender) return jsonResponse({ ok: false, error: "User not registered" }, 404);
  normalizeUser(sender);

  const threads = await getActiveThreads(env);
  const thread = threads.find((t) => t.id === threadId);
  if (!thread) return jsonResponse({ ok: false, error: "Conversation expired after 3-day period" }, 404);
  if (thread.ownerId !== userId && thread.workerId !== userId) {
    return jsonResponse({ ok: false, error: "Not part of this thread" }, 403);
  }

  const now = Date.now();
  const senderName = sender.username ? `@${sender.username}` : sender.firstName;
  let kind = "reply";
  let formattedText = rawText.slice(0, 300);

  if (rawText.toLowerCase().startsWith("/checklist")) {
    const payload = rawText.slice("/checklist".length).trim();
    if (!payload) {
      return jsonResponse({ ok: false, error: "Usage: /checklist Open live demo, Test login, Share feedback" }, 400);
    }
    const newItems = parseChecklistSteps(payload);
    thread.checklist = newItems;
    kind = "checklist";
    formattedText = `📋 Updated Checklist: ${newItems.map((i) => i.text).join(" • ")}`;
  } else if (rawText.toLowerCase().startsWith("/done")) {
    const note = rawText.slice("/done".length).trim();
    (thread.checklist || []).forEach((c) => {
      c.done = true;
    });
    if (thread.status === "active") {
      thread.status = "ready_for_review";
    }
    kind = "done";
    formattedText = note
      ? `✅ Marked task complete: ${note}`
      : "✅ Marked all checklist items complete — ready for URL creator to Grant!";
  } else if (rawText.toLowerCase().startsWith("/thank")) {
    const customMsg = rawText.slice("/thank".length).trim();
    kind = "thank";
    formattedText =
      customMsg ||
      `🙏 Thank you ${thread.workerName} for completing the task! Great work on the live check.`;
  }

  thread.messages.push({
    id: `m_${now}_${userId}`,
    senderId: userId,
    senderName,
    kind,
    text: formattedText,
    createdAt: now,
  });
  thread.updatedAt = now;

  await saveActiveThreads(env, threads);
  return jsonResponse({ ok: true, thread });
}

// 12. URL Creator Presses GRANT or DECLINE (+ contributes 1 Pt to Clan Stack Pool on Grant)
async function handleOwnerDecision(request, env) {
  const body = await request.json();
  const ownerId = String(body.userId || "").trim();
  const threadId = String(body.threadId || "").trim();
  const decision = String(body.decision || "").toLowerCase();

  if (decision !== "grant" && decision !== "decline") {
    return jsonResponse({ ok: false, error: "Decision must be grant or decline" }, 400);
  }

  const usersMap = await getUsersMap(env);
  const owner = usersMap[ownerId];
  if (!owner) return jsonResponse({ ok: false, error: "User not found" }, 404);
  normalizeUser(owner);

  const threads = await getActiveThreads(env);
  const thread = threads.find((t) => t.id === threadId);
  if (!thread) return jsonResponse({ ok: false, error: "Thread expired (3-day limit)" }, 404);
  if (thread.ownerId !== ownerId) {
    return jsonResponse({ ok: false, error: "Only the URL creator can Grant or Decline" }, 403);
  }
  if (thread.status === "granted" || thread.status === "declined") {
    return jsonResponse({ ok: false, error: `Task already ${thread.status}` }, 400);
  }

  const worker = usersMap[thread.workerId];
  const now = Date.now();
  const rewardPts = Number(thread.rewardPts) || 2;

  if (decision === "grant") {
    thread.status = "granted";
    if (worker) {
      normalizeUser(worker);
      worker.points = (worker.points || 0) + rewardPts;
      worker.tasksCompletedCount = (worker.tasksCompletedCount || 0) + 1;
    }
    await addToClanPool(env, 1);

    const posts = await getActivePosts(env);
    const post = posts.find((p) => p.id === thread.postId);
    if (post) {
      post.completedCount = (post.completedCount || 0) + 1;
      await env.DB.put("posts", JSON.stringify(posts));
    }

    thread.messages.push({
      id: `m_${now}_grant`,
      senderId: ownerId,
      senderName: thread.ownerName,
      kind: "system",
      text: `✅ ${thread.ownerName} GRANTED +${rewardPts} Pts to ${thread.workerName} (+1 Pt added to Clan Stack Pool)!`,
      createdAt: now,
    });
  } else {
    thread.status = "declined";
    if (worker) {
      normalizeUser(worker);
      worker.points = (worker.points || 0) + 1;
    }
    owner.points = (owner.points || 0) + 1;

    thread.messages.push({
      id: `m_${now}_decline`,
      senderId: ownerId,
      senderName: thread.ownerName,
      kind: "system",
      text: `ℹ️ ${thread.ownerName} declined full task payout (+1 Pt smooth participation credit handed to both users).`,
      createdAt: now,
    });
  }

  thread.updatedAt = now;
  await saveUsersMap(env, usersMap);
  await saveActiveThreads(env, threads);

  return jsonResponse({ ok: true, thread, user: owner });
}

// 13. Creator Sends Thank You + Optional Team / Followers Handshake Invite
async function handleTeamInvite(request, env) {
  const body = await request.json();
  const ownerId = String(body.userId || "").trim();
  const threadId = String(body.threadId || "").trim();
  const customThankYou = String(body.thankYouText || "").trim();

  const usersMap = await getUsersMap(env);
  const owner = usersMap[ownerId];
  if (!owner) return jsonResponse({ ok: false, error: "User not found" }, 404);
  normalizeUser(owner);

  if ((owner.points || 0) < TEAM_HANDSHAKE_COST_PTS) {
    return jsonResponse({
      ok: false,
      error: `Need ${TEAM_HANDSHAKE_COST_PTS} Pts to send a Team / Followers Handshake invite`,
    }, 400);
  }

  const threads = await getActiveThreads(env);
  const thread = threads.find((t) => t.id === threadId);
  if (!thread) return jsonResponse({ ok: false, error: "Thread expired" }, 404);
  if (thread.ownerId !== ownerId) return jsonResponse({ ok: false, error: "Unauthorized" }, 403);
  if (thread.status !== "granted") {
    return jsonResponse({ ok: false, error: "Grant the completed task before sending a team invite" }, 400);
  }

  owner.points -= TEAM_HANDSHAKE_COST_PTS;
  thread.teamInviteStatus = "pending";

  const now = Date.now();
  const msgText =
    customThankYou ||
    `🙏 Thank you ${thread.workerName} for the awesome work! Would you like to join my Team / Followers list for recurring builds? (Optional Handshake — -${TEAM_HANDSHAKE_COST_PTS} Pts creator stake)`;

  thread.messages.push({
    id: `m_${now}_invite`,
    senderId: ownerId,
    senderName: thread.ownerName,
    kind: "team_invite",
    text: msgText,
    createdAt: now,
  });
  thread.updatedAt = now;

  await saveUsersMap(env, usersMap);
  await saveActiveThreads(env, threads);

  return jsonResponse({ ok: true, thread, user: owner });
}

// 14. Worker Accepts or Declines Optional Team Handshake
async function handleTeamRespond(request, env) {
  const body = await request.json();
  const workerId = String(body.userId || "").trim();
  const threadId = String(body.threadId || "").trim();
  const responseChoice = String(body.choice || "").toLowerCase();

  if (responseChoice !== "accept" && responseChoice !== "decline") {
    return jsonResponse({ ok: false, error: "Choice must be accept or decline" }, 400);
  }

  const usersMap = await getUsersMap(env);
  const worker = usersMap[workerId];
  if (!worker) return jsonResponse({ ok: false, error: "User not found" }, 404);
  normalizeUser(worker);

  const threads = await getActiveThreads(env);
  const thread = threads.find((t) => t.id === threadId);
  if (!thread) return jsonResponse({ ok: false, error: "Thread expired" }, 404);
  if (thread.workerId !== workerId) return jsonResponse({ ok: false, error: "Unauthorized" }, 403);

  const owner = usersMap[thread.ownerId];
  const now = Date.now();

  if (responseChoice === "accept") {
    thread.teamInviteStatus = "accepted";
    if (!worker.teamConnections.includes(thread.ownerId)) {
      worker.teamConnections.push(thread.ownerId);
    }
    if (owner) {
      normalizeUser(owner);
      if (!owner.teamConnections.includes(workerId)) {
        owner.teamConnections.push(workerId);
      }
      owner.points = (owner.points || 0) + 1;
    }
    worker.points = (worker.points || 0) + 1;

    thread.messages.push({
      id: `m_${now}_hs_yes`,
      senderId: workerId,
      senderName: thread.workerName,
      kind: "handshake",
      text: `🤝 Handshake Complete! ${thread.workerName} & ${thread.ownerName} are now Team / Followers (+1 Pt bond bonus each).`,
      createdAt: now,
    });
  } else {
    thread.teamInviteStatus = "declined";
    if (owner) {
      normalizeUser(owner);
      owner.points = (owner.points || 0) + 1;
    }
    worker.points = (worker.points || 0) + 1;

    thread.messages.push({
      id: `m_${now}_hs_no`,
      senderId: workerId,
      senderName: thread.workerName,
      kind: "handshake",
      text: `✨ Team invite declined smoothly — +1 Pt handed to both ${thread.ownerName} and ${thread.workerName}.`,
      createdAt: now,
    });
  }

  thread.updatedAt = now;
  await saveUsersMap(env, usersMap);
  await saveActiveThreads(env, threads);

  return jsonResponse({ ok: true, thread, user: worker });
}

// 15. 7-Day Streak Check-In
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

  const wasSkipped = Boolean(user.lastCheckinDate && user.lastCheckinDate !== yesterday);
  const nextDay = wasSkipped ? 1 : (user.streakDays % 7) + 1;
  const isSeventhDay = nextDay === 7;
  const awarded = isSeventhDay ? 8 : 1;

  user.streakDays = nextDay;
  user.lastCheckinDate = today;
  user.points = (user.points || 0) + awarded;
  user.checkedDates = [...user.checkedDates.slice(-6), today];

  await saveUsersMap(env, usersMap);

  return jsonResponse({ ok: true, dayNumber: nextDay, isSeventhDay, wasSkipped, awarded, user });
}

// 16. Rewarded Ad (+1 Pt contributed into the Clan Stack Pool per ad watched!)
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
    return jsonResponse({ ok: false, error: `Daily ad limit reached (${MAX_DAILY_ADS}/${MAX_DAILY_ADS})`, user }, 429);
  }

  if (now - (user.lastAdAt || 0) < AD_COOLDOWN_MS) {
    const waitSec = Math.ceil((AD_COOLDOWN_MS - (now - user.lastAdAt)) / 1000);
    return jsonResponse({ ok: false, error: `Please wait ${waitSec}s before claiming another ad reward`, user }, 429);
  }

  user.adsWatchedToday = (user.adsWatchedToday || 0) + 1;
  user.lastAdAt = now;
  user.points = (user.points || 0) + AD_REWARD_POINTS;

  await addToClanPool(env, 1);
  await saveUsersMap(env, usersMap);

  const poolState = await getPoolState(env);
  const clanSummary = computeClanSummary(usersMap, poolState, user);

  return jsonResponse({
    ok: true,
    awarded: AD_REWARD_POINTS,
    remainingToday: MAX_DAILY_ADS - user.adsWatchedToday,
    user,
    clanSummary,
  });
}

// 17. Boost Post (+1 Pt contributed into the Clan Stack Pool!)
async function handleBoost(request, env) {
  const body = await request.json();
  const userId = String(body.userId || "").trim();
  const postId = String(body.postId || "").trim();
  const planKey = String(body.plan || "surge").toLowerCase();
  const plan = BOOST_PLANS[planKey] || BOOST_PLANS.surge;

  const usersMap = await getUsersMap(env);
  const user = usersMap[userId];
  if (!user) return jsonResponse({ ok: false, error: "User not found" }, 404);
  if ((user.points || 0) < plan.cost) {
    return jsonResponse({ ok: false, error: `Need ${plan.cost} Pts for ${plan.label}` }, 400);
  }

  const posts = await getActivePosts(env);
  const post = posts.find((p) => p.id === postId);
  if (!post) return jsonResponse({ ok: false, error: "Post not found or expired" }, 404);

  const now = Date.now();
  user.points -= plan.cost;
  post.boostUntil = Math.max(post.boostUntil || 0, now) + plan.durationMs;
  post.boostCount = (post.boostCount || 0) + 1;
  post.boostPlan = plan.label;
  post.boostTier = Math.max(post.boostTier || 1, plan.tier);

  await addToClanPool(env, 1);
  await saveUsersMap(env, usersMap);
  await env.DB.put("posts", JSON.stringify(posts));

  return jsonResponse({ ok: true, plan, user, post });
}

// 18. Status & Bot Views / Analytics Endpoint
async function handleStatus(request, env) {
  const usersMap = await getUsersMap(env);
  const posts = await getActivePosts(env);
  const threads = await getActiveThreads(env);
  const activeAuthors = new Set(posts.map((p) => p.authorId));
  const metrics = (await env.DB.get("app_metrics", "json")) || {
    totalViews: 0,
    telegramViews: 0,
    browserViews: 0,
    botWebhookHits: 0,
    dailyViews: {},
  };
  const poolState = await getPoolState(env);
  const clanSummary = computeClanSummary(usersMap, poolState, null);

  return jsonResponse({
    ok: true,
    version: "v26",
    kvConnected: Boolean(env.DB),
    totalMembers: Object.keys(usersMap).length,
    activePostsCount: posts.length,
    activeThreadsCount: threads.length,
    creatorSlotsUsed: activeAuthors.size,
    creatorSlotsMax: MAX_POSTING_USERS,
    viewsAndTraffic: metrics,
    clanSummary,
  });
}

// 19. Telegram Webhook + Bot Hit Counter
async function handleTelegramWebhook(request, env) {
  await recordAppView(env, "bot");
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
      authSource: "telegram",
      clan: "",
      telegramChatId: String(chatId),
      points: 10,
      streakDays: 0,
      tasksAcceptedCount: 0,
      tasksCompletedCount: 0,
      checkedDates: [],
      teamConnections: [],
      joinedAt: Date.now(),
      lastCheckinDate: "",
      lastPostAt: 0,
      adDate: todayUTC(),
      adsWatchedToday: 0,
      lastAdAt: 0,
    };
    await saveUsersMap(env, usersMap);
  } else {
    usersMap[userId].telegramChatId = String(chatId);
    await saveUsersMap(env, usersMap);
  }

  if (text.startsWith("/start")) {
    await sendTelegramMessage(
      env,
      chatId,
      "Welcome to Employer99! Open the Mini App to choose your Red, Green, or Blue Clan, browse the live Feed, accept URL tasks, and earn a share of the Clan Stack Pool."
    );
    return jsonResponse({ ok: true });
  }

  const linkMeta = parseLinkMetadata(text);
  if (!linkMeta) {
    await sendTelegramMessage(
      env,
      chatId,
      "To publish a project card, send at least 15 characters describing your build along with a valid URL."
    );
    return jsonResponse({ ok: true });
  }

  const desc = text.replace(linkMeta.url, "").replace(/https?:\/\/[^\s]+/i, "").trim();
  const result = await publishPostForUser(env, usersMap, userId, desc, linkMeta.url, "", 2);
  if (!result.ok) {
    await sendTelegramMessage(env, chatId, result.error);
    return jsonResponse({ ok: true });
  }

  await sendTelegramMessage(env, chatId, "✅ Published to Employer99!");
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
