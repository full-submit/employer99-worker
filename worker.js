const RANK_POINTS = [40, 25, 15, 5];
const WEEKLY_TRIES_MAX = 3;
const MAX_DAILY_ADS = 24;
const ADS_PER_POST = 6;
const MAX_DAILY_POSTS = 4;
const AD_COOLDOWN_MS = 5 * 60 * 1000;
const BETA_MEMBER_THRESHOLD = 5;
const PRIZE_POOL_MEMBER_THRESHOLD = 15;

const DEFAULT_SPLASH_IMAGE =
  "https://raw.githubusercontent.com/full-submit/employer99.github.io/refs/heads/main/1797590674120.jpg";

const DEFAULT_QUESTION_IMAGE =
  "https://raw.githubusercontent.com/full-submit/employer99.github.io/refs/heads/main/comic-question.jpg";

const DEFAULT_CHANNEL_URL = "https://t.me/whisperchannels";

const CHANNEL_PRIZE_FEED = [
  {
    id: "pz-01",
    tag: "#prize reward + post",
    title: "Weekly Top Capo Drop",
    detail: "Top-ranked replies & active posts qualify for the weekly #prize reward post inside Whisper Channels.",
    url: DEFAULT_CHANNEL_URL
  },
  {
    id: "pz-02",
    tag: "#prize reward + post",
    title: "Clan Streak Bonus",
    detail: "Watch ads on the 5-min smart timer to unlock posts & double reply momentum.",
    url: DEFAULT_CHANNEL_URL
  }
];

const NEWS_HEADLINES = [
  "NEW POST: #prize reward + post live in @whisperchannels — tap to view!",
  "UPDATE: Watch 6 ads to unlock 1 Mafia Scenario Post (Max 4 posts/day).",
  "BETA ONBOARDING: Prize Pool stays uncapped until 15 members join!",
  "CLAN BOARD: Watch 1 ad to unlock reply points on peer questions.",
  "SYNDICATE NEWS: Top-ranked monthly replies boost Leaderboard & Prize Pool!"
];

const SCENARIO_CATALOG = [
  {
    id: "scn-01",
    month: "January",
    icon: "❄️",
    scenario: "Midnight Docks",
    question: "Rival crews test our frozen docks every midnight. What is your call?",
    options: [
      "Deploy silent snipers across every pier before dawn",
      "Negotiate a temporary truce with dock union bosses",
      "Send rookie runners to count their incoming crates",
      "Ignore the noise and lock the warehouse gates"
    ],
    image: "/api/question-image"
  },
  {
    id: "scn-02",
    month: "February",
    icon: "📒",
    scenario: "Ledger Audit",
    question: "A trusted captain hides cash inside ledger books. How do you respond?",
    options: [
      "Audit every account quietly before confronting him alone",
      "Freeze his family accounts and seize his cars",
      "Ask another lieutenant to copy his missing pages",
      "Wait until the monthly payroll meeting to ask"
    ],
    image: "/api/question-image"
  },
  {
    id: "scn-03",
    month: "March",
    icon: "📡",
    scenario: "Wiretap Alert",
    question: "Federal agents wiretap our downtown social club phone. First move?",
    options: [
      "Burn the burner lines and relocate leadership immediately",
      "Feed false rumors about shipments to mislead them",
      "Keep talking normally so suspicion stays low tonight",
      "Shut down the club for a full week"
    ],
    image: "/api/question-image"
  },
  {
    id: "scn-04",
    month: "April",
    icon: "🚛",
    scenario: "Border Convoy",
    question: "Smuggled crates sit delayed at the northern border. Your order?",
    options: [
      "Bribe customs clerks to clear crates before sunset",
      "Reroute trucks through mountain logging trails tonight",
      "Send couriers ahead to pay off local police",
      "Leave the shipment parked until fog clears"
    ],
    image: "/api/question-image"
  },
  {
    id: "scn-05",
    month: "May",
    icon: "🎰",
    scenario: "Casino Skim",
    question: "A pit boss skims chips from the high-roller lounge. How do you handle it?",
    options: [
      "Swap the pit crew and trace every missing chip",
      "Bring him into the back office for a firm settlement",
      "Plant an undercover dealer to film the next shift",
      "Dock his tips and watch him closely next month"
    ],
    image: "/api/question-image"
  },
  {
    id: "scn-06",
    month: "June",
    icon: "🛥️",
    scenario: "Harbor Customs",
    question: "A patrol boat blocks our summer yacht drop off the coast. Next step?",
    options: [
      "Trigger a decoy flare south and slip cargo north",
      "Drop waterproof crates at the buoy for midnight pickup",
      "Have the captain invite inspectors aboard for dinner",
      "Turn back to port and reschedule for tomorrow"
    ],
    image: "/api/question-image"
  },
  {
    id: "scn-07",
    month: "July",
    icon: "🔥",
    scenario: "Warehouse Heat",
    question: "A rival crew threatens to torch our east-side depot. What do you do?",
    options: [
      "Double armed guards and strike their depot first",
      "Move inventory out overnight to safe garages",
      "Pay off the neighborhood watch for early alerts",
      "Close the shutters and wait out the threat"
    ],
    image: "/api/question-image"
  },
  {
    id: "scn-08",
    month: "August",
    icon: "🏛️",
    scenario: "City Hall Vote",
    question: "A councilman stalls our waterfront permit before the vote. Your move?",
    options: [
      "Leverage his old campaign debts to flip the vote",
      "Donate to his rival to force a fast compromise",
      "Send a sharp lawyer with revised zoning papers",
      "Delay construction until the next election cycle"
    ],
    image: "/api/question-image"
  },
  {
    id: "scn-09",
    month: "September",
    icon: "🎓",
    scenario: "Campus Recruits",
    question: "Sharp college recruits want into the syndicate. How do you vet them?",
    options: [
      "Run a loyalty sting before trusting them with routes",
      "Pair each rookie with a veteran capo for 30 days",
      "Start them on harmless courier runs for cash",
      "Turn them away until they prove themselves outside"
    ],
    image: "/api/question-image"
  },
  {
    id: "scn-10",
    month: "October",
    icon: "🎭",
    scenario: "Masquerade Leak",
    question: "Someone leaked the guest list for the autumn gala. Your response?",
    options: [
      "Feed each suspect a fake time to trap the mole",
      "Switch venues last minute with coded invites",
      "Hire extra bouncers to check every ID twice",
      "Cancel the gala and send apologies out"
    ],
    image: "/api/question-image"
  },
  {
    id: "scn-11",
    month: "November",
    icon: "🌧️",
    scenario: "Courtroom Witness",
    question: "A key witness agrees to testify against a captain. What is the play?",
    options: [
      "Retain the best defense team to shred his timeline",
      "Buy out his debt so he relocates out of state",
      "Dig up his past records to weaken credibility",
      "Prepare the captain for a short plea deal"
    ],
    image: "/api/question-image"
  },
  {
    id: "scn-12",
    month: "December",
    icon: "🎄",
    scenario: "Year-End Summit",
    question: "All five families meet for the winter truce and split. Your stance?",
    options: [
      "Claim top territory backed by our highest score",
      "Propose a balanced split to keep profits flowing",
      "Form a quiet side pact with two smaller clans",
      "Hold our current turf and avoid new risks"
    ],
    image: "/api/question-image"
  }
];

const REPLIES_BY_SCENARIO = Object.fromEntries(
  SCENARIO_CATALOG.map((s) => [
    s.id,
    s.options.map((text, idx) => ({
      id: `${s.id}-r${idx + 1}`,
      label: `R${idx + 1}`,
      text,
      points: RANK_POINTS[idx] ?? 5
    }))
  ])
);

const SEED_MEMBERS = [
  {
    username: "don_vance",
    photoUrl: "https://t.me/i/userpic/320/don_vance.jpg",
    adsWatched: 12,
    dailyAdsWatched: 0,
    dailyAdDate: "",
    dailyPostsCreated: 0,
    replyCredits: 1,
    peerRepliesReceived: 2,
    weeklyTries: WEEKLY_TRIES_MAX,
    lastAdAt: 0,
    weekKey: "",
    points: 1820,
    year: 2026,
    calendar: { "2026-12": { pts: 260, ads: 12 } }
  }
];

const MEMORY_MEMBERS = new Map(SEED_MEMBERS.map((m) => [m.username, structuredClone(m)]));
const MEMORY_POSTS = [
  {
    id: "post-seed-01",
    author: "don_vance",
    scenarioId: "scn-01",
    month: "January",
    icon: "❄️",
    scenario: "Midnight Docks",
    text: "Rival crews test our frozen docks every midnight. What is your call?",
    createdAt: Date.now(),
    replies: []
  }
];
const MEMORY_REWARD_EVENTS = new Set();

function currentWeekKey(now = new Date()) {
  const oneJan = new Date(now.getFullYear(), 0, 1);
  const week = Math.ceil(((now - oneJan) / 86400000 + oneJan.getDay() + 1) / 7);
  return `${now.getFullYear()}-W${week}`;
}

function currentMonthKey(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function currentDayKey(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

function normalizePath(pathname) {
  if (!pathname || pathname === "/") return "/";
  return pathname.replace(/\/+$/, "") || "/";
}

function parseUsername(initDataHeader) {
  try {
    const params = new URLSearchParams(initDataHeader || "");
    const rawUser = params.get("user");
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      if (parsed && typeof parsed.username === "string" && parsed.username.trim()) {
        return parsed.username.trim();
      }
      if (parsed && parsed.id) {
        return `tg_${parsed.id}`;
      }
    }
  } catch (_) {}
  return "capo_guest";
}

function getMaxTries(env) {
  const n = Number(env && env.WEEKLY_TRIES_MAX);
  return Number.isInteger(n) && n > 0 ? n : WEEKLY_TRIES_MAX;
}

function getMaxDailyAds(env) {
  const n = Number(env && env.MAX_DAILY_ADS);
  return Number.isInteger(n) && n > 0 ? n : MAX_DAILY_ADS;
}

function getCooldownMs(env) {
  const minutes = Number(env && env.AD_COOLDOWN_MINUTES);
  if (Number.isFinite(minutes) && minutes >= 0) {
    return minutes * 60 * 1000;
  }
  return AD_COOLDOWN_MS;
}

function isDebugEnabled(env) {
  return String((env && env.ADSGRAM_DEBUG) || "false") === "true";
}

function computeStageStatus(memberCount, adsgramDebug) {
  const isDebug = Boolean(adsgramDebug);
  const betaActive = isDebug || memberCount >= BETA_MEMBER_THRESHOLD;
  const prizePoolActive = memberCount >= PRIZE_POOL_MEMBER_THRESHOLD;
  const stage = prizePoolActive ? "prize-pool-live" : "beta-onboarding";
  return {
    memberCount,
    betaThreshold: BETA_MEMBER_THRESHOLD,
    prizePoolThreshold: PRIZE_POOL_MEMBER_THRESHOLD,
    betaActive,
    prizePoolActive,
    prizePoolCapped: prizePoolActive,
    stage
  };
}

function getKvBinding(env) {
  const candidate = (env && (env.MAFIA_KV || env.DB)) || null;
  if (candidate && typeof candidate.get === "function" && typeof candidate.put === "function") {
    return candidate;
  }
  return null;
}

function getD1Binding(env) {
  const candidate = (env && (env.MAFIA_DB || env.DB)) || null;
  if (candidate && typeof candidate.prepare === "function") {
    return candidate;
  }
  return null;
}

async function loadAllMembers(env) {
  const kv = getKvBinding(env);
  if (kv) {
    const raw = await kv.get("members_v1", { type: "json" });
    if (Array.isArray(raw) && raw.length > 0) {
      return new Map(raw.map((m) => [m.username, m]));
    }
    const seeded = Array.from(MEMORY_MEMBERS.values());
    await kv.put("members_v1", JSON.stringify(seeded));
    return new Map(seeded.map((m) => [m.username, m]));
  }
  const d1 = getD1Binding(env);
  if (d1) {
    await d1.prepare("CREATE TABLE IF NOT EXISTS mafia_store (k TEXT PRIMARY KEY, v TEXT NOT NULL)").run();
    const row = await d1.prepare("SELECT v FROM mafia_store WHERE k = ?1").bind("members_v1").first();
    if (row && row.v) {
      const parsed = JSON.parse(row.v);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return new Map(parsed.map((m) => [m.username, m]));
      }
    }
    const seeded = Array.from(MEMORY_MEMBERS.values());
    await d1.prepare("INSERT OR REPLACE INTO mafia_store (k, v) VALUES (?1, ?2)").bind("members_v1", JSON.stringify(seeded)).run();
    return new Map(seeded.map((m) => [m.username, m]));
  }
  return MEMORY_MEMBERS;
}

async function saveAllMembers(env, map) {
  const payload = JSON.stringify(Array.from(map.values()));
  const kv = getKvBinding(env);
  if (kv) {
    await kv.put("members_v1", payload);
    return;
  }
  const d1 = getD1Binding(env);
  if (d1) {
    await d1.prepare("INSERT OR REPLACE INTO mafia_store (k, v) VALUES (?1, ?2)").bind("members_v1", payload).run();
  }
}

async function loadAllPosts(env) {
  const kv = getKvBinding(env);
  if (kv) {
    const raw = await kv.get("user_posts_v1", { type: "json" });
    if (Array.isArray(raw)) return raw;
  }
  return MEMORY_POSTS;
}

async function saveAllPosts(env, posts) {
  const kv = getKvBinding(env);
  if (kv) {
    await kv.put("user_posts_v1", JSON.stringify(posts.slice(-300)));
  }
}

function normalizeMember(map, username, maxTries) {
  const now = new Date();
  const wk = currentWeekKey(now);
  const yr = now.getFullYear();
  const today = currentDayKey(now);

  if (!map.has(username)) {
    map.set(username, {
      username,
      photoUrl: `https://t.me/i/userpic/320/${encodeURIComponent(username)}.jpg`,
      adsWatched: 0,
      dailyAdsWatched: 0,
      dailyAdDate: today,
      dailyPostsCreated: 0,
      replyCredits: 0,
      peerRepliesReceived: 0,
      weeklyTries: maxTries,
      lastAdAt: 0,
      weekKey: wk,
      points: 0,
      year: yr,
      calendar: {}
    });
  }

  const m = map.get(username);
  m.calendar = m.calendar || {};
  if (typeof m.lastAdAt !== "number") m.lastAdAt = 0;
  if (m.dailyAdDate !== today) {
    m.dailyAdDate = today;
    m.dailyAdsWatched = 0;
    m.dailyPostsCreated = 0;
    m.replyCredits = 0;
  }
  if (typeof m.dailyAdsWatched !== "number") m.dailyAdsWatched = 0;
  if (typeof m.dailyPostsCreated !== "number") m.dailyPostsCreated = 0;
  if (typeof m.replyCredits !== "number") m.replyCredits = 0;
  if (typeof m.peerRepliesReceived !== "number") m.peerRepliesReceived = 0;
  if (m.weekKey !== wk) {
    m.weekKey = wk;
    m.weeklyTries = maxTries;
  }
  if (m.year !== yr) m.year = yr;
  if (m.weeklyTries > maxTries) m.weeklyTries = maxTries;
  return m;
}

function getPostQuota(member) {
  const earned = Math.min(MAX_DAILY_POSTS, Math.floor((member.dailyAdsWatched || 0) / ADS_PER_POST));
  const used = member.dailyPostsCreated || 0;
  return {
    adsPerPost: ADS_PER_POST,
    maxDailyPosts: MAX_DAILY_POSTS,
    postsEarned: earned,
    postsUsed: used,
    postsRemaining: Math.max(0, earned - used),
    replyCredits: member.replyCredits || 0
  };
}

function buildLeaders(map) {
  return Array.from(map.values())
    .sort((a, b) => b.points - a.points)
    .slice(0, 25)
    .map((m) => ({
      username: m.username,
      points: m.points,
      adsWatched: m.adsWatched,
      peerRepliesReceived: m.peerRepliesReceived || 0
    }));
}

function detectImageMime(pathOrHeader, upstreamMime) {
  const lower = (pathOrHeader || "").toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (upstreamMime && upstreamMime.startsWith("image/")) return upstreamMime;
  return "image/jpeg";
}

function buildSplashBgJs() {
  return `export const SPLASH_BG_CONFIG = {
  imageUrl: "/api/splash-image",
  overlayColor: "rgba(6, 14, 34, 0.72)",
  position: "center center",
  size: "cover",
  repeat: "no-repeat"
};

export function applySplashBackground(targetId = "splash-screen") {
  const el = document.getElementById(targetId);
  if (!el) return;
  el.style.backgroundImage = \`linear-gradient(\${SPLASH_BG_CONFIG.overlayColor}, \${SPLASH_BG_CONFIG.overlayColor}), url("\${SPLASH_BG_CONFIG.imageUrl}")\`;
  el.style.backgroundPosition = SPLASH_BG_CONFIG.position;
  el.style.backgroundSize = SPLASH_BG_CONFIG.size;
  el.style.backgroundRepeat = SPLASH_BG_CONFIG.repeat;
}
`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = normalizePath(url.pathname);
    const maxTries = getMaxTries(env);
    const maxDailyAds = getMaxDailyAds(env);
    const cooldownMs = getCooldownMs(env);
    const adsgramDebug = isDebugEnabled(env);

    if (path === "/" || path === "/index.html") {
      return new Response(HTML_PAGE, {
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" }
      });
    }
    if (path === "/index.js") {
      return new Response(INDEX_JS, {
        headers: { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "no-cache" }
      });
    }
    if (path === "/SplashBackgroundFile.js") {
      return new Response(buildSplashBgJs(), {
        headers: { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "no-cache" }
      });
    }

    if (path === "/scenarios.json") return Response.json(SCENARIO_CATALOG);
    if (path === "/replies.json") return Response.json(REPLIES_BY_SCENARIO);

    if (path === "/api/config" && request.method === "GET") {
      const membersMap = await loadAllMembers(env);
      const stageStatus = computeStageStatus(membersMap.size, adsgramDebug);
      const channelUrl = (env && env.CHANNEL_URL) || DEFAULT_CHANNEL_URL;
      return Response.json({
        adsgramBlockId: (env && env.ADSGRAM_BLOCK_ID) || "",
        adsgramDebug,
        channelUrl,
        maxWeeklyTries: maxTries,
        maxDailyAds,
        adsPerPost: ADS_PER_POST,
        maxDailyPosts: MAX_DAILY_POSTS,
        cooldownMs,
        stageStatus,
        channelPrizes: CHANNEL_PRIZE_FEED.map((p) => ({ ...p, url: channelUrl })),
        newsHeadlines: NEWS_HEADLINES
      });
    }

    if (path === "/api/splash-image" || path === "/api/question-image") {
      const targetUrl =
        path === "/api/question-image"
          ? (env && env.QUESTION_IMAGE_URL) || DEFAULT_QUESTION_IMAGE
          : (env && env.GITHUB_IMAGE_URL) || DEFAULT_SPLASH_IMAGE;
      let upstream = await fetch(targetUrl);
      if (!upstream.ok) upstream = await fetch(DEFAULT_SPLASH_IMAGE);
      if (!upstream.ok) return new Response("Image fetch failed", { status: upstream.status });
      const headers = new Headers();
      headers.set("Content-Type", detectImageMime(targetUrl, upstream.headers.get("Content-Type")));
      headers.set("Cache-Control", "public, max-age=300");
      return new Response(upstream.body, { status: 200, headers });
    }

    if (path === "/api/session" && request.method === "GET") {
      const membersMap = await loadAllMembers(env);
      const username = parseUsername(request.headers.get("X-Telegram-Init-Data"));
      const member = normalizeMember(membersMap, username, maxTries);
      const posts = await loadAllPosts(env);
      const stageStatus = computeStageStatus(membersMap.size, adsgramDebug);
      const channelUrl = (env && env.CHANNEL_URL) || DEFAULT_CHANNEL_URL;
      return Response.json({
        username,
        dailyAdsWatched: member.dailyAdsWatched,
        maxDailyAds,
        quota: getPostQuota(member),
        points: member.points,
        nextAdAt: member.lastAdAt ? member.lastAdAt + cooldownMs : 0,
        posts,
        scenarios: SCENARIO_CATALOG,
        repliesByScenario: REPLIES_BY_SCENARIO,
        leaders: buildLeaders(membersMap),
        stageStatus,
        channelPrizes: CHANNEL_PRIZE_FEED.map((p) => ({ ...p, url: channelUrl })),
        newsHeadlines: NEWS_HEADLINES
      });
    }

    if (path === "/api/questions/create" && request.method === "POST") {
      const membersMap = await loadAllMembers(env);
      const username = parseUsername(request.headers.get("X-Telegram-Init-Data"));
      const member = normalizeMember(membersMap, username, maxTries);
      const quota = getPostQuota(member);
      if (quota.postsRemaining <= 0) {
        return Response.json(
          { ok: false, error: "Watch 6 ads to unlock 1 post (24/24 = 4 posts max).", quota },
          { status: 403 }
        );
      }
      const body = await request.json().catch(() => ({}));
      const scenario = SCENARIO_CATALOG.find((s) => s.id === body.scenarioId);
      if (!scenario) {
        return Response.json({ ok: false, error: "Invalid scenarioId" }, { status: 400 });
      }
      const posts = await loadAllPosts(env);
      const post = {
        id: `post-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        author: username,
        scenarioId: scenario.id,
        month: scenario.month,
        icon: scenario.icon,
        scenario: scenario.scenario,
        text: scenario.question,
        createdAt: Date.now(),
        replies: []
      };
      posts.unshift(post);
      member.dailyPostsCreated += 1;
      await saveAllMembers(env, membersMap);
      await saveAllPosts(env, posts);
      return Response.json({
        ok: true,
        post,
        quota: getPostQuota(member),
        posts,
        leaders: buildLeaders(membersMap)
      });
    }

    if (path === "/api/questions/reply" && request.method === "POST") {
      const membersMap = await loadAllMembers(env);
      const responder = parseUsername(request.headers.get("X-Telegram-Init-Data"));
      const responderMember = normalizeMember(membersMap, responder, maxTries);
      const body = await request.json().catch(() => ({}));
      const posts = await loadAllPosts(env);
      const post = posts.find((p) => p.id === body.postId);
      if (!post) {
        return Response.json({ ok: false, error: "Question not found" }, { status: 404 });
      }
      if (post.author === responder) {
        return Response.json({ ok: false, error: "Cannot reply to your own question" }, { status: 403 });
      }
      if (post.replies.some((r) => r.from === responder)) {
        return Response.json({ ok: false, error: "Already replied" }, { status: 409 });
      }
      if ((responderMember.replyCredits || 0) <= 0) {
        return Response.json(
          { ok: false, error: "Watch 1 ad to unlock reply points!" },
          { status: 403 }
        );
      }
      const options = REPLIES_BY_SCENARIO[post.scenarioId] || [];
      const chosen = options.find((r) => r.id === body.replyId);
      if (!chosen) {
        return Response.json({ ok: false, error: "Invalid reply for scenario" }, { status: 400 });
      }
      responderMember.replyCredits -= 1;
      post.replies.push({
        from: responder,
        replyId: chosen.id,
        text: chosen.text,
        points: chosen.points,
        createdAt: Date.now()
      });
      const authorMember = normalizeMember(membersMap, post.author, maxTries);
      authorMember.peerRepliesReceived += 1;
      authorMember.points += chosen.points;
      responderMember.points += chosen.points;
      await saveAllMembers(env, membersMap);
      await saveAllPosts(env, posts);
      return Response.json({
        ok: true,
        post,
        posts,
        quota: getPostQuota(responderMember),
        pointsEarned: chosen.points,
        leaders: buildLeaders(membersMap)
      });
    }

    if (path === "/api/ad/reward" && request.method === "GET") {
      const telegramId = (url.searchParams.get("userid") || url.searchParams.get("userId") || "").trim();
      const eventId = (url.searchParams.get("event_id") || "").trim();
      if (!telegramId) {
        return Response.json({ ok: false, error: "Missing userid" }, { status: 400 });
      }
      const dedupKey = eventId ? `ev:${eventId}` : `tg:${telegramId}:${currentDayKey()}:${Math.floor(Date.now() / 5000)}`;
      if (MEMORY_REWARD_EVENTS.has(dedupKey)) {
        return Response.json({ ok: true, deduplicated: true, userid: telegramId });
      }
      MEMORY_REWARD_EVENTS.add(dedupKey);
      const membersMap = await loadAllMembers(env);
      const member = normalizeMember(membersMap, `tg_${telegramId}`, maxTries);
      if (member.dailyAdsWatched < maxDailyAds) {
        member.lastAdAt = Date.now();
        member.dailyAdsWatched += 1;
        member.adsWatched += 1;
        member.replyCredits += 1;
        const mk = currentMonthKey();
        member.calendar[mk] = member.calendar[mk] || { pts: 0, ads: 0 };
        member.calendar[mk].ads += 1;
        await saveAllMembers(env, membersMap);
      }
      return Response.json({
        ok: true,
        userid: telegramId,
        dailyAdsWatched: member.dailyAdsWatched,
        maxDailyAds,
        quota: getPostQuota(member)
      });
    }

    if (path === "/api/ad/claim" && request.method === "POST") {
      const membersMap = await loadAllMembers(env);
      const username = parseUsername(request.headers.get("X-Telegram-Init-Data"));
      const member = normalizeMember(membersMap, username, maxTries);
      if (member.dailyAdsWatched >= maxDailyAds) {
        return Response.json({ ok: false, error: "Daily ad cap reached (24/24)" }, { status: 429 });
      }
      const nowMs = Date.now();
      const elapsedMs = member.lastAdAt ? nowMs - member.lastAdAt : cooldownMs;
      if (cooldownMs > 0 && elapsedMs < cooldownMs) {
        return Response.json({ ok: false, error: "Ad cooldown active", nextAdAt: member.lastAdAt + cooldownMs }, { status: 429 });
      }
      member.lastAdAt = nowMs;
      member.dailyAdsWatched += 1;
      member.adsWatched += 1;
      member.replyCredits += 1;
      const mk = currentMonthKey();
      member.calendar[mk] = member.calendar[mk] || { pts: 0, ads: 0 };
      member.calendar[mk].ads += 1;
      await saveAllMembers(env, membersMap);
      return Response.json({
        ok: true,
        dailyAdsWatched: member.dailyAdsWatched,
        maxDailyAds,
        quota: getPostQuota(member),
        nextAdAt: member.lastAdAt + cooldownMs,
        leaders: buildLeaders(membersMap)
      });
    }

    if (path === "/api/members" && request.method === "GET") {
      const membersMap = await loadAllMembers(env);
      const stageStatus = computeStageStatus(membersMap.size, adsgramDebug);
      return Response.json({ maxDailyAds, adsPerPost: ADS_PER_POST, maxDailyPosts: MAX_DAILY_POSTS, stageStatus, members: Array.from(membersMap.values()) });
    }

    if (path === "/api/leaderboard" && request.method === "GET") {
      const membersMap = await loadAllMembers(env);
      const stageStatus = computeStageStatus(membersMap.size, adsgramDebug);
      const channelUrl = (env && env.CHANNEL_URL) || DEFAULT_CHANNEL_URL;
      return Response.json({
        statusLabel: stageStatus.prizePoolActive ? "Prize Pool Live" : "Beta Onboarding (Uncapped until 15 members)",
        stageStatus,
        channelPrizes: CHANNEL_PRIZE_FEED.map((p) => ({ ...p, url: channelUrl })),
        leaders: buildLeaders(membersMap)
      });
    }

    return new Response("Not found", { status: 404 });
  }
};

const HTML_PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>Mafia's Online</title>
  <script src="https://telegram.org/js/telegram-web-app.js"></script>
  <script src="https://sad.adsgram.ai/js/sad.min.js"></script>
  <style>
    :root { --bg:#070b14; --panel:#101827; --card:#162235; --text:#f3f6fb; --muted:#9fb0c9; --accent:#d4af37; --border:rgba(255,255,255,0.12); --led:#22ff88; }
    * { box-sizing:border-box; -webkit-user-select:none; user-select:none; }
    html, body { margin:0; padding:0; width:100%; height:100dvh; overflow:hidden; background:var(--bg); color:var(--text); font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif; }
    #splash-screen { position:fixed; inset:0; z-index:9999; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:24px; text-align:center; background-color:#0b1936; transition:opacity 0.4s ease, visibility 0.4s ease; }
    #splash-screen.splash-hidden { opacity:0; visibility:hidden; pointer-events:none; }
    .typewriter-text { margin:0; font-size:26px; font-weight:800; color:var(--accent); border-right:2px solid var(--accent); padding-right:5px; min-height:34px; }
    .splash-lang-tag { margin-top:6px; font-size:11px; color:#cbd5e1; letter-spacing:0.08em; text-transform:uppercase; }
    .loading-track { width:220px; max-width:80vw; height:8px; margin-top:16px; border-radius:999px; background:rgba(255,255,255,0.18); border:1px solid rgba(212,175,55,0.4); overflow:hidden; }
    .loading-fill { width:0%; height:100%; border-radius:999px; background:linear-gradient(90deg, #b88a1c, #f6d365, #d4af37); transition:width 0.15s linear; }
    #app-root { display:none; height:100dvh; flex-direction:column; overflow:hidden; }

    /* Animated Digital News Ticker Header */
    .news-ticker-bar { flex-shrink:0; display:flex; align-items:center; gap:8px; padding:5px 10px; background:#030812; border-bottom:1px solid rgba(34,255,136,0.4); text-decoration:none; overflow:hidden; }
    .news-badge { flex-shrink:0; background:#ef4444; color:#fff; font-size:9px; font-weight:800; letter-spacing:0.08em; padding:2px 6px; border-radius:4px; animation:newsPulse 1.4s infinite; }
    @keyframes newsPulse { 0%,100% { opacity:1; } 50% { opacity:0.6; } }
    .ticker-window { flex:1; min-width:0; overflow:hidden; white-space:nowrap; }
    .ticker-track { display:inline-block; padding-left:100%; font-family:"Courier New", ui-monospace, SFMono-Regular, monospace; font-size:11px; font-weight:700; color:var(--led); letter-spacing:0.04em; text-shadow:0 0 8px rgba(34,255,136,0.65); animation:tickerScroll 26s linear infinite; }
    @keyframes tickerScroll { 0% { transform:translateX(0); } 100% { transform:translateX(-100%); } }

    /* Mafia's Online Title Bar below News Header */
    .brand-title-bar { flex-shrink:0; text-align:center; padding:5px 10px 3px; background:rgba(7,11,20,0.96); border-bottom:1px solid rgba(212,175,55,0.22); }
    .brand-title { margin:0; font-size:18px; font-weight:900; letter-spacing:0.08em; text-transform:uppercase; color:var(--accent); text-shadow:0 2px 10px rgba(212,175,55,0.35); }

    .top-header { flex-shrink:0; display:flex; align-items:center; justify-content:space-between; gap:6px; padding:6px 10px; background:rgba(16,24,39,0.96); border-bottom:1px solid var(--border); }
    .btn { background:var(--card); color:var(--text); border:1px solid var(--border); border-radius:8px; padding:7px 10px; font-size:11px; font-weight:600; cursor:pointer; text-decoration:none; display:inline-flex; align-items:center; justify-content:center; gap:4px; }
    .btn:disabled { opacity:0.5; cursor:not-allowed; }
    .btn-gold { background:var(--accent); color:#090d16; border:none; }

    /* Split Screen: Top Half Comic Stage + Bottom Half Clan/Leaderboard Controls */
    .dashboard { flex:1; min-height:0; width:100%; max-width:520px; margin:0 auto; display:flex; flex-direction:column; overflow:hidden; }

    /* Top Half: comic-question.jpg fits edge-to-edge + hosts dark-shaded panels when open */
    .top-half-stage { position:relative; flex:1 1 50%; min-height:0; width:100%; overflow:hidden; background:#090e1a; border-bottom:2px solid var(--accent); }
    .comic-stage-img { width:100%; height:100%; object-fit:cover; object-position:center top; display:block; transition:filter 0.25s ease, transform 0.25s ease; }
    .top-half-stage.panel-open .comic-stage-img { filter:brightness(0.28) blur(1px); transform:scale(1.02); }
    .top-stage-overlay { position:absolute; inset:0; background:rgba(3,7,18,0.62); display:none; flex-direction:column; padding:8px; gap:6px; z-index:10; }
    .top-stage-overlay.open { display:flex; }

    /* Looping Fade-In Guide overlaid on top of comic-question.jpg */
    .guide-loop-wrap { position:absolute; left:10px; right:10px; bottom:10px; z-index:5; pointer-events:none; display:flex; justify-content:center; transition:opacity 0.25s ease; }
    .top-half-stage.panel-open .guide-loop-wrap { opacity:0; }
    .guide-pill { max-width:94%; background:rgba(7,11,20,0.82); border:1.5px solid rgba(212,175,55,0.75); border-radius:10px; padding:7px 12px; font-size:11px; line-height:1.35; text-align:center; color:#f8fafc; box-shadow:0 6px 18px rgba(0,0,0,0.55); backdrop-filter:blur(4px); opacity:0; transform:translateY(6px); transition:opacity 0.65s ease, transform 0.65s ease; }
    .guide-pill.show { opacity:1; transform:translateY(0); }
    .guide-pill strong { color:var(--accent); }

    /* Bottom Half: Quota + Clan Board / Leaderboard / Ask / Watch Ad + Prize Banner */
    .bottom-half-dock { flex:0 0 auto; max-height:50%; width:100%; padding:10px 12px 12px; display:flex; flex-direction:column; justify-content:center; gap:8px; background:var(--bg); overflow:hidden; }
    .quota-bar { width:100%; flex-shrink:0; display:grid; grid-template-columns:1fr 1fr 1fr; gap:6px; padding:7px; border-radius:10px; background:var(--panel); border:1px solid var(--border); font-size:11px; text-align:center; }
    .action-grid { width:100%; display:grid; grid-template-columns:1fr 1fr; gap:7px; }
    .action-grid .btn { padding:11px 10px; font-size:12px; border-radius:10px; }
    .action-grid .btn.active-tab { border-color:var(--accent); box-shadow:0 0 0 1px rgba(212,175,55,0.45); }
    .prize-banner { width:100%; background:rgba(212,175,55,0.12); border:1px solid rgba(212,175,55,0.38); border-radius:10px; padding:7px 10px; font-size:11px; color:#f8fafc; display:flex; align-items:center; justify-content:space-between; gap:8px; }

    .panel-title { position:relative; z-index:2; flex-shrink:0; font-size:12px; font-weight:700; color:var(--accent); display:flex; justify-content:space-between; align-items:center; background:rgba(10,16,30,0.88); padding:6px 8px; border-radius:8px; border:1px solid rgba(212,175,55,0.4); }
    .panel-scroll { position:relative; z-index:2; flex:1; min-height:0; overflow-y:auto; display:flex; flex-direction:column; gap:6px; padding-right:2px; -webkit-overflow-scrolling:touch; }
    .post-card { background:rgba(16,24,39,0.88); border:1px solid rgba(255,255,255,0.22); border-radius:9px; padding:8px; font-size:11px; backdrop-filter:blur(3px); }
    .post-meta { font-size:10px; color:#cbd5e1; margin-bottom:3px; }
    .reply-grid { display:grid; grid-template-columns:1fr 1fr; gap:5px; margin-top:6px; }
    .reply-btn { text-align:left; background:rgba(30,48,77,0.92); color:var(--text); border:1px solid rgba(255,255,255,0.22); border-radius:6px; padding:6px 7px; font-size:10px; cursor:pointer; }
    .reply-btn:disabled { opacity:0.55; cursor:not-allowed; }
    .leader-row { display:flex; justify-content:space-between; align-items:center; padding:7px 8px; border-radius:8px; background:rgba(16,24,39,0.88); border:1px solid rgba(255,255,255,0.22); font-size:11px; backdrop-filter:blur(3px); }
    .prize-link { display:block; padding:8px; border-radius:8px; background:rgba(20,30,50,0.9); color:#f8fafc; border:1px solid rgba(212,175,55,0.45); font-size:11px; text-decoration:none; backdrop-filter:blur(3px); }
    .scenario-item { background:rgba(16,24,39,0.88); border:1px solid rgba(255,255,255,0.22); border-radius:9px; padding:9px; cursor:pointer; font-size:11px; text-align:left; color:var(--text); backdrop-filter:blur(3px); }
    .scenario-item:hover { border-color:var(--accent); }
    .reply-picker-card { background:rgba(16,24,39,0.92); border:1px solid rgba(212,175,55,0.45); border-radius:10px; padding:9px; display:flex; flex-direction:column; gap:6px; backdrop-filter:blur(4px); }
  </style>
</head>
<body>
  <div id="splash-screen">
    <h1 id="splash-typewriter" class="typewriter-text"></h1>
    <div id="splash-lang-tag" class="splash-lang-tag">English</div>
    <div class="loading-track"><div id="splash-loading-fill" class="loading-fill"></div></div>
    <p id="browser-telegram-notice" style="display:none;margin-top:12px;font-size:12px;color:#e2e8f0;"></p>
  </div>
  <div id="app-root">
    <!-- Animated Digital News Header -->
    <a id="news-ticker-link" class="news-ticker-bar" href="https://t.me/whisperchannels" target="_blank" rel="noopener noreferrer">
      <span class="news-badge">LIVE</span>
      <div class="ticker-window">
        <span id="news-ticker-text" class="ticker-track">NEW POST: #prize reward + post live in @whisperchannels — tap to view!</span>
      </div>
    </a>

    <!-- Title below News Header -->
    <div class="brand-title-bar">
      <h1 class="brand-title">Mafia's Online</h1>
    </div>

    <header class="top-header">
      <div style="display:flex;gap:6px;align-items:center;">
        <a id="channel-link" class="btn" href="https://t.me/whisperchannels" target="_blank" rel="noopener noreferrer">#prize Channel</a>
        <span id="stage-badge" style="font-size:10px;color:var(--accent);font-weight:700;">Beta Onboarding</span>
      </div>
      <strong id="member-progress" style="font-size:10px;color:var(--muted);">1/15 to Pool</strong>
    </header>

    <main class="dashboard">
      <!-- TOP HALF: comic-question.jpg fits full top half & hosts looping fade-in guide + dark-shaded panels -->
      <section id="top-half-stage" class="top-half-stage">
        <img class="comic-stage-img" src="/api/question-image" alt="Mafia Comic Scene" draggable="false" />

        <!-- Separate fade-in looping quick guide on top of comic-question.jpg -->
        <div class="guide-loop-wrap">
          <div id="guide-pill" class="guide-pill show">Tap <strong>🛡️ Clan Board</strong> to reply to peer questions &amp; earn points.</div>
        </div>

        <!-- Clan Board Panel (opens in top half over shaded comic) -->
        <div id="clanboard-panel" class="top-stage-overlay">
          <div class="panel-title">
            <span>🛡️ Clan Board</span>
            <button id="close-clanboard-btn" class="btn" type="button">Close</button>
          </div>
          <div id="feed-view" class="panel-scroll"></div>
        </div>

        <!-- Leaderboard Panel (opens in top half over shaded comic) -->
        <div id="leaderboard-panel" class="top-stage-overlay">
          <div class="panel-title">
            <span>🏆 Leaderboard &amp; #prize</span>
            <button id="close-leaderboard-btn" class="btn" type="button">Close</button>
          </div>
          <div class="panel-scroll">
            <div id="leaders-view" style="display:flex;flex-direction:column;gap:5px;"></div>
            <div class="panel-title" style="margin-top:8px;"><span>Channel #prize reward + post</span></div>
            <div id="channel-prizes-view" style="display:flex;flex-direction:column;gap:5px;"></div>
          </div>
        </div>

        <!-- Ask Scenario Panel (opens in top half over shaded comic) -->
        <div id="ask-panel" class="top-stage-overlay">
          <div class="panel-title">
            <span>❓ Pick Monthly Scenario</span>
            <button id="close-ask-btn" class="btn" type="button">Close</button>
          </div>
          <div id="scenario-list" class="panel-scroll"></div>
        </div>
      </section>

      <!-- BOTTOM HALF: Clan Board / Leaderboard / Ask / Watch Ad Controls -->
      <section class="bottom-half-dock">
        <div class="quota-bar">
          <span id="ads-stat">Ads: 0/24</span>
          <span id="posts-stat">Posts: 0/4</span>
          <span id="reply-credit-stat">Reply Ads: 0</span>
        </div>
        <div class="action-grid">
          <button id="open-clanboard-btn" class="btn" type="button">🛡️ Clan Board</button>
          <button id="open-leaderboard-btn" class="btn" type="button">🏆 Leaderboard</button>
          <button id="open-ask-btn" class="btn" type="button">❓ Ask Scenario</button>
          <button id="watch-ad-btn" class="btn btn-gold" type="button">▶ Watch Ad (5m)</button>
        </div>
        <div class="prize-banner">
          <span><strong>#prize reward + post</strong> drops live in channel</span>
          <a id="prize-cta-link" class="btn btn-gold" href="https://t.me/whisperchannels" target="_blank" rel="noopener noreferrer">Open</a>
        </div>
      </section>
    </main>
  </div>

  <script type="module">
    import { applySplashBackground } from "./SplashBackgroundFile.js";
    applySplashBackground("splash-screen");
  </script>
  <script src="/index.js"></script>
</body>
</html>`;

const INDEX_JS = `const SPLASH_SEQUENCE = [
  { lang: "English", text: "Mafia's Online" },
  { lang: "Russian", text: "Мафия Онлайн" },
  { lang: "German", text: "Mafia Online" },
  { lang: "Bemba", text: "Mafia Pa Intaneti" },
  { lang: "English", text: "Mafia's Online" }
];
const GUIDE_TIPS = [
  "Tap <strong>🛡️ Clan Board</strong> to reply to peer questions &amp; earn points.",
  "Tap <strong>🏆 Leaderboard</strong> to check top Capos &amp; #prize reward posts.",
  "Tap <strong>❓ Ask Scenario</strong> after 6 ads to post a monthly question."
];
let guideIdx = 0;
let guideTimer = null;
const state = {
  username: "capo_guest",
  dailyAdsWatched: 0,
  maxDailyAds: 24,
  quota: { postsEarned: 0, postsUsed: 0, postsRemaining: 0, maxDailyPosts: 4, replyCredits: 0 },
  scenarios: [],
  repliesByScenario: {},
  posts: [],
  leaders: [],
  channelPrizes: [],
  newsHeadlines: [],
  stageStatus: { memberCount: 1, prizePoolThreshold: 15, prizePoolActive: false },
  nextAdAt: 0,
  activeReplyPostId: null
};
let adsgramController = null;
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
function startGuideLoop() {
  const pill = document.getElementById("guide-pill");
  if (!pill || guideTimer) return;
  pill.innerHTML = GUIDE_TIPS[guideIdx];
  pill.classList.add("show");
  guideTimer = setInterval(() => {
    pill.classList.remove("show");
    setTimeout(() => {
      guideIdx = (guideIdx + 1) % GUIDE_TIPS.length;
      pill.innerHTML = GUIDE_TIPS[guideIdx];
      pill.classList.add("show");
    }, 650);
  }, 3800);
}
async function runSplashTypewriter() {
  const el = document.getElementById("splash-typewriter");
  const langEl = document.getElementById("splash-lang-tag");
  const fillEl = document.getElementById("splash-loading-fill");
  if (!el) return;
  for (let s = 0; s < SPLASH_SEQUENCE.length; s++) {
    const item = SPLASH_SEQUENCE[s];
    if (langEl) langEl.textContent = item.lang;
    el.textContent = "";
    for (let i = 1; i <= item.text.length; i++) {
      el.textContent = item.text.slice(0, i);
      const pct = Math.round(((s + i / item.text.length) / SPLASH_SEQUENCE.length) * 100);
      if (fillEl) fillEl.style.width = pct + "%";
      await sleep(38);
    }
    await sleep(180);
  }
  if (fillEl) fillEl.style.width = "100%";
}
function isInsideTelegram() {
  const tg = window.Telegram && window.Telegram.WebApp;
  return Boolean(tg && ((tg.initData && tg.initData.length > 0) || (tg.initDataUnsafe && tg.initDataUnsafe.user)));
}
function getInitData() {
  return (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData) || "";
}
function renderNewsTicker() {
  const ticker = document.getElementById("news-ticker-text");
  if (!ticker) return;
  const items = state.newsHeadlines && state.newsHeadlines.length
    ? state.newsHeadlines
    : ["NEW POST: #prize reward + post live in @whisperchannels — tap to view!"];
  ticker.textContent = items.join("   ///   ");
}
function syncUI() {
  document.getElementById("ads-stat").textContent = \`Ads: \${state.dailyAdsWatched}/\${state.maxDailyAds}\`;
  document.getElementById("posts-stat").textContent = \`Posts: \${state.quota.postsUsed}/\${state.quota.maxDailyPosts} (\${state.quota.postsRemaining})\`;
  document.getElementById("reply-credit-stat").textContent = \`Reply Ads: \${state.quota.replyCredits || 0}\`;
  const st = state.stageStatus || {};
  document.getElementById("stage-badge").textContent = st.prizePoolActive ? "Prize Pool Live" : "Beta Onboarding";
  document.getElementById("member-progress").textContent = st.prizePoolActive
    ? \`\${st.memberCount} Members • Live\`
    : \`\${st.memberCount}/\${st.prizePoolThreshold} to Pool\`;
  const adBtn = document.getElementById("watch-ad-btn");
  const remMs = Math.max(0, state.nextAdAt - Date.now());
  adBtn.disabled = state.dailyAdsWatched >= state.maxDailyAds || remMs > 0;
  if (remMs > 0) {
    const mins = Math.floor(remMs / 60000);
    const secs = Math.floor((remMs % 60000) / 1000);
    adBtn.textContent = \`Next \${mins}:\${String(secs).padStart(2, "0")}\`;
  } else {
    adBtn.textContent = "▶ Watch Ad";
  }
}
function renderLeaders() {
  const el = document.getElementById("leaders-view");
  el.innerHTML = (state.leaders || []).map((r, i) =>
    \`<div class="leader-row"><span>#\${i + 1} @\${r.username}</span><strong>\${r.points} pts</strong></div>\`
  ).join("");
}
function renderChannelPrizes() {
  const el = document.getElementById("channel-prizes-view");
  el.innerHTML = (state.channelPrizes || []).map((p) =>
    \`<a class="prize-link" href="\${p.url}" target="_blank" rel="noopener noreferrer">
      <div style="font-weight:700;color:var(--accent);">\${p.tag} — \${p.title}</div>
      <div style="color:#cbd5e1;font-size:10px;margin-top:2px;">\${p.detail}</div>
    </a>\`
  ).join("");
}
function renderScenarioModalList() {
  const list = document.getElementById("scenario-list");
  list.innerHTML = state.scenarios.map((s) =>
    \`<button class="scenario-item" data-sid="\${s.id}" type="button">
      <div style="font-weight:700;color:var(--accent);margin-bottom:2px;">\${s.icon} \${s.month} — \${s.scenario}</div>
      <div>\${s.question}</div>
    </button>\`
  ).join("");
  list.querySelectorAll(".scenario-item").forEach((btn) => {
    btn.addEventListener("click", () => handleCreatePost(btn.dataset.sid));
  });
}
function renderFeed() {
  const feed = document.getElementById("feed-view");
  if (!state.posts.length) {
    feed.innerHTML = '<div class="post-card">No mafia questions yet. Watch 6 ads to unlock 1 post.</div>';
    return;
  }
  feed.innerHTML = state.posts.map((post) => {
    const isAuthor = post.author === state.username;
    const opts = state.repliesByScenario[post.scenarioId] || [];
    const alreadyReplied = (post.replies || []).some((r) => r.from === state.username);
    const hasCredit = (state.quota.replyCredits || 0) > 0;
    const isOpen = state.activeReplyPostId === post.id;
    let actionHtml = "";
    if (isAuthor) {
      actionHtml = \`<div class="post-meta">Your post • Replies: \${(post.replies || []).length}</div>\`;
    } else if (alreadyReplied) {
      actionHtml = \`<div class="post-meta">Replied • \${(post.replies || []).length} total</div>\`;
    } else if (!isOpen) {
      actionHtml = \`<button class="btn btn-gold reply-open-btn" data-pid="\${post.id}" type="button" style="margin-top:6px;">Open Reply Card</button>\`;
    } else {
      actionHtml = \`<div class="reply-picker-card" style="margin-top:6px;">
        <div class="panel-title"><span>Pick Reply Card</span><button class="btn reply-cancel-btn" type="button">Hide</button></div>
        <div class="reply-grid">\${opts.map((o) =>
          \`<button class="reply-btn" data-pid="\${post.id}" data-rid="\${o.id}" type="button">\${o.label} (+\${o.points}): \${o.text}</button>\`
        ).join("")}</div>
        \${!hasCredit ? '<div class="post-meta" style="color:var(--accent);">Watch 1 ad to unlock reply points.</div>' : ""}
      </div>\`;
    }
    return \`<div class="post-card">
      <div class="post-meta">\${post.icon || "🎭"} \${post.month || ""} • @\${post.author} • \${post.scenario || post.scenarioId}</div>
      <div>\${post.text}</div>
      \${actionHtml}
    </div>\`;
  }).join("");
  feed.querySelectorAll(".reply-open-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeReplyPostId = btn.dataset.pid;
      renderFeed();
    });
  });
  feed.querySelectorAll(".reply-cancel-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeReplyPostId = null;
      renderFeed();
    });
  });
  feed.querySelectorAll(".reply-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if ((state.quota.replyCredits || 0) <= 0) {
        alert("Watch 1 ad to unlock reply points!");
        return;
      }
      const res = await fetch("/api/questions/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Telegram-Init-Data": getInitData() },
        body: JSON.stringify({ postId: btn.dataset.pid, replyId: btn.dataset.rid })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(data.error || "Watch 1 ad to unlock reply points!");
        return;
      }
      state.activeReplyPostId = null;
      state.posts = data.posts || state.posts;
      state.leaders = data.leaders || state.leaders;
      state.quota = data.quota || state.quota;
      renderFeed();
      renderLeaders();
      syncUI();
    });
  });
}
async function loadSession() {
  const [cfgRes, sesRes] = await Promise.all([
    fetch("/api/config"),
    fetch("/api/session", { headers: { "X-Telegram-Init-Data": getInitData() } })
  ]);
  if (cfgRes.ok) {
    const cfg = await cfgRes.json();
    state.maxDailyAds = cfg.maxDailyAds || 24;
    if (cfg.newsHeadlines) state.newsHeadlines = cfg.newsHeadlines;
    if (cfg.channelUrl) {
      document.getElementById("channel-link").href = cfg.channelUrl;
      document.getElementById("prize-cta-link").href = cfg.channelUrl;
      document.getElementById("news-ticker-link").href = cfg.channelUrl;
    }
  }
  if (sesRes.ok) {
    const ses = await sesRes.json();
    state.username = ses.username || state.username;
    state.dailyAdsWatched = ses.dailyAdsWatched || 0;
    state.quota = ses.quota || state.quota;
    state.nextAdAt = ses.nextAdAt || 0;
    state.scenarios = ses.scenarios || [];
    state.repliesByScenario = ses.repliesByScenario || {};
    state.posts = ses.posts || [];
    state.leaders = ses.leaders || [];
    state.channelPrizes = ses.channelPrizes || [];
    state.stageStatus = ses.stageStatus || state.stageStatus;
    if (ses.newsHeadlines) state.newsHeadlines = ses.newsHeadlines;
    renderNewsTicker();
    renderScenarioModalList();
    renderFeed();
    renderLeaders();
    renderChannelPrizes();
  }
  syncUI();
}
async function handleWatchAd() {
  const btn = document.getElementById("watch-ad-btn");
  btn.disabled = true;
  try {
    const cfgRes = await fetch("/api/config").catch(() => null);
    const cfg = cfgRes && cfgRes.ok ? await cfgRes.json() : {};
    if (cfg.adsgramBlockId && window.Adsgram && typeof window.Adsgram.init === "function") {
      if (!adsgramController) adsgramController = window.Adsgram.init({ blockId: String(cfg.adsgramBlockId), debug: Boolean(cfg.adsgramDebug) });
      await adsgramController.show();
    }
    const res = await fetch("/api/ad/claim", { method: "POST", headers: { "X-Telegram-Init-Data": getInitData() } });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      state.dailyAdsWatched = data.dailyAdsWatched ?? state.dailyAdsWatched;
      state.quota = data.quota || state.quota;
      state.leaders = data.leaders || state.leaders;
      if (typeof data.nextAdAt === "number") state.nextAdAt = data.nextAdAt;
      renderFeed();
      renderLeaders();
      syncUI();
    }
  } finally { syncUI(); }
}
async function handleCreatePost(scenarioId) {
  const res = await fetch("/api/questions/create", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Telegram-Init-Data": getInitData() },
    body: JSON.stringify({ scenarioId })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { alert(data.error || "Watch 6 ads to unlock 1 post."); return; }
  state.quota = data.quota || state.quota;
  state.posts = data.posts || state.posts;
  state.leaders = data.leaders || state.leaders;
  closeTopPanels();
  syncUI();
  renderFeed();
  renderLeaders();
}
function closeTopPanels() {
  document.getElementById("top-half-stage").classList.remove("panel-open");
  ["clanboard-panel", "leaderboard-panel", "ask-panel"].forEach((id) => {
    document.getElementById(id).classList.remove("open");
  });
  ["open-clanboard-btn", "open-leaderboard-btn", "open-ask-btn"].forEach((id) => {
    document.getElementById(id).classList.remove("active-tab");
  });
}
function openTopPanel(panelId, btnId) {
  closeTopPanels();
  document.getElementById("top-half-stage").classList.add("panel-open");
  document.getElementById(panelId).classList.add("open");
  document.getElementById(btnId).classList.add("active-tab");
}
document.addEventListener("DOMContentLoaded", async () => {
  document.getElementById("watch-ad-btn").addEventListener("click", handleWatchAd);
  document.getElementById("open-clanboard-btn").addEventListener("click", () => openTopPanel("clanboard-panel", "open-clanboard-btn"));
  document.getElementById("open-leaderboard-btn").addEventListener("click", () => openTopPanel("leaderboard-panel", "open-leaderboard-btn"));
  document.getElementById("open-ask-btn").addEventListener("click", () => openTopPanel("ask-panel", "open-ask-btn"));
  document.getElementById("close-clanboard-btn").addEventListener("click", closeTopPanels);
  document.getElementById("close-leaderboard-btn").addEventListener("click", closeTopPanels);
  document.getElementById("close-ask-btn").addEventListener("click", closeTopPanels);
  if (!isInsideTelegram()) {
    await runSplashTypewriter();
    const n = document.getElementById("browser-telegram-notice");
    n.style.display = "block";
    n.textContent = "Open Mafia's Online inside Telegram to enter.";
    return;
  }
  const tg = window.Telegram.WebApp;
  tg.ready();
  tg.expand();
  await Promise.all([loadSession(), runSplashTypewriter()]);
  startGuideLoop();
  setInterval(syncUI, 1000);
  document.getElementById("app-root").style.display = "flex";
  document.getElementById("splash-screen").classList.add("splash-hidden");
});
`;