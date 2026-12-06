// worker.js (v22) — Employer99 Cloudflare Worker
// Features:
// - Telegram + Browser Login & Account Linking
// - Dynamic URL Favicon & Domain Detection + Task Reward Criteria on Posts
// - Point-Gated Task Verification Messaging (/messages, /messages/verify) + Telegram Bot Push Alerts
// - Tiered Booster Plans (Quick Spark 2h, Surge 12h, Blazing 24h) with Fire Hot-Trending State
// - 7-Day Streak Check-In, Server-Verified Rewarded Ads, 25-Member Milestone Tracker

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
const AD_COOLDOWN_MS = 60 * 1000; // 60 seconds
const MILESTONE_STEP = 25;
const MAX_AVATAR_BYTES = 180 * 1024;
const MESSAGE_COST_PTS = 1; // Each verification message costs 1 pt (more points = more messages)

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
      if (path === "/messages" && request.method === "GET") {
        return await handleGetMessages(request, env);
      }
      if (path === "/messages" && request.method === "POST") {
        return await handleSendTaskMessage(request, env);
      }
      if (path === "/messages/verify" && request.method === "POST") {
        return await handleVerifyTaskMessage(request, env);
      }
      if (path === "/status" && request.method === "GET") {
        return await handleStatus(request, env);
      }

      return jsonResponse({ ok: true, service: "employer99-worker", version: "v22" });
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

// Extract clean URL, hostname, and platform label from arbitrary text or raw URL
function parseLinkMetadata(rawInput) {
  const str = String(rawInput || "").trim();
  const match = str.match(/https?:\/\/[^\s<>"']+/i) || str.match(/(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s<>"']*)?/i);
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

async function getMessagesList(env) {
  return (await env.DB.get("task_messages", "json")) || [];
}

async function saveMessagesList(env, list) {
  // Keep latest 250 messages in KV
  await env.DB.put("task_messages", JSON.stringify(list.slice(0, 250)));
}

function normalizeUser(user) {
  if (typeof user.streakDays !== "number") user.streakDays = 0;
  if (!Array.isArray(user.checkedDates)) user.checkedDates = [];
  if (!user.avatarUrl) user.avatarUrl = "";
  if (!user.githubUsername) user.githubUsername = "";
  if (!user.authSource) user.authSource = "telegram";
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
  const cleanCriteria = String(taskCriteria || "Visit link, inspect project, and share completion proof").trim().slice(0, 140);

  const newPost = {
    id: `post_${now}_${userId}`,
    authorId: userId,
    authorName: user.username ? `@${user.username}` : user.firstName,
    authorAvatar: resolvedAvatar,
    description: cleanDesc,
    url: linkMeta.url,
    hostname: linkMeta.hostname,
    platform: linkMeta.platform,
    faviconUrl: linkMeta.faviconUrl,
    taskCriteria: cleanCriteria,
    taskRewardPts: parsedReward,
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

// 1. Unified Telegram + Browser Login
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
      authSource: body.authSource || (userId.startsWith("web_") ? "browser" : "telegram"),
      telegramChatId: !userId.startsWith("web_") && /^\d+$/.test(userId) ? userId : "",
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
    if (!userId.startsWith("web_") && /^\d+$/.test(userId)) {
      usersMap[userId].telegramChatId = userId;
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

// 2. Update Profile Picture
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

// 3. Get Shared Feed
async function handleGetPosts(request, env) {
  const posts = await getActivePosts(env);
  const usersMap = await getUsersMap(env);
  const memberCount = Object.keys(usersMap).length;
  const activeAuthors = new Set(posts.map((p) => p.authorId));

  // Backfill favicon/platform metadata for older posts if missing
  const enrichedPosts = posts.map((p) => {
    if (!p.faviconUrl || !p.platform) {
      const meta = parseLinkMetadata(p.url);
      if (meta) {
        return {
          ...p,
          hostname: p.hostname || meta.hostname,
          platform: p.platform || meta.platform,
          faviconUrl: p.faviconUrl || meta.faviconUrl,
        };
      }
    }
    return p;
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

// 4. Create Post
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

// 5. 7-Day Horizontal Block Check-In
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
    return jsonResponse({ ok: false, error: `Daily ad limit reached (${MAX_DAILY_ADS}/${MAX_DAILY_ADS})`, user }, 429);
  }

  if (now - (user.lastAdAt || 0) < AD_COOLDOWN_MS) {
    const waitSec = Math.ceil((AD_COOLDOWN_MS - (now - user.lastAdAt)) / 1000);
    return jsonResponse({ ok: false, error: `Please wait ${waitSec}s before claiming another ad reward`, user }, 429);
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

// 7. Tiered Booster Plans (Spark 2h, Surge 12h, Blazing 24h) -> Fire Hot-Trending State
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

  await saveUsersMap(env, usersMap);
  await env.DB.put("posts", JSON.stringify(posts));

  return jsonResponse({ ok: true, plan, user, post });
}

// 8. Get Task Verification Messages for User (Inbox + Sent)
async function handleGetMessages(request, env) {
  const url = new URL(request.url);
  const userId = String(url.searchParams.get("userId") || "").trim();
  if (!userId) return jsonResponse({ ok: false, error: "Missing userId" }, 400);

  const all = await getMessagesList(env);
  const relevant = all.filter((m) => m.senderId === userId || m.ownerId === userId);
  const unreadCount = relevant.filter((m) => m.ownerId === userId && m.status === "pending").length;

  return jsonResponse({
    ok: true,
    messages: relevant,
    unreadCount,
    messageCost: MESSAGE_COST_PTS,
  });
}

// 9. Send Task Completion Claim Message (Point-Gated: 1 Pt per message; alerts Post Owner in App & Bot)
async function handleSendTaskMessage(request, env) {
  const body = await request.json();
  const senderId = String(body.userId || "").trim();
  const postId = String(body.postId || "").trim();
  const note = String(body.note || "").trim();

  if (!senderId || !postId) {
    return jsonResponse({ ok: false, error: "Missing userId or postId" }, 400);
  }
  if (note.length < 6) {
    return jsonResponse({ ok: false, error: "Add a short proof note (at least 6 characters)" }, 400);
  }

  const usersMap = await getUsersMap(env);
  const sender = usersMap[senderId];
  if (!sender) return jsonResponse({ ok: false, error: "Sender not registered" }, 404);
  normalizeUser(sender);

  if ((sender.points || 0) < MESSAGE_COST_PTS) {
    return jsonResponse({
      ok: false,
      error: `Not enough points to send a verification message (${MESSAGE_COST_PTS} Pt required). Earn points via Check-In or Rewarded Ads!`,
    }, 400);
  }

  const posts = await getActivePosts(env);
  const post = posts.find((p) => p.id === postId);
  if (!post) return jsonResponse({ ok: false, error: "Post not found or expired" }, 404);
  if (post.authorId === senderId) {
    return jsonResponse({ ok: false, error: "You cannot claim task completion on your own post" }, 400);
  }

  const messages = await getMessagesList(env);
  const duplicate = messages.find(
    (m) => m.postId === postId && m.senderId === senderId && (m.status === "pending" || m.status === "approved")
  );
  if (duplicate) {
    return jsonResponse({
      ok: false,
      error: duplicate.status === "approved" ? "You already earned points for this task!" : "Your claim is already pending review by the creator.",
    }, 400);
  }

  // Deduct 1 point per message sent (more points = more task claim messages allowed)
  sender.points -= MESSAGE_COST_PTS;

  const senderLabel = sender.username ? `@${sender.username}` : sender.firstName;
  const now = Date.now();
  const newMsg = {
    id: `msg_${now}_${senderId}`,
    postId: post.id,
    postUrl: post.url,
    postPlatform: post.platform || post.hostname || "Link",
    taskCriteria: post.taskCriteria || "Verify task completion on URL",
    rewardPts: post.taskRewardPts || 2,
    ownerId: post.authorId,
    ownerName: post.authorName,
    senderId,
    senderName: senderLabel,
    note: note.slice(0, 240),
    status: "pending", // pending | approved | rejected
    createdAt: now,
    reviewedAt: 0,
  };

  messages.unshift(newMsg);
  await saveUsersMap(env, usersMap);
  await saveMessagesList(env, messages);

  // Push alert to Post Owner's Telegram Bot chat if linked
  const owner = usersMap[post.authorId];
  const ownerChatId = (owner && owner.telegramChatId) || (/^\d+$/.test(post.authorId) ? post.authorId : "");
  if (ownerChatId) {
    const botAlert =
      `📩 You got a bot message from ${senderLabel}!
` +
      `🔗 URL attempted: ${post.url}
` +
      `📋 Criteria to check: ${newMsg.taskCriteria}
` +
      `💬 User proof: "${newMsg.note}"

` +
      `Open Employer99 → Messages tab to verify and release +${newMsg.rewardPts} Pts if satisfied!`;
    await sendTelegramMessage(env, ownerChatId, botAlert);
  }

  return jsonResponse({ ok: true, message: newMsg, user: sender });
}

// 10. Post Owner Verifies Criteria & Grants Task Points via Cloudflare KV
async function handleVerifyTaskMessage(request, env) {
  const body = await request.json();
  const ownerId = String(body.userId || "").trim();
  const messageId = String(body.messageId || "").trim();
  const action = String(body.action || "").trim(); // "approve" or "reject"

  if (!ownerId || !messageId || !["approve", "reject"].includes(action)) {
    return jsonResponse({ ok: false, error: "Invalid verification request" }, 400);
  }

  const messages = await getMessagesList(env);
  const msg = messages.find((m) => m.id === messageId);
  if (!msg) return jsonResponse({ ok: false, error: "Message not found" }, 404);
  if (msg.ownerId !== ownerId) {
    return jsonResponse({ ok: false, error: "Only the post creator can verify this task" }, 403);
  }
  if (msg.status !== "pending") {
    return jsonResponse({ ok: false, error: `Already ${msg.status}` }, 400);
  }

  const usersMap = await getUsersMap(env);
  const sender = usersMap[msg.senderId];
  const now = Date.now();

  if (action === "approve") {
    msg.status = "approved";
    msg.reviewedAt = now;
    if (sender) {
      normalizeUser(sender);
      // Refund the 1 message point + grant the task reward points
      sender.points = (sender.points || 0) + MESSAGE_COST_PTS + (msg.rewardPts || 2);
    }
  } else {
    msg.status = "rejected";
    msg.reviewedAt = now;
  }

  await saveUsersMap(env, usersMap);
  await saveMessagesList(env, messages);

  // Notify the task submitter via Telegram bot if available
  const senderChatId = (sender && sender.telegramChatId) || (/^\d+$/.test(msg.senderId) ? msg.senderId : "");
  if (senderChatId) {
    const statusText =
      action === "approve"
        ? `✅ ${msg.ownerName} approved your task for ${msg.postUrl}! You earned +${msg.rewardPts} Pts (plus your 1 Pt message fee refunded) in Cloudflare!`
        : `❌ ${msg.ownerName} marked your task claim for ${msg.postUrl} as incomplete against criteria: "${msg.taskCriteria}".`;
    await sendTelegramMessage(env, senderChatId, statusText);
  }

  return jsonResponse({ ok: true, message: msg });
}

// 11. Health & Diagnostics
async function handleStatus(request, env) {
  const usersMap = await getUsersMap(env);
  const posts = await getActivePosts(env);
  const messages = await getMessagesList(env);
  const activeAuthors = new Set(posts.map((p) => p.authorId));

  return jsonResponse({
    ok: true,
    version: "v22",
    kvConnected: Boolean(env.DB),
    botTokenConfigured: Boolean(env.BOT_TOKEN),
    totalMembers: Object.keys(usersMap).length,
    activePostsCount: posts.length,
    pendingTaskClaims: messages.filter((m) => m.status === "pending").length,
    creatorSlotsUsed: activeAuthors.size,
    creatorSlotsMax: MAX_POSTING_USERS,
    canNewCreatorPost: activeAuthors.size < MAX_POSTING_USERS,
  });
}

// 12. Telegram Bot Webhook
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
      authSource: "telegram",
      telegramChatId: String(chatId),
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
  } else {
    usersMap[userId].telegramChatId = String(chatId);
    await saveUsersMap(env, usersMap);
  }

  if (text.startsWith("/start")) {
    await sendTelegramMessage(
      env,
      chatId,
      "Welcome to Employer99! Open the Mini App (or web link) to share builds, complete URL tasks for points, verify submissions in Messages, or boost posts to Hot Trending 🔥."
    );
    return jsonResponse({ ok: true });
  }

  const linkMeta = parseLinkMetadata(text);
  if (!linkMeta) {
    await sendTelegramMessage(
      env,
      chatId,
      "To publish a project card, send at least 15 characters describing your build along with a valid URL (e.g. https://github.com/user/repo)."
    );
    return jsonResponse({ ok: true });
  }

  const desc = text.replace(linkMeta.url, "").replace(/https?:\/\/[^\s]+/i, "").trim();
  const result = await publishPostForUser(env, usersMap, userId, desc, linkMeta.url, "", 2);
  if (!result.ok) {
    await sendTelegramMessage(env, chatId, result.error);
    return jsonResponse({ ok: true });
  }

  await sendTelegramMessage(env, chatId, "✅ Published to Employer99! Open the app to view or boost your card.");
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
