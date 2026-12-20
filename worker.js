const RANK_POINTS = [40, 25, 15, 5];
const WEEKLY_TRIES_MAX = 3;
const MAX_DAILY_ADS = 24;
const ADS_PER_QUESTION_PACK = 6;
const QUESTIONS_PER_AD_PACK = 3;
const DAILY_AD_QUESTIONS_CAP = 9;
const AD_COOLDOWN_MS = 60 * 60 * 1000;
const BETA_MEMBER_THRESHOLD = 5;
const PRIZE_POOL_MEMBER_THRESHOLD = 15;

const DEFAULT_SPLASH_IMAGE =
  "https://raw.githubusercontent.com/full-submit/employer99.github.io/refs/heads/main/1797590674120.jpg";

const DEFAULT_QUESTION_IMAGE =
  "https://raw.githubusercontent.com/full-submit/employer99.github.io/refs/heads/main/comic-question.jpg";

const DEFAULT_CHANNEL_URL = "https://t.me/whisperchannels";

const SCENARIO_CATALOG = [
  {
    id: "scn-01",
    scenario: "Midnight Docks",
    question: "Rival crews test our docks every single midnight. What is your call?",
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
    scenario: "Border Convoy",
    question: "Smuggled weapons sit delayed at the northern border. Your order?",
    options: [
      "Bribe customs clerks to clear crates before sunset",
      "Reroute trucks through mountain logging trails tonight",
      "Send couriers ahead to pay off local police",
      "Leave the shipment parked until fog clears"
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
    dailyQuestionsFromAds: 0,
    questionCredits: 0,
    peerRepliesReceived: 2,
    onboardingCompleted: true,
    weeklyTries: WEEKLY_TRIES_MAX,
    lastAdAt: 0,
    weekKey: "",
    points: 1820,
    year: 2026,
    calendar: {
      "2026-12": { pts: 260, ads: 12 }
    }
  }
];

const MEMORY_MEMBERS = new Map(SEED_MEMBERS.map((m) => [m.username, structuredClone(m)]));
const MEMORY_CUSTOM_QUESTIONS = [];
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
  const prizePoolActive = isDebug || memberCount >= PRIZE_POOL_MEMBER_THRESHOLD;
  const stage = prizePoolActive ? "live" : betaActive ? "beta" : "pre-beta";

  return {
    memberCount,
    betaThreshold: BETA_MEMBER_THRESHOLD,
    prizePoolThreshold: PRIZE_POOL_MEMBER_THRESHOLD,
    betaActive,
    prizePoolActive,
    stage,
    demoPaydayMode: true,
    notice: prizePoolActive
      ? "Demo Payday Prize Pool is active."
      : betaActive
        ? `Beta active (${memberCount}/${PRIZE_POOL_MEMBER_THRESHOLD}). Demo Payday preview enabled.`
        : `Onboarding (${memberCount}/${BETA_MEMBER_THRESHOLD} Beta • Demo Payday preview).`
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

async function loadCustomQuestions(env) {
  const kv = getKvBinding(env);
  if (kv) {
    const raw = await kv.get("custom_questions_v1", { type: "json" });
    if (Array.isArray(raw)) return raw;
  }
  return MEMORY_CUSTOM_QUESTIONS;
}

async function saveCustomQuestions(env, list) {
  const kv = getKvBinding(env);
  if (kv) {
    await kv.put("custom_questions_v1", JSON.stringify(list.slice(-100)));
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
      dailyQuestionsFromAds: 0,
      questionCredits: 0,
      peerRepliesReceived: 0,
      onboardingCompleted: false,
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
    m.dailyQuestionsFromAds = 0;
  }
  if (typeof m.dailyAdsWatched !== "number") m.dailyAdsWatched = 0;
  if (typeof m.dailyQuestionsFromAds !== "number") m.dailyQuestionsFromAds = 0;
  if (typeof m.questionCredits !== "number") m.questionCredits = 0;
  if (typeof m.peerRepliesReceived !== "number") m.peerRepliesReceived = 0;
  if (typeof m.onboardingCompleted !== "boolean") m.onboardingCompleted = false;
  if (m.weekKey !== wk) {
    m.weekKey = wk;
    m.weeklyTries = maxTries;
  }
  if (m.year !== yr) m.year = yr;
  if (m.weeklyTries > maxTries) m.weeklyTries = maxTries;
  return m;
}

function buildLeaders(map) {
  return Array.from(map.values())
    .sort((a, b) => b.points - a.points)
    .slice(0, 20)
    .map((m) => ({
      username: m.username,
      points: m.points,
      adsWatched: m.adsWatched,
      peerRepliesReceived: m.peerRepliesReceived || 0
    }));
}

function applyAdRewardToMember(member, maxDailyAds, maxTries) {
  member.dailyAdsWatched += 1;
  member.adsWatched += 1;
  if (member.weeklyTries < maxTries) {
    member.weeklyTries += 1;
  }

  let unlockedQuestions = 0;
  if (
    member.dailyAdsWatched % ADS_PER_QUESTION_PACK === 0 &&
    member.dailyQuestionsFromAds < DAILY_AD_QUESTIONS_CAP
  ) {
    unlockedQuestions = Math.min(
      QUESTIONS_PER_AD_PACK,
      DAILY_AD_QUESTIONS_CAP - member.dailyQuestionsFromAds
    );
    member.dailyQuestionsFromAds += unlockedQuestions;
    member.questionCredits += unlockedQuestions;
  }

  const mk = currentMonthKey();
  member.calendar[mk] = member.calendar[mk] || { pts: 0, ads: 0 };
  member.calendar[mk].ads += 1;
  return unlockedQuestions;
}

function scenariosToCsv() {
  const esc = (v) => `"${String(v || "").replace(/"/g, '""')}"`;
  const header = "id,scenario,question,opt1,opt2,opt3,opt4";
  const rows = SCENARIO_CATALOG.map((s) =>
    [s.id, s.scenario, s.question, ...s.options].map(esc).join(",")
  );
  return [header, ...rows].join("\n");
}

function repliesToCsv() {
  const esc = (v) => `"${String(v || "").replace(/"/g, '""')}"`;
  const header = "scenario_id,reply_id,label,text,points";
  const rows = [];
  for (const [scenarioId, list] of Object.entries(REPLIES_BY_SCENARIO)) {
    for (const r of list) {
      rows.push([scenarioId, r.id, r.label, r.text, r.points].map(esc).join(","));
    }
  }
  return [header, ...rows].join("\n");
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

    if (path === "/scenarios.json") {
      return Response.json(SCENARIO_CATALOG);
    }
    if (path === "/replies.json") {
      return Response.json(REPLIES_BY_SCENARIO);
    }
    if (path === "/scenarios.csv") {
      return new Response(scenariosToCsv(), {
        headers: { "Content-Type": "text/csv; charset=utf-8" }
      });
    }
    if (path === "/replies.csv") {
      return new Response(repliesToCsv(), {
        headers: { "Content-Type": "text/csv; charset=utf-8" }
      });
    }

    if (path === "/api/config" && request.method === "GET") {
      const kvBound = Boolean(getKvBinding(env));
      const d1Bound = Boolean(getD1Binding(env));
      const membersMap = await loadAllMembers(env);
      const stageStatus = computeStageStatus(membersMap.size, adsgramDebug);
      return Response.json({
        adsgramBlockId: (env && env.ADSGRAM_BLOCK_ID) || "",
        adsgramDebug,
        channelUrl: (env && env.CHANNEL_URL) || DEFAULT_CHANNEL_URL,
        maxWeeklyTries: maxTries,
        maxDailyAds,
        adsPerQuestionPack: ADS_PER_QUESTION_PACK,
        questionsPerAdPack: QUESTIONS_PER_AD_PACK,
        dailyAdQuestionsCap: DAILY_AD_QUESTIONS_CAP,
        cooldownMs,
        stageStatus,
        kvBound,
        d1Bound,
        storageBound: kvBound || d1Bound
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

    if (path === "/api/questions/feed" && request.method === "GET") {
      const customQuestions = await loadCustomQuestions(env);
      return Response.json({
        scenarios: SCENARIO_CATALOG,
        repliesByScenario: REPLIES_BY_SCENARIO,
        customQuestions
      });
    }

    if (path === "/api/questions/ask" && request.method === "POST") {
      const membersMap = await loadAllMembers(env);
      const username = parseUsername(request.headers.get("X-Telegram-Init-Data"));
      const member = normalizeMember(membersMap, username, maxTries);
      const body = await request.json().catch(() => ({}));
      const scenarioId = String(body.scenarioId || "scn-01");
      const scenario = SCENARIO_CATALOG.find((s) => s.id === scenarioId) || SCENARIO_CATALOG[0];
      const questionText = String(body.question || scenario.question).trim();

      if (member.questionCredits <= 0) {
        return Response.json(
          { ok: false, error: "Watch 6 ads to unlock 3 questions (9/day max from ads)." },
          { status: 403 }
        );
      }

      member.questionCredits -= 1;
      const customQuestions = await loadCustomQuestions(env);
      const entry = {
        id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        scenarioId: scenario.id,
        scenario: scenario.scenario,
        author: username,
        question: questionText,
        options: scenario.options,
        replies: REPLIES_BY_SCENARIO[scenario.id],
        createdAt: new Date().toISOString()
      };
      customQuestions.unshift(entry);
      await saveCustomQuestions(env, customQuestions);
      await saveAllMembers(env, membersMap);

      return Response.json({
        ok: true,
        question: entry,
        questionCredits: member.questionCredits,
        dailyQuestionsFromAds: member.dailyQuestionsFromAds
      });
    }

    if (path === "/api/questions/reply" && request.method === "POST") {
      const membersMap = await loadAllMembers(env);
      const responder = parseUsername(request.headers.get("X-Telegram-Init-Data"));
      const body = await request.json().catch(() => ({}));
      const questionId = String(body.questionId || "");
      const scenarioId = String(body.scenarioId || "scn-01");
      const replyId = String(body.replyId || "");
      const validReplies = REPLIES_BY_SCENARIO[scenarioId] || REPLIES_BY_SCENARIO["scn-01"];
      const matched = validReplies.find((r) => r.id === replyId);

      if (!matched) {
        return Response.json({ ok: false, error: "Invalid reply id for scenario" }, { status: 400 });
      }

      const customQuestions = await loadCustomQuestions(env);
      const q = customQuestions.find((item) => item.id === questionId);
      const authorName = (q && q.author) || String(body.author || "don_vance");
      const authorMember = normalizeMember(membersMap, authorName, maxTries);
      authorMember.peerRepliesReceived += 1;
      authorMember.points += matched.points;

      const responderMember = normalizeMember(membersMap, responder, maxTries);
      responderMember.points += 10;

      await saveAllMembers(env, membersMap);
      return Response.json({
        ok: true,
        author: authorName,
        replyId: matched.id,
        authorPoints: authorMember.points,
        peerRepliesReceived: authorMember.peerRepliesReceived
      });
    }

    if (path === "/api/members" && request.method === "GET") {
      const membersMap = await loadAllMembers(env);
      const stageStatus = computeStageStatus(membersMap.size, adsgramDebug);
      return Response.json({
        maxWeeklyTries: maxTries,
        maxDailyAds,
        cooldownMs,
        stageStatus,
        members: Array.from(membersMap.values())
      });
    }

    if (path === "/api/leaderboard" && request.method === "GET") {
      const membersMap = await loadAllMembers(env);
      const stageStatus = computeStageStatus(membersMap.size, adsgramDebug);
      return Response.json({
        prizePool: "Demo Payday ($2,500 Preview)",
        demoPaydayMode: true,
        maxWeeklyTries: maxTries,
        maxDailyAds,
        stageStatus,
        leaders: buildLeaders(membersMap)
      });
    }

    if (path === "/api/export.txt" && request.method === "GET") {
      const membersMap = await loadAllMembers(env);
      const stageStatus = computeStageStatus(membersMap.size, adsgramDebug);
      const leaders = buildLeaders(membersMap);
      const lines = [
        "MAFIA'S ONLINE - SYNDICATE EXPORT (DEMO PAYDAY MODE)",
        `Generated: ${new Date().toISOString()}`,
        `Stage: ${stageStatus.stage} (${stageStatus.memberCount} members)`,
        `Max Daily Ads: ${maxDailyAds} | 6 Ads = 3 Questions (Max 9/day from ads)`,
        "",
        "LEADERBOARD",
        ...leaders.map((r, i) => `${i + 1}. @${r.username} - ${r.points} pts (${r.peerRepliesReceived} peer replies)`)
      ];
      return new Response(lines.join("\n"), {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Content-Disposition": 'attachment; filename="mafias-online-export.txt"'
        }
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
      let unlockedQuestions = 0;
      if (member.dailyAdsWatched < maxDailyAds) {
        member.lastAdAt = Date.now();
        unlockedQuestions = applyAdRewardToMember(member, maxDailyAds, maxTries);
        await saveAllMembers(env, membersMap);
      }
      return Response.json({
        ok: true,
        userid: telegramId,
        dailyAdsWatched: member.dailyAdsWatched,
        maxDailyAds,
        dailyQuestionsFromAds: member.dailyQuestionsFromAds,
        questionCredits: member.questionCredits,
        unlockedQuestions,
        triesLeft: member.weeklyTries
      });
    }

    if (path === "/api/ad/claim" && request.method === "POST") {
      const membersMap = await loadAllMembers(env);
      const username = parseUsername(request.headers.get("X-Telegram-Init-Data"));
      const member = normalizeMember(membersMap, username, maxTries);

      if (member.dailyAdsWatched >= maxDailyAds) {
        return Response.json({ ok: false, error: "Daily ad cap reached (24/24)", dailyAdsWatched: member.dailyAdsWatched, maxDailyAds }, { status: 429 });
      }
      const nowMs = Date.now();
      const elapsedMs = member.lastAdAt ? nowMs - member.lastAdAt : cooldownMs;
      if (cooldownMs > 0 && elapsedMs < cooldownMs) {
        return Response.json({ ok: false, error: "Ad cooldown active", nextAdAt: member.lastAdAt + cooldownMs }, { status: 429 });
      }

      member.lastAdAt = nowMs;
      const unlockedQuestions = applyAdRewardToMember(member, maxDailyAds, maxTries);
      await saveAllMembers(env, membersMap);

      return Response.json({
        ok: true,
        dailyAdsWatched: member.dailyAdsWatched,
        maxDailyAds,
        dailyQuestionsFromAds: member.dailyQuestionsFromAds,
        questionCredits: member.questionCredits,
        unlockedQuestions,
        triesLeft: member.weeklyTries,
        maxWeeklyTries: maxTries,
        nextAdAt: member.lastAdAt + cooldownMs
      });
    }

    if (path === "/api/survey/submit" && request.method === "POST") {
      const membersMap = await loadAllMembers(env);
      const username = parseUsername(request.headers.get("X-Telegram-Init-Data"));
      const member = normalizeMember(membersMap, username, maxTries);
      const body = await request.json().catch(() => ({}));
      const answers = Array.isArray(body.answers) ? body.answers : [];
      const rankedPoints = answers.reduce((sum, a) => {
        const idx = Number(a && a.replyIdx);
        return sum + (Number.isInteger(idx) && RANK_POINTS[idx] !== undefined ? RANK_POINTS[idx] : 0);
      }, 0);

      member.onboardingCompleted = true;
      member.points += rankedPoints;
      const mk = currentMonthKey();
      member.calendar[mk] = member.calendar[mk] || { pts: 0, ads: 0 };
      member.calendar[mk].pts += rankedPoints;
      await saveAllMembers(env, membersMap);

      return Response.json({
        ok: true,
        points: rankedPoints,
        totalPoints: member.points,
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
    :root { --bg:#070b14; --panel:#101827; --card:#162235; --text:#f3f6fb; --muted:#9fb0c9; --accent:#d4af37; --border:rgba(255,255,255,0.12); }
    * { box-sizing:border-box; -webkit-user-select:none; user-select:none; -webkit-touch-callout:none; }
    html, body { margin:0; padding:0; width:100%; height:100dvh; overflow:hidden; background:var(--bg); color:var(--text); font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif; }
    button, a, input, select, label.option-item { -webkit-user-select:auto; user-select:auto; }
    a.btn, button.btn, .menu-btn { text-decoration:none; display:inline-flex; align-items:center; justify-content:center; gap:4px; }
    #splash-screen { position:fixed; inset:0; z-index:9999; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:24px; text-align:center; background-color:#0b1936; transition:opacity 0.45s ease, visibility 0.45s ease; }
    #splash-screen.splash-hidden { opacity:0; visibility:hidden; pointer-events:none; }
    .typewriter-text { margin:0; font-size:28px; font-weight:800; color:var(--accent); min-height:38px; border-right:2px solid var(--accent); padding-right:5px; white-space:nowrap; }
    #app-root { display:none; height:100dvh; flex-direction:column; overflow:hidden; }
    .top-header { flex-shrink:0; display:flex; align-items:center; justify-content:space-between; gap:6px; padding:7px 10px; background:rgba(16,24,39,0.96); border-bottom:1px solid var(--border); }
    .header-actions { display:flex; align-items:center; gap:5px; flex-wrap:nowrap; }
    .menu-btn, .btn { background:var(--card); color:var(--text); border:1px solid var(--border); border-radius:8px; padding:6px 8px; font-size:11px; font-weight:600; cursor:pointer; white-space:nowrap; }
    .btn.active-tab { border-color:var(--accent); color:var(--accent); }
    .btn:disabled { opacity:0.55; cursor:not-allowed; }
    .btn-gold { background:var(--accent); color:#090d16; border:none; }
    .prize-pool { text-align:right; line-height:1.1; flex-shrink:0; }
    .prize-pool span { display:block; font-size:8px; color:var(--muted); text-transform:uppercase; }
    .prize-pool strong { font-size:11px; color:var(--accent); }
    .container { flex:1; min-height:0; width:100%; max-width:680px; margin:0 auto; padding:5px 8px 7px; display:flex; flex-direction:column; gap:5px; overflow:hidden; }
    .stage-banner { flex-shrink:0; padding:4px 8px; border-radius:8px; background:var(--panel); border:1px solid rgba(212,175,55,0.35); font-size:10px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; text-align:center; }
    .action-bar-row { flex-shrink:0; display:flex; align-items:center; gap:5px; padding:5px 7px; border-radius:9px; background:var(--panel); border:1px solid var(--border); }
    .action-bar-row > * { flex:1 1 0; min-width:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; font-size:10px; text-align:center; }
    .stat-pill { color:var(--text); font-weight:600; padding:5px 4px; background:var(--card); border:1px solid var(--border); border-radius:8px; }
    .channel-inline-link { display:inline-flex; align-items:center; justify-content:center; gap:4px; padding:5px 6px; border-radius:8px; background:rgba(212,175,55,0.14); border:1px solid rgba(212,175,55,0.4); color:var(--text); font-weight:600; }
    .channel-inline-thumb { width:14px; height:14px; border-radius:50%; object-fit:cover; }
    .score-strip { flex-shrink:0; display:flex; justify-content:space-between; align-items:center; padding:0 6px; font-size:11px; color:var(--muted); }
    .score-strip strong { color:var(--accent); }
    .survey-card { flex:1; min-height:0; display:flex; flex-direction:column; gap:6px; background:var(--panel); border:1px solid var(--border); border-radius:12px; padding:8px; overflow:hidden; }
    .comic-profile-wrap { flex-shrink:0; width:132px; height:86px; margin:0 auto; border:2.5px solid #111827; border-radius:10px; background:#f5efe1; box-shadow:3px 3px 0 #111827; overflow:hidden; padding:2px; }
    .comic-profile-img { width:100%; height:100%; object-fit:cover; object-position:center top; border-radius:7px; display:block; pointer-events:none; }
    #question-text { flex-shrink:0; margin:0; font-size:13px; line-height:1.22; text-align:center; }
    #options-list { flex-shrink:0; display:flex; flex-direction:column; gap:4px; }
    .option-item { display:flex; align-items:center; gap:7px; padding:5px 8px; border-radius:8px; background:var(--card); border:1px solid var(--border); cursor:pointer; font-size:11px; }
    .option-item input { width:14px; height:14px; accent-color:var(--accent); }
    .ask-box { flex:1; min-height:0; overflow-y:auto; display:flex; flex-direction:column; gap:6px; padding-top:4px; border-top:1px solid var(--border); }
    .ask-row { display:flex; gap:5px; }
    .ask-select, .ask-input { background:var(--card); color:var(--text); border:1px solid var(--border); border-radius:8px; padding:6px 8px; font-size:11px; }
    .ask-input { flex:1; min-width:0; }
    .feed-item { padding:7px 9px; border-radius:9px; background:var(--card); border:1px solid var(--border); font-size:11px; }
    .reply-chips { display:flex; flex-wrap:wrap; gap:4px; margin-top:5px; }
    .reply-chip { padding:4px 7px; border-radius:7px; font-size:10px; background:#1f314d; color:var(--text); border:1px solid var(--border); cursor:pointer; }
    #leaderboard-list { flex:1; overflow-y:auto; }
    .leader-row { display:flex; justify-content:space-between; padding:8px 10px; margin-bottom:5px; border-radius:9px; background:var(--card); border:1px solid var(--border); font-size:12px; }
    .drawer-backdrop { position:fixed; inset:0; background:rgba(0,0,0,0.6); z-index:60; display:none; }
    .drawer-backdrop.open { display:block; }
    .member-drawer { position:fixed; top:0; left:0; bottom:0; width:min(84vw,320px); background:var(--panel); border-right:1px solid var(--border); z-index:70; padding:12px; overflow-y:auto; transform:translateX(-100%); transition:transform 0.22s ease; }
    .member-drawer.open { transform:translateX(0); }
    .member-card { display:flex; align-items:center; gap:9px; padding:8px; margin-bottom:7px; border-radius:10px; background:var(--card); border:1px solid var(--border); cursor:pointer; }
    .member-avatar { width:40px; height:40px; border-radius:10px; object-fit:cover; }
    .modal { position:fixed; inset:0; z-index:90; display:none; align-items:center; justify-content:center; padding:16px; background:rgba(0,0,0,0.72); }
    .modal.open { display:flex; }
    .modal-box { width:100%; max-width:460px; max-height:80vh; overflow-y:auto; background:var(--panel); border:1px solid var(--border); border-radius:12px; padding:14px; }
    .calendar-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:7px; margin-top:8px; }
    .month-cell { padding:7px 9px; border-radius:9px; background:var(--card); border:1px solid var(--border); font-size:11px; }
  </style>
</head>
<body>
  <div id="splash-screen">
    <h1 id="splash-typewriter" class="typewriter-text"></h1>
    <p id="splash-status" style="margin:10px 0 0;font-size:12px;color:#e2e8f0;">Loading syndicate briefing...</p>
    <p id="browser-telegram-notice" style="display:none;margin-top:12px;font-size:12px;"></p>
  </div>
  <div id="drawer-backdrop" class="drawer-backdrop"></div>
  <aside id="member-drawer" class="member-drawer">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <h2 style="margin:0;font-size:15px;">Syndicate Members</h2>
      <button id="close-drawer-btn" class="btn">✕</button>
    </div>
    <div id="member-list"></div>
  </aside>
  <div id="app-root">
    <header class="top-header">
      <div class="header-actions">
        <button id="open-drawer-btn" class="menu-btn">☰ Members</button>
        <button id="header-leaderboard-btn" class="btn">🏆 Board</button>
        <button id="export-txt-btn" class="btn">⬇ TXT</button>
      </div>
      <div class="prize-pool">
        <span>Demo Payday</span>
        <strong id="prize-pool-amount">$2,500 Demo</strong>
      </div>
    </header>
    <main class="container">
      <div id="stage-notice-banner" class="stage-banner">Demo Payday Mode • 6 Ads = 3 Questions (9/day max from ads)</div>
      <div class="action-bar-row">
        <div class="stat-pill">Q-Pack: <span id="q-credits">0</span> (<span id="daily-q-ads">0</span>/9)</div>
        <button id="watch-ad-btn" class="btn btn-gold" type="button">Watch Ad (0/24)</button>
        <a id="whisper-channel-link" class="channel-inline-link" href="https://t.me/whisperchannels" target="_blank" rel="noopener noreferrer">
          <img class="channel-inline-thumb" src="/api/splash-image" alt="Whisper" />
          <span>Channel</span>
        </a>
      </div>
      <div class="score-strip">
        <span id="question-counter">Onboarding 1 of 4</span>
        <span>Score: <strong id="session-points">0</strong> pts</span>
      </div>
      <section id="survey-view" class="survey-card">
        <div class="comic-profile-wrap">
          <img id="question-comic-img" class="comic-profile-img" src="/api/question-image" alt="Mafia Profile Card" draggable="false" />
        </div>
        <h2 id="question-text"></h2>
        <form id="options-list"></form>
        <button id="submit-answer-btn" class="btn btn-gold" style="width:100%;padding:7px;">Submit &amp; Next</button>
        <div class="ask-box">
          <div class="ask-row">
            <select id="scenario-select" class="ask-select"></select>
            <input id="ask-question-input" class="ask-input" placeholder="Ask a mafia question (uses 1 Q-Pack)..." />
            <button id="ask-question-btn" class="btn btn-gold" type="button">Ask</button>
          </div>
          <div id="peer-questions-feed"></div>
        </div>
      </section>
      <section id="leaderboard-view" class="survey-card" style="display:none;">
        <h2 style="margin:0;font-size:15px;">Demo Payday Prize Pool Leaderboard</h2>
        <p id="final-summary" style="margin:0;color:var(--muted);font-size:11px;">End-of-week payday is in demo mode.</p>
        <div id="leaderboard-list"></div>
        <div style="display:flex;gap:6px;">
          <button id="back-to-survey-btn" class="btn" style="flex:1;">Survey</button>
          <button id="refresh-leaderboard-btn" class="btn btn-gold" style="flex:1;">Refresh</button>
          <button id="leaderboard-export-btn" class="btn">⬇ TXT</button>
        </div>
      </section>
    </main>
  </div>
  <div id="calendar-modal" class="modal">
    <div class="modal-box">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3 id="calendar-title" style="margin:0;font-size:14px;">Member Calendar</h3>
        <button id="close-calendar-btn" class="btn">✕</button>
      </div>
      <div id="calendar-grid" class="calendar-grid"></div>
    </div>
  </div>
  <script type="module">
    import { applySplashBackground } from "./SplashBackgroundFile.js";
    applySplashBackground("splash-screen");
  </script>
  <script src="/index.js"></script>
</body>
</html>`;

const INDEX_JS = `const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const RANK_POINTS = [40, 25, 15, 5];
const DEFAULT_COMIC_IMG = "/api/question-image";
const SPLASH_PHRASES = ["Mafia's Online","Мафия Онлайн","Mafia's Online","Mafia Online","Mafia's Online","Μαφία Online","Mafia's Online"];
const state = {
  index:0, points:0, triesLeft:3, maxTries:3,
  dailyAdsWatched:0, maxDailyAds:24, dailyQuestionsFromAds:0, questionCredits:0, nextAdAt:0,
  answers:[], scenarios:[], repliesByScenario:{}, customQuestions:[],
  year:new Date().getFullYear(), members:[], user:null, adsgramDebug:false,
  channelUrl:"https://t.me/whisperchannels", activeView:"survey"
};
let adsgramController = null;
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
async function runSplashTypewriter() {
  const el = document.getElementById("splash-typewriter");
  if (!el) return;
  for (let i = 0; i < SPLASH_PHRASES.length; i++) {
    const word = SPLASH_PHRASES[i];
    el.textContent = "";
    for (let c = 1; c <= word.length; c++) { el.textContent = word.slice(0, c); await sleep(50); }
    await sleep(240);
    if (i < SPLASH_PHRASES.length - 1) {
      for (let c = word.length - 1; c >= 0; c--) { el.textContent = word.slice(0, c); await sleep(25); }
    }
  }
}
function isInsideTelegram() { const tg = window.Telegram && window.Telegram.WebApp; return Boolean(tg && ((tg.initData && tg.initData.length > 0) || (tg.initDataUnsafe && tg.initDataUnsafe.user))); }
function getInitData() { return (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData) || ""; }
function formatCooldown(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return \`\${String(Math.floor(s / 3600)).padStart(2,"0")}:\${String(Math.floor((s % 3600) / 60)).padStart(2,"0")}:\${String(s % 60).padStart(2,"0")}\`;
}
function syncStatsUI() {
  document.getElementById("q-credits").textContent = String(state.questionCredits);
  document.getElementById("daily-q-ads").textContent = String(state.dailyQuestionsFromAds);
  const btn = document.getElementById("watch-ad-btn");
  if (!btn) return;
  if (state.dailyAdsWatched >= state.maxDailyAds) { btn.disabled = true; btn.textContent = \`Cap (\${state.dailyAdsWatched}/\${state.maxDailyAds})\`; return; }
  const rem = Math.max(0, state.nextAdAt - Date.now());
  if (rem > 0) { btn.disabled = true; btn.textContent = formatCooldown(rem); return; }
  btn.disabled = false;
  btn.textContent = \`Watch Ad (\${state.dailyAdsWatched}/\${state.maxDailyAds})\`;
}
function renderScenarioSelect() {
  const sel = document.getElementById("scenario-select");
  if (!sel || !state.scenarios.length) return;
  sel.innerHTML = state.scenarios.map((s) => \`<option value="\${s.id}">\${s.id}: \${s.scenario}</option>\`).join("");
}
function renderOnboardingQuestion() {
  if (!state.scenarios.length) return;
  const item = state.scenarios[state.index % state.scenarios.length];
  document.getElementById("question-counter").textContent = \`Onboarding \${state.index + 1} of \${state.scenarios.length} (\${item.id})\`;
  document.getElementById("question-text").textContent = item.question;
  const img = document.getElementById("question-comic-img");
  if (img) img.src = item.image || DEFAULT_COMIC_IMG;
  const list = document.getElementById("options-list");
  list.innerHTML = "";
  item.options.forEach((opt, i) => {
    const label = document.createElement("label");
    label.className = "option-item";
    label.innerHTML = \`<input type="checkbox" name="reply" value="\${i}" /><span>\${opt}</span>\`;
    const cb = label.querySelector("input");
    cb.addEventListener("change", () => list.querySelectorAll("input").forEach((el) => { if (el !== cb) el.checked = false; }));
    list.appendChild(label);
  });
}
function renderPeerFeed() {
  const feed = document.getElementById("peer-questions-feed");
  if (!feed) return;
  const items = state.customQuestions.length ? state.customQuestions : state.scenarios.map((s) => ({
    id: s.id, scenarioId: s.id, scenario: s.scenario, author: "don_vance", question: s.question, replies: state.repliesByScenario[s.id] || []
  }));
  feed.innerHTML = items.slice(0, 6).map((q) => {
    const replies = q.replies || state.repliesByScenario[q.scenarioId] || [];
    const chips = replies.map((r) => \`<button class="reply-chip" data-qid="\${q.id}" data-sid="\${q.scenarioId}" data-rid="\${r.id}" data-author="\${q.author}">\${r.label}: \${r.text.slice(0, 22)}</button>\`).join("");
    return \`<div class="feed-item"><strong>@\${q.author}</strong> [\${q.scenarioId}]: \${q.question}<div class="reply-chips">\${chips}</div></div>\`;
  }).join("");
  feed.querySelectorAll(".reply-chip").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const res = await fetch("/api/questions/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Telegram-Init-Data": getInitData() },
        body: JSON.stringify({ questionId: btn.dataset.qid, scenarioId: btn.dataset.sid, replyId: btn.dataset.rid, author: btn.dataset.author })
      });
      if (res.ok) await loadAllData();
    });
  });
}
async function loadAllData() {
  const [cfgRes, qRes, mRes, lRes] = await Promise.all([
    fetch("/api/config"), fetch("/api/questions/feed"), fetch("/api/members"), fetch("/api/leaderboard")
  ]);
  if (cfgRes.ok) {
    const cfg = await cfgRes.json();
    state.adsgramDebug = Boolean(cfg.adsgramDebug);
    state.maxDailyAds = cfg.maxDailyAds || 24;
    state.channelUrl = cfg.channelUrl || state.channelUrl;
  }
  if (qRes.ok) {
    const qData = await qRes.json();
    state.scenarios = qData.scenarios || [];
    state.repliesByScenario = qData.repliesByScenario || {};
    state.customQuestions = qData.customQuestions || [];
    renderScenarioSelect();
    renderOnboardingQuestion();
    renderPeerFeed();
  }
  if (mRes.ok) {
    const mData = await mRes.json();
    state.members = mData.members || [];
    renderMembersDrawer();
  }
  if (lRes.ok) {
    const lData = await lRes.json();
    renderLeaderboard(lData.leaders || []);
  }
  syncStatsUI();
}
function renderMembersDrawer() {
  const el = document.getElementById("member-list");
  el.innerHTML = state.members.map((m) => \`<div class="member-card"><div><strong>@\${m.username}</strong><div style="font-size:10px;color:var(--muted);">Peer replies: \${m.peerRepliesReceived || 0} • Q-Pack: \${m.questionCredits || 0}</div></div></div>\`).join("");
}
function renderLeaderboard(leaders) {
  const el = document.getElementById("leaderboard-list");
  el.innerHTML = leaders.map((r, i) => \`<div class="leader-row"><span>#\${i + 1} @\${r.username} (\${r.peerRepliesReceived || 0} replies)</span><strong>\${r.points} pts</strong></div>\`).join("");
}
async function handleSubmitAnswer() {
  const checked = document.querySelector("#options-list input:checked");
  if (!checked) return;
  const replyIdx = Number(checked.value);
  const pts = RANK_POINTS[replyIdx] ?? 5;
  state.points += pts;
  state.answers.push({ qIndex: state.index, replyIdx, pts });
  document.getElementById("session-points").textContent = String(state.points);
  if (state.index < state.scenarios.length - 1) { state.index += 1; renderOnboardingQuestion(); return; }
  const res = await fetch("/api/survey/submit", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Telegram-Init-Data": getInitData() },
    body: JSON.stringify({ answers: state.answers, points: state.points })
  });
  const data = await res.json().catch(() => ({}));
  if (data.leaders) renderLeaderboard(data.leaders);
  setActiveView("leaderboard");
}
async function handleAskQuestion() {
  const input = document.getElementById("ask-question-input");
  const scenarioId = document.getElementById("scenario-select").value;
  const text = (input.value || "").trim();
  if (!text) return;
  const res = await fetch("/api/questions/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Telegram-Init-Data": getInitData() },
    body: JSON.stringify({ scenarioId, question: text })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { alert(data.error || "Watch 6 ads to unlock 3 questions."); return; }
  input.value = "";
  state.questionCredits = data.questionCredits ?? state.questionCredits;
  state.dailyQuestionsFromAds = data.dailyQuestionsFromAds ?? state.dailyQuestionsFromAds;
  await loadAllData();
}
async function handleWatchAd() {
  const btn = document.getElementById("watch-ad-btn");
  if (!btn || btn.disabled) return;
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
      state.dailyAdsWatched = data.dailyAdsWatched ?? state.dailyAdsWatched + 1;
      state.dailyQuestionsFromAds = data.dailyQuestionsFromAds ?? state.dailyQuestionsFromAds;
      state.questionCredits = data.questionCredits ?? state.questionCredits;
      if (typeof data.nextAdAt === "number") state.nextAdAt = data.nextAdAt;
      await loadAllData();
    }
  } finally { syncStatsUI(); }
}
function setActiveView(view) {
  state.activeView = view;
  document.getElementById("survey-view").style.display = view === "survey" ? "flex" : "none";
  document.getElementById("leaderboard-view").style.display = view === "leaderboard" ? "flex" : "none";
}
function exportTxtToDownloads() {
  const blob = new Blob([\`Mafia's Online Demo Payday Export\\nScore: \${state.points} pts\\nDaily Ads: \${state.dailyAdsWatched}/\${state.maxDailyAds}\\nQ-Pack Credits: \${state.questionCredits}\`], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "mafias-online-export.txt";
  document.body.appendChild(a); a.click(); a.remove();
}
async function bootApp() {
  if (!isInsideTelegram()) {
    await runSplashTypewriter();
    const n = document.getElementById("browser-telegram-notice");
    n.style.display = "block"; n.textContent = "Open Mafia's Online inside Telegram to enter.";
    return;
  }
  const tg = window.Telegram.WebApp; tg.ready(); tg.expand(); state.user = tg.initDataUnsafe?.user || null;
  await Promise.all([loadAllData(), runSplashTypewriter()]);
  setInterval(syncStatsUI, 1000);
  document.getElementById("app-root").style.display = "flex";
  document.getElementById("splash-screen").classList.add("splash-hidden");
}
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("open-drawer-btn").addEventListener("click", () => { document.getElementById("member-drawer").classList.add("open"); document.getElementById("drawer-backdrop").classList.add("open"); });
  document.getElementById("close-drawer-btn").addEventListener("click", () => { document.getElementById("member-drawer").classList.remove("open"); document.getElementById("drawer-backdrop").classList.remove("open"); });
  document.getElementById("drawer-backdrop").addEventListener("click", () => { document.getElementById("member-drawer").classList.remove("open"); document.getElementById("drawer-backdrop").classList.remove("open"); });
  document.getElementById("header-leaderboard-btn").addEventListener("click", () => setActiveView(state.activeView === "leaderboard" ? "survey" : "leaderboard"));
  document.getElementById("back-to-survey-btn").addEventListener("click", () => setActiveView("survey"));
  document.getElementById("submit-answer-btn").addEventListener("click", handleSubmitAnswer);
  document.getElementById("watch-ad-btn").addEventListener("click", handleWatchAd);
  document.getElementById("ask-question-btn").addEventListener("click", handleAskQuestion);
  document.getElementById("refresh-leaderboard-btn").addEventListener("click", loadAllData);
  document.getElementById("export-txt-btn").addEventListener("click", exportTxtToDownloads);
  document.getElementById("leaderboard-export-btn").addEventListener("click", exportTxtToDownloads);
  bootApp();
});
`;