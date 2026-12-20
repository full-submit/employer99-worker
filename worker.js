const RANK_POINTS = [40, 25, 15, 5];
const WEEKLY_TRIES_MAX = 3;
const MAX_DAILY_ADS = 24;
const AD_COOLDOWN_MS = 60 * 60 * 1000; // 1 hour (set AD_COOLDOWN_MINUTES=0 in env for back-to-back)
const BETA_MEMBER_THRESHOLD = 5;
const PRIZE_POOL_MEMBER_THRESHOLD = 15;

const DEFAULT_SPLASH_IMAGE =
  "https://raw.githubusercontent.com/full-submit/employer99.github.io/refs/heads/main/1797590674120.jpg";

const DEFAULT_QUESTION_IMAGE =
  "https://raw.githubusercontent.com/full-submit/employer99.github.io/refs/heads/main/comic-question.jpg";

const DEFAULT_CHANNEL_URL = "https://t.me/whisperchannels";

const SEED_MEMBERS = [
  {
    username: "don_vance",
    photoUrl: "https://t.me/i/userpic/320/don_vance.jpg",
    adsWatched: 12,
    dailyAdsWatched: 0,
    dailyAdDate: "",
    weeklyTries: WEEKLY_TRIES_MAX,
    lastAdAt: 0,
    weekKey: "",
    points: 1820,
    year: 2026,
    calendar: {
      "2026-01": { pts: 140, ads: 2 },
      "2026-02": { pts: 190, ads: 3 },
      "2026-12": { pts: 260, ads: 3 }
    }
  }
];

const MEMORY_MEMBERS = new Map(SEED_MEMBERS.map((m) => [m.username, structuredClone(m)]));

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
    notice: prizePoolActive
      ? "Top Mafia Prize Pool is active."
      : betaActive
        ? `Beta active (${memberCount}/${PRIZE_POOL_MEMBER_THRESHOLD} members). Prize pool coming soon.`
        : `Waiting for members (${memberCount}/${BETA_MEMBER_THRESHOLD} for Beta, ${PRIZE_POOL_MEMBER_THRESHOLD} for Prize Pool).`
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
    await d1.prepare(
      "CREATE TABLE IF NOT EXISTS mafia_store (k TEXT PRIMARY KEY, v TEXT NOT NULL)"
    ).run();
    const row = await d1.prepare("SELECT v FROM mafia_store WHERE k = ?1").bind("members_v1").first();
    if (row && row.v) {
      const parsed = JSON.parse(row.v);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return new Map(parsed.map((m) => [m.username, m]));
      }
    }
    const seeded = Array.from(MEMORY_MEMBERS.values());
    await d1.prepare(
      "INSERT OR REPLACE INTO mafia_store (k, v) VALUES (?1, ?2)"
    ).bind("members_v1", JSON.stringify(seeded)).run();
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
    await d1.prepare(
      "INSERT OR REPLACE INTO mafia_store (k, v) VALUES (?1, ?2)"
    ).bind("members_v1", payload).run();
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
  }
  if (typeof m.dailyAdsWatched !== "number") m.dailyAdsWatched = 0;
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
      adsWatched: m.adsWatched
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

if (typeof window !== "undefined") {
  window.SPLASH_BG_CONFIG = SPLASH_BG_CONFIG;
  window.applySplashBackground = applySplashBackground;
  document.addEventListener("DOMContentLoaded", () => applySplashBackground("splash-screen"));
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
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-cache"
        }
      });
    }

    if (path === "/index.js") {
      return new Response(INDEX_JS, {
        headers: {
          "Content-Type": "application/javascript; charset=utf-8",
          "Cache-Control": "no-cache"
        }
      });
    }

    if (path === "/SplashBackgroundFile.js") {
      return new Response(buildSplashBgJs(), {
        headers: {
          "Content-Type": "application/javascript; charset=utf-8",
          "Cache-Control": "no-cache"
        }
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
        cooldownMs,
        stageStatus,
        dbBinding: env && env.DB ? "DB" : null,
        kvBound,
        d1Bound,
        storageBound: kvBound || d1Bound
      });
    }

    if (path === "/api/splash-image") {
      const repo = (env && env.GITHUB_REPO) || "full-submit/employer99.github.io";
      const branch = (env && env.GITHUB_BRANCH) || "main";
      const imgPath = ((env && env.GITHUB_IMAGE_PATH) || "1797590674120.jpg").replace(/^\/+/, "");
      const token = env && env.GITHUB_TOKEN;

      let upstream;
      if (token) {
        const apiUrl = `https://api.github.com/repos/${repo}/contents/${encodeURI(imgPath)}?ref=${encodeURIComponent(branch)}`;
        upstream = await fetch(apiUrl, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/vnd.github.raw",
            "User-Agent": "employer99-worker"
          }
        });
      } else {
        const rawUrl = `https://raw.githubusercontent.com/${repo}/refs/heads/${branch}/${encodeURI(imgPath)}`;
        upstream = await fetch(rawUrl);
        if (!upstream.ok) {
          upstream = await fetch(DEFAULT_SPLASH_IMAGE);
        }
      }

      if (!upstream.ok) {
        return new Response("Image fetch failed", { status: upstream.status });
      }

      const headers = new Headers();
      headers.set("Content-Type", detectImageMime(imgPath, upstream.headers.get("Content-Type")));
      headers.set("Cache-Control", "public, max-age=300");
      return new Response(upstream.body, { status: 200, headers });
    }

    if (path === "/api/question-image") {
      const targetUrl = (env && env.QUESTION_IMAGE_URL) || DEFAULT_QUESTION_IMAGE;
      let upstream = await fetch(targetUrl);
      if (!upstream.ok) {
        upstream = await fetch(DEFAULT_SPLASH_IMAGE);
      }
      if (!upstream.ok) {
        return new Response("Question image fetch failed", { status: upstream.status });
      }
      const headers = new Headers();
      headers.set("Content-Type", detectImageMime(targetUrl, upstream.headers.get("Content-Type")));
      headers.set("Cache-Control", "public, max-age=300");
      return new Response(upstream.body, { status: 200, headers });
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
        prizePool: stageStatus.prizePoolActive ? ((env && env.PRIZE_POOL) || "$2,500") : "Coming Soon",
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
        "MAFIA'S ONLINE - SYNDICATE EXPORT",
        `Generated: ${new Date().toISOString()}`,
        `Stage: ${stageStatus.stage} (${stageStatus.memberCount} members)`,
        `Notice: ${stageStatus.notice}`,
        `Max Daily Ads: ${maxDailyAds}`,
        `Channel: ${(env && env.CHANNEL_URL) || DEFAULT_CHANNEL_URL}`,
        "",
        "LEADERBOARD",
        ...leaders.map((r, i) => `${i + 1}. @${r.username} - ${r.points} pts (${r.adsWatched} ads)`),
        ""
      ];
      return new Response(lines.join("\n"), {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Content-Disposition": 'attachment; filename="mafias-online-export.txt"',
          "Cache-Control": "no-cache"
        }
      });
    }

    if (path === "/api/ad/reward" && request.method === "GET") {
      const telegramId = (url.searchParams.get("userid") || url.searchParams.get("userId") || "").trim();
      if (!telegramId) {
        return Response.json({ ok: false, error: "Missing userid" }, { status: 400 });
      }
      const membersMap = await loadAllMembers(env);
      const username = `tg_${telegramId}`;
      const member = normalizeMember(membersMap, username, maxTries);
      const nowMs = Date.now();
      const elapsedMs = member.lastAdAt ? nowMs - member.lastAdAt : cooldownMs;

      if (member.dailyAdsWatched < maxDailyAds && (cooldownMs === 0 || elapsedMs >= cooldownMs)) {
        member.lastAdAt = nowMs;
        member.dailyAdsWatched += 1;
        member.adsWatched += 1;
        if (member.weeklyTries < maxTries) {
          member.weeklyTries += 1;
        }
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
        triesLeft: member.weeklyTries,
        maxWeeklyTries: maxTries,
        nextAdAt: member.lastAdAt + cooldownMs
      });
    }

    if (path === "/api/ad/claim" && request.method === "POST") {
      const membersMap = await loadAllMembers(env);
      const username = parseUsername(request.headers.get("X-Telegram-Init-Data"));
      const member = normalizeMember(membersMap, username, maxTries);

      if (member.dailyAdsWatched >= maxDailyAds) {
        return Response.json(
          {
            ok: false,
            error: `Daily ad cap reached (${maxDailyAds}/${maxDailyAds})`,
            dailyAdsWatched: member.dailyAdsWatched,
            maxDailyAds,
            triesLeft: member.weeklyTries,
            maxWeeklyTries: maxTries
          },
          { status: 429 }
        );
      }

      const nowMs = Date.now();
      const elapsedMs = member.lastAdAt ? nowMs - member.lastAdAt : cooldownMs;
      if (cooldownMs > 0 && elapsedMs < cooldownMs) {
        const remainingMs = cooldownMs - elapsedMs;
        return Response.json(
          {
            ok: false,
            error: "Ad cooldown active",
            cooldownRemainingMs: remainingMs,
            nextAdAt: member.lastAdAt + cooldownMs,
            dailyAdsWatched: member.dailyAdsWatched,
            maxDailyAds,
            triesLeft: member.weeklyTries,
            maxWeeklyTries: maxTries
          },
          { status: 429 }
        );
      }

      member.lastAdAt = nowMs;
      member.dailyAdsWatched += 1;
      member.adsWatched += 1;
      if (member.weeklyTries < maxTries) {
        member.weeklyTries += 1;
      }
      const mk = currentMonthKey();
      member.calendar[mk] = member.calendar[mk] || { pts: 0, ads: 0 };
      member.calendar[mk].ads += 1;

      await saveAllMembers(env, membersMap);
      return Response.json({
        ok: true,
        dailyAdsWatched: member.dailyAdsWatched,
        maxDailyAds,
        triesLeft: member.weeklyTries,
        maxWeeklyTries: maxTries,
        adsWatched: member.adsWatched,
        lastAdAt: member.lastAdAt,
        cooldownRemainingMs: cooldownMs,
        nextAdAt: member.lastAdAt + cooldownMs
      });
    }

    if (path === "/api/survey/submit" && request.method === "POST") {
      const membersMap = await loadAllMembers(env);
      const username = parseUsername(request.headers.get("X-Telegram-Init-Data"));
      const member = normalizeMember(membersMap, username, maxTries);

      if (member.weeklyTries <= 0) {
        return Response.json(
          { ok: false, error: "No weekly tries left; watch an ad", triesLeft: 0, maxWeeklyTries: maxTries },
          { status: 403 }
        );
      }

      const body = await request.json().catch(() => ({}));
      const answers = Array.isArray(body.answers) ? body.answers : [];
      const rankedPoints = answers.reduce((sum, a) => {
        const idx = Number(a && a.replyIdx);
        return sum + (Number.isInteger(idx) && RANK_POINTS[idx] !== undefined ? RANK_POINTS[idx] : 0);
      }, 0);

      member.weeklyTries -= 1;
      member.points += rankedPoints;
      const mk = currentMonthKey();
      member.calendar[mk] = member.calendar[mk] || { pts: 0, ads: 0 };
      member.calendar[mk].pts += rankedPoints;

      await saveAllMembers(env, membersMap);
      return Response.json({
        ok: true,
        points: rankedPoints,
        totalPoints: member.points,
        triesLeft: member.weeklyTries,
        maxWeeklyTries: maxTries,
        leaders: buildLeaders(membersMap)
      });
    }

    return new Response("Not found", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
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
    button, a, input[type="checkbox"], label.option-item { -webkit-user-select:auto; user-select:auto; }
    a.btn, button.btn, .menu-btn { text-decoration:none; display:inline-flex; align-items:center; justify-content:center; gap:5px; }
    #splash-screen { position:fixed; inset:0; z-index:9999; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:24px; text-align:center; background-color:#0b1936; transition:opacity 0.45s ease, visibility 0.45s ease; }
    #splash-screen.splash-hidden { opacity:0; visibility:hidden; pointer-events:none; }
    .typewriter-text { margin:0; font-size:28px; font-weight:800; color:var(--accent); min-height:38px; border-right:2px solid var(--accent); padding-right:5px; white-space:nowrap; }
    #splash-status { margin:10px 0 0; font-size:13px; color:#e2e8f0; }
    #browser-telegram-notice { display:none; margin-top:14px; max-width:340px; line-height:1.45; color:#e2e8f0; font-size:13px; }
    #app-root { display:none; height:100dvh; flex-direction:column; overflow:hidden; }
    .top-header { flex-shrink:0; display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 12px; background:rgba(16,24,39,0.96); border-bottom:1px solid var(--border); }
    .header-actions { display:flex; align-items:center; gap:6px; flex-wrap:nowrap; }
    .menu-btn, .btn { background:var(--card); color:var(--text); border:1px solid var(--border); border-radius:9px; padding:7px 9px; font-size:12px; font-weight:600; cursor:pointer; white-space:nowrap; }
    .btn.active-tab { border-color:var(--accent); color:var(--accent); }
    .btn:disabled { opacity:0.6; cursor:not-allowed; }
    .btn-gold { background:var(--accent); color:#090d16; border:none; }
    .prize-pool { text-align:right; line-height:1.15; flex-shrink:0; }
    .prize-pool span { display:block; font-size:9px; color:var(--muted); text-transform:uppercase; letter-spacing:0.05em; }
    .prize-pool strong { font-size:13px; color:var(--accent); }
    .container { flex:1; min-height:0; width:100%; max-width:680px; margin:0 auto; padding:6px 10px 8px; display:flex; flex-direction:column; gap:6px; overflow:hidden; }
    .stage-banner { flex-shrink:0; padding:5px 10px; border-radius:10px; background:var(--panel); border:1px solid rgba(212,175,55,0.35); color:var(--text); font-size:11px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; text-align:center; }
    .action-bar-row { flex-shrink:0; display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:nowrap; padding:6px 8px; border-radius:10px; background:var(--panel); border:1px solid var(--border); }
    .action-bar-row > * { flex:1 1 0; min-width:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; font-size:11px; text-align:center; }
    .stat-pill { color:var(--text); font-weight:600; padding:6px 4px; background:var(--card); border:1px solid var(--border); border-radius:9px; }
    .channel-inline-link { display:inline-flex; align-items:center; justify-content:center; gap:4px; padding:6px 6px; border-radius:9px; background:rgba(212,175,55,0.14); border:1px solid rgba(212,175,55,0.4); color:var(--text); font-weight:600; text-decoration:none; }
    .channel-inline-thumb { width:15px; height:15px; border-radius:50%; object-fit:cover; flex-shrink:0; }
    .score-strip { flex-shrink:0; display:flex; justify-content:space-between; align-items:center; padding:2px 8px; font-size:12px; color:var(--muted); }
    .score-strip strong { color:var(--accent); }
    .survey-card { flex:1; min-height:0; display:flex; flex-direction:column; gap:6px; background:var(--panel); border:1px solid var(--border); border-radius:14px; padding:10px; overflow:hidden; opacity:1; transform:translateY(0); transition:opacity 0.25s ease, transform 0.25s ease; }
    .survey-card.fade-out { opacity:0; transform:translateY(-6px); }
    #question-text { flex-shrink:0; margin:0; font-size:14px; line-height:1.25; }
    #options-list { flex-shrink:0; display:flex; flex-direction:column; gap:5px; }
    .option-item { display:flex; align-items:center; gap:8px; padding:6px 9px; margin:0; border-radius:9px; background:var(--card); border:1px solid var(--border); cursor:pointer; font-size:12px; line-height:1.2; }
    .option-item input[type="checkbox"] { width:15px; height:15px; flex-shrink:0; accent-color:var(--accent); }
    .submit-row { flex-shrink:0; display:flex; justify-content:flex-end; }
    .comic-panel-wrap { flex:1; min-height:0; display:flex; align-items:center; justify-content:center; border:2.5px solid #111827; border-radius:9px; background:#f5efe1; box-shadow:3px 3px 0 #111827; overflow:hidden; padding:3px; }
    .comic-panel-img { width:100%; height:100%; object-fit:cover; object-position:center top; border-radius:5px; display:block; pointer-events:none; -webkit-user-select:none; user-select:none; }
    #leaderboard-list { flex:1; overflow-y:auto; padding-right:2px; }
    .leader-row { display:flex; justify-content:space-between; align-items:center; padding:9px 11px; margin-bottom:6px; border-radius:10px; background:var(--card); border:1px solid var(--border); font-size:13px; }
    .drawer-backdrop { position:fixed; inset:0; background:rgba(0,0,0,0.6); z-index:60; display:none; }
    .drawer-backdrop.open { display:block; }
    .member-drawer { position:fixed; top:0; left:0; bottom:0; width:min(84vw,320px); background:var(--panel); border-right:1px solid var(--border); z-index:70; padding:14px; overflow-y:auto; transform:translateX(-100%); transition:transform 0.22s ease; }
    .member-drawer.open { transform:translateX(0); }
    .member-card { display:flex; align-items:center; gap:10px; padding:9px; margin-bottom:8px; border-radius:12px; background:var(--card); border:1px solid var(--border); cursor:pointer; }
    .member-avatar { width:46px; height:46px; border-radius:12px; object-fit:cover; background:#24344d; flex-shrink:0; }
    .modal { position:fixed; inset:0; z-index:90; display:none; align-items:center; justify-content:center; padding:16px; background:rgba(0,0,0,0.72); }
    .modal.open { display:flex; }
    .modal-box { width:100%; max-width:480px; max-height:80vh; overflow-y:auto; background:var(--panel); border:1px solid var(--border); border-radius:14px; padding:16px; }
    .calendar-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; margin-top:10px; }
    .month-cell { padding:8px 10px; border-radius:10px; background:var(--card); border:1px solid var(--border); font-size:12px; }
  </style>
</head>
<body>
  <div id="splash-screen">
    <h1 id="splash-typewriter" class="typewriter-text"></h1>
    <p id="splash-status">Loading syndicate briefing...</p>
    <p id="browser-telegram-notice"></p>
  </div>
  <div id="edge-swipe-zone" style="position:fixed;top:0;left:0;bottom:0;width:20px;z-index:35;"></div>
  <div id="drawer-backdrop" class="drawer-backdrop"></div>
  <aside id="member-drawer" class="member-drawer" aria-label="Mafia Members">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
      <h2 style="margin:0;font-size:16px;">Syndicate Members</h2>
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
        <span>Prize Pool</span>
        <strong id="prize-pool-amount">Coming Soon</strong>
      </div>
    </header>
    <main class="container">
      <div id="stage-notice-banner" class="stage-banner">Loading stage status...</div>
      <div class="action-bar-row">
        <div class="stat-pill">Tries: <span id="tries-left">3</span>/<span id="tries-max">3</span></div>
        <button id="watch-ad-btn" class="btn btn-gold" type="button">Watch Ad (0/24)</button>
        <a id="whisper-channel-link" class="channel-inline-link" href="https://t.me/whisperchannels" target="_blank" rel="noopener noreferrer">
          <img id="whisper-channel-img" class="channel-inline-thumb" src="/api/splash-image" alt="Whisper" />
          <span>Channel</span>
        </a>
      </div>
      <div class="score-strip">
        <span id="question-counter">Question 1 of 30</span>
        <span>Score: <strong id="session-points">0</strong> pts</span>
      </div>
      <section id="survey-view" class="survey-card">
        <h2 id="question-text"></h2>
        <form id="options-list"></form>
        <div class="submit-row">
          <button id="submit-answer-btn" class="btn btn-gold" style="width:100%;padding:8px;">Submit &amp; Next</button>
        </div>
        <div class="comic-panel-wrap">
          <img id="question-comic-img" class="comic-panel-img" src="/api/question-image" alt="Mafia's Online Comic Scene" draggable="false" />
        </div>
      </section>
      <section id="leaderboard-view" class="survey-card" style="display:none;">
        <h2 style="margin:0 0 4px;font-size:16px;">Top Mafia Leaderboard</h2>
        <p id="final-summary" style="margin:0 0 8px;color:var(--muted);font-size:12px;">Live syndicate rankings.</p>
        <div id="leaderboard-list"></div>
        <div style="margin-top:8px;display:flex;gap:6px;">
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
        <h3 id="calendar-title" style="margin:0;font-size:15px;">Member Calendar</h3>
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
const SPLASH_PHRASES = [
  "Mafia's Online",
  "Мафия Онлайн",
  "Mafia's Online",
  "Mafia Online",
  "Mafia's Online",
  "Μαφία Online",
  "Mafia's Online"
];
const MAFIA_SURVEY = [
  { q: "Rival crews test our docks every single midnight", opts: ["Deploy silent snipers across every pier before dawn", "Negotiate a temporary truce with dock union bosses", "Send rookie runners to count their incoming crates", "Ignore the noise and lock the warehouse gates"] },
  { q: "A trusted captain hides cash inside ledger books", opts: ["Audit every account quietly before confronting him alone", "Freeze his family accounts and seize his cars", "Ask another lieutenant to copy his missing pages", "Wait until the monthly payroll meeting to ask"] },
  { q: "Federal agents wiretap our downtown social club phone", opts: ["Burn the burner lines and relocate leadership immediately", "Feed false rumors about shipments to mislead them", "Keep talking normally so suspicion stays low tonight", "Shut down the club for a full week"] },
  { q: "Smuggled weapons sit delayed at the northern border", opts: ["Bribe customs clerks to clear crates before sunset", "Reroute trucks through mountain logging trails tonight", "Send couriers ahead to pay off local police", "Leave the shipment parked until fog clears"] },
  { q: "A street enforcer extorts shops outside our territory", opts: ["Summon him tonight and reclaim every stolen coin", "Fine his crew double and demote their leader", "Warn the shopkeepers not to call detectives", "Let him finish collecting before we respond"] },
  { q: "Casino vault cameras glitch during high stakes poker", opts: ["Cut power completely and inspect servers with specialists", "Escort whales out quietly before rumors start spreading", "Review backup tape with trusted floor managers now", "Blame dealer mistakes and comp everyone free drinks"] },
  { q: "An informant offers names for a safe passage", opts: ["Verify every claim independently before trusting his word", "Lock him inside until raids confirm his story", "Pay half now and promise the rest later", "Refuse contact and cut off the middleman"] },
  { q: "Mayor demands higher tribute before approving zoning permits", opts: ["Deliver clean donations through vetted legal counsel today", "Pressure council allies to stall his next bill", "Offer a smaller payment and delay construction plans", "Publicly criticize his campaign inside local newspapers"] },
  { q: "Two underbosses argue openly over shipping lane profits", opts: ["Call a closed sitdown and divide routes fairly", "Take direct control of lanes until peace returns", "Assign an elder consigliere to mediate both sides", "Let them settle margins on their own terms"] },
  { q: "Counterfeit bills flood our neighborhood poker tables tonight", opts: ["Pull all chips immediately and trace the printer", "Refund loyal players and ban suspicious guests quietly", "Have security check ultraviolet lamps every single hand", "Close tables early and blame bad luck"] },
  { q: "A rival don invites peace talks at harbor", opts: ["Bring armed perimeter guards and armored boats ready", "Send our consigliere first to test his sincerity", "Accept terms only if hostages return safely first", "Decline politely and reinforce every safe house"] },
  { q: "District prosecutor subpoenas our nightclub accounting records", opts: ["Hand over compliant filings prepared by senior lawyers", "Shred duplicates only where legally permitted by counsel", "Move cash reserves into offshore holding shells today", "Delay testimony using every available court motion"] },
  { q: "Courier vanishes carrying encrypted keys for syndicate vaults", opts: ["Rotate vault codes immediately and sweep last routes", "Track his last phone ping with street informants", "Alert allied crews to watch train stations closely", "Wait twenty four hours before changing any locks"] },
  { q: "Dockworkers strike right before our biggest luxury drop", opts: ["Pay hazard bonuses to clear priority containers fast", "Shift unloaders to neighboring private piers tonight", "Promise back pay once shipment clears customs", "Hold cargo on ships until union talks end"] },
  { q: "Young soldier posts flex photos near stolen cars", opts: ["Confiscate his phone and assign grunt cleanup duty", "Delete posts immediately and suspend his street cut", "Lecture him privately about operational security rules", "Reassign him away from high value targets"] },
  { q: "Corrupt detective leaks raid times for crooked price", opts: ["Buy the schedule and evacuate stash houses early", "Test his loyalty with fake warehouse coordinates first", "Pay double only after raids fail to materialize", "Sever ties and burn every contact slip"] },
  { q: "Hotel manager refuses rooms for our outcast guests", opts: ["Book the adjacent tower and tip concierge generously", "Switch meetings to private yachts offshore tonight", "Have associates leave polite complaints with corporate", "Cancel the trip and meet next month"] },
  { q: "Fuel prices spike across all armored transport routes", opts: ["Consolidate convoys and contract bulk refinery tankers", "Cut nonessential patrols until margins stabilize again", "Negotiate fuel vouchers with highway truck stops", "Raise delivery fees on low tier clients"] },
  { q: "Unknown hacker drains a small crypto escrow wallet", opts: ["Trace blockchain hops and freeze exchange cashouts", "Rotate signing keys across every syndicate treasury account", "Hire forensic analysts to patch exposed endpoints", "Write off the loss and stay quiet"] },
  { q: "Old ally asks asylum after betraying eastern bosses", opts: ["Verify his value before granting any sanctuary", "Keep him under watch far from core leadership", "Refuse shelter so eastern bosses stay calm", "Trade his location for debt forgiveness"] },
  { q: "Press publishes photos linking councilors to dinners", opts: ["Release calm statements framing charity gala attendance", "Flood feeds with counter stories from civic groups", "Pause public appearances until headlines cool down", "Deny everything without offering any explanation"] },
  { q: "Armored truck breaks down on highway bridge ramp", opts: ["Dispatch recovery crew with blockers within minutes", "Transfer cargo to vans under heavy escort", "Call tow dispatch using cover business names", "Guard perimeter until mechanics finish repairs"] },
  { q: "A lieutenant demands seat on commission right now", opts: ["Test his loyalty with one high risk assignment", "Grant advisory voice first before full vote", "Remind him promotions require years of service", "Reject his demand sharply in front of others"] },
  { q: "Export broker raises fees right before holiday rush", opts: ["Bypass broker using direct freight forwarders today", "Counter with volume guarantees across next quarter", "Split shipments across two smaller regional ports", "Accept increase to protect delivery deadlines"] },
  { q: "Suspicious van idles outside our bakery front door", opts: ["Photograph plates calmly and walk inside without panic", "Send scouts around block to check tailing cars", "Rotate shifts early and lock rear alleys", "Ignore vehicle unless someone steps out armed"] },
  { q: "Club DJ starts fight with visiting boxing champion", opts: ["Escort both outside quickly and settle tabs privately", "Comp fighter drinks and apologize for staff behavior", "Fire DJ immediately to protect venue reputation", "Let bouncers break it up without cameras"] },
  { q: "Treasury reserves sit idle inside low yield banks", opts: ["Move liquidity into short bills and gold bars", "Spread balances across insured regional institutions now", "Fund vetted local ventures with strict collateral", "Keep reserves untouched until interest rates shift"] },
  { q: "Witness recants statement right before grand jury vote", opts: ["Keep distance and let defense counsel handle filings", "Verify no family member made unauthorized contact", "Celebrate quietly while avoiding courthouse photo ops", "Assume prosecutors will still push indictment"] },
  { q: "Winter storm blocks mountain passes for two weeks", opts: ["Stock regional depots early and pause long hauls", "Shift distribution to coastal rail lines instead", "Offer discounts to buyers accepting delayed dates", "Wait out weather before scheduling next drop"] },
  { q: "Final succession vote arrives with tied family houses", opts: ["Call unanimous council oath honoring legacy rules", "Split operational spheres evenly under one banner", "Appoint neutral elder as temporary acting boss", "Hold revote after cooling off period ends"] }
];
const state = {
  index:0, points:0, triesLeft:3, maxTries:3, dailyAdsWatched:0, maxDailyAds:24, nextAdAt:0, answers:[],
  year:new Date().getFullYear(), members:[], user:null, adsgramDebug:false,
  channelUrl:"https://t.me/whisperchannels",
  prizePool:"$2,500", activeView:"survey",
  stageStatus:{ memberCount:0, betaThreshold:5, prizePoolThreshold:15, betaActive:false, prizePoolActive:false, stage:"pre-beta", notice:"Loading syndicate status..." }
};
let adsgramController = null;
function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }
async function runSplashTypewriter() {
  const el = document.getElementById("splash-typewriter");
  if (!el) return;
  for (let i = 0; i < SPLASH_PHRASES.length; i++) {
    const word = SPLASH_PHRASES[i];
    el.textContent = "";
    for (let c = 1; c <= word.length; c++) {
      el.textContent = word.slice(0, c);
      await sleep(55);
    }
    await sleep(300);
    if (i < SPLASH_PHRASES.length - 1) {
      for (let c = word.length - 1; c >= 0; c--) {
        el.textContent = word.slice(0, c);
        await sleep(30);
      }
      await sleep(90);
    }
  }
}
function enforceButtonsAndLinksOnly() {
  const allowSelector = "button, a, input[type='checkbox'], label.option-item";
  const blockCopy = (e) => {
    if (e.target && e.target.closest && e.target.closest(allowSelector)) return;
    e.preventDefault();
  };
  document.addEventListener("copy", blockCopy);
  document.addEventListener("cut", blockCopy);
  document.addEventListener("contextmenu", blockCopy);
  document.addEventListener("selectstart", blockCopy);
}
function exportTxtToDownloads() {
  const lines = [
    "MAFIA'S ONLINE - SYNDICATE EXPORT",
    \`Exported: \${new Date().toISOString()}\`,
    \`User: \${(state.user && state.user.username) || "capo_guest"}\`,
    \`Stage: \${state.stageStatus.stage} (\${state.members.length} members)\`,
    \`Weekly Tries: \${state.triesLeft}/\${state.maxTries}\`,
    \`Daily Ads: \${state.dailyAdsWatched}/\${state.maxDailyAds}\`,
    \`Session Score: \${state.points} pts\`,
    \`Channel: \${state.channelUrl}\`,
    "",
    "MEMBERS",
    ...state.members.map((m, i) => \`\${i + 1}. @\${m.username} - \${m.points} pts (\${m.adsWatched} ads)\`)
  ];
  const blob = new Blob([lines.join("\\n")], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "mafias-online-export.txt";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function isInsideTelegram() { const tg = window.Telegram && window.Telegram.WebApp; return Boolean(tg && ((tg.initData && tg.initData.length > 0) || (tg.initDataUnsafe && tg.initDataUnsafe.user))); }
function getInitData() { return (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData) || ""; }
function cooldownStorageKey() {
  const uname = (state.user && state.user.username) || "guest";
  return \`mafia_ad_next_\${uname}\`;
}
function dailyAdStorageKey() {
  const uname = (state.user && state.user.username) || "guest";
  const today = new Date().toISOString().slice(0, 10);
  return \`mafia_daily_ads_\${uname}_\${today}\`;
}
function getLocalDailyAds() { return Number(localStorage.getItem(dailyAdStorageKey()) || 0); }
function setLocalDailyAds(count) { localStorage.setItem(dailyAdStorageKey(), String(count)); }
function formatCooldown(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return \`\${String(h).padStart(2, "0")}:\${String(m).padStart(2, "0")}:\${String(s).padStart(2, "0")}\`;
}
function setActiveView(view) {
  state.activeView = view === "leaderboard" ? "leaderboard" : "survey";
  const surveyEl = document.getElementById("survey-view");
  const leaderEl = document.getElementById("leaderboard-view");
  const headerBtn = document.getElementById("header-leaderboard-btn");
  if (surveyEl) surveyEl.style.display = state.activeView === "survey" ? "flex" : "none";
  if (leaderEl) leaderEl.style.display = state.activeView === "leaderboard" ? "flex" : "none";
  if (headerBtn) {
    headerBtn.classList.toggle("active-tab", state.activeView === "leaderboard");
    headerBtn.textContent = state.activeView === "leaderboard" ? "📝 Survey" : "🏆 Board";
  }
  if (state.activeView === "leaderboard") loadMembersAndLeaderboard();
}
function syncAdButtonState() {
  const btn = document.getElementById("watch-ad-btn");
  if (!btn) return;
  const savedNext = Number(localStorage.getItem(cooldownStorageKey()) || 0);
  if (savedNext > state.nextAdAt) state.nextAdAt = savedNext;
  const localCount = getLocalDailyAds();
  const watched = Math.max(state.dailyAdsWatched || 0, localCount);
  state.dailyAdsWatched = watched;
  if (watched >= state.maxDailyAds) {
    btn.disabled = true;
    btn.textContent = \`Cap (\${watched}/\${state.maxDailyAds})\`;
    return;
  }
  const remainingMs = Math.max(0, state.nextAdAt - Date.now());
  if (remainingMs > 0) {
    btn.disabled = true;
    btn.textContent = formatCooldown(remainingMs);
    return;
  }
  btn.disabled = false;
  btn.textContent = \`Watch Ad (\${watched}/\${state.maxDailyAds})\`;
}
function applyStageNotices() {
  const count = state.members.length || state.stageStatus.memberCount || 0;
  const isDebug = Boolean(state.adsgramDebug);
  const betaActive = isDebug || count >= 5;
  const prizePoolActive = isDebug || count >= 15;
  const stageLabel = prizePoolActive ? "LIVE" : betaActive ? "BETA" : "ONBOARDING";
  const poolEl = document.getElementById("prize-pool-amount");
  if (poolEl) poolEl.textContent = prizePoolActive ? (state.prizePool || "$2,500") : "Coming Soon";
  const banner = document.getElementById("stage-notice-banner");
  if (banner) {
    banner.textContent = prizePoolActive
      ? \`[\${stageLabel}] Prize Pool Active (\${count} members)\`
      : betaActive
        ? \`[\${stageLabel}] \${count}/15 members — Prize Pool Coming Soon\`
        : \`[\${stageLabel}] \${count}/5 Beta • \${count}/15 Prize Pool\`;
  }
  const splashStatus = document.getElementById("splash-status");
  if (splashStatus) {
    splashStatus.textContent = prizePoolActive
      ? "Syndicate LIVE — Prize Pool active."
      : betaActive
        ? \`Syndicate BETA (\${count}/15) — Prize Pool coming soon.\`
        : \`Onboarding (\${count}/5 Beta • \${count}/15 Prize Pool).\`;
  }
  const channelLink = document.getElementById("whisper-channel-link");
  if (channelLink && state.channelUrl) channelLink.href = state.channelUrl;
}
function getAdsgramController(blockId, debug = false) {
  if (!blockId || !window.Adsgram || typeof window.Adsgram.init !== "function") return null;
  if (!adsgramController) adsgramController = window.Adsgram.init({ blockId: String(blockId), debug: Boolean(debug), debugConsole: Boolean(debug) });
  return adsgramController;
}
function renderQuestion() {
  const item = MAFIA_SURVEY[state.index];
  document.getElementById("question-counter").textContent = \`Question \${state.index + 1} of \${MAFIA_SURVEY.length}\`;
  document.getElementById("question-text").textContent = item.q;
  const list = document.getElementById("options-list"); list.innerHTML = "";
  item.opts.forEach((opt, i) => {
    const label = document.createElement("label"); label.className = "option-item";
    label.innerHTML = \`<input type="checkbox" name="reply" value="\${i}" /><span>\${opt}</span>\`;
    const cb = label.querySelector("input");
    cb.addEventListener("change", () => list.querySelectorAll("input[type='checkbox']").forEach((el) => { if (el !== cb) el.checked = false; }));
    list.appendChild(label);
  });
  const comicImg = document.getElementById("question-comic-img");
  if (comicImg) {
    comicImg.src = item.image || DEFAULT_COMIC_IMG;
    comicImg.onerror = () => {
      comicImg.onerror = null;
      comicImg.src = DEFAULT_COMIC_IMG;
    };
  }
  document.getElementById("submit-answer-btn").textContent = state.index === MAFIA_SURVEY.length - 1 ? "Finish & Rank" : "Submit & Next";
}
function fadeToNext(cb) { const card = document.getElementById("survey-view"); card.classList.add("fade-out"); setTimeout(() => { cb(); card.classList.remove("fade-out"); }, 260); }
async function loadMembersAndLeaderboard() {
  try {
    const [cfgRes, mRes, lRes] = await Promise.all([fetch("/api/config"), fetch("/api/members"), fetch("/api/leaderboard")]);
    if (cfgRes.ok) {
      const cfg = await cfgRes.json();
      state.adsgramDebug = Boolean(cfg.adsgramDebug);
      if (typeof cfg.maxDailyAds === "number") state.maxDailyAds = cfg.maxDailyAds;
      if (cfg.channelUrl) state.channelUrl = cfg.channelUrl;
      if (cfg.stageStatus) state.stageStatus = cfg.stageStatus;
    }
    if (mRes.ok) {
      const mData = await mRes.json();
      state.members = mData.members || [];
      if (mData.maxWeeklyTries) state.maxTries = mData.maxWeeklyTries;
      if (typeof mData.maxDailyAds === "number") state.maxDailyAds = mData.maxDailyAds;
      if (mData.stageStatus) state.stageStatus = mData.stageStatus;
      renderMembersDrawer();
    }
    if (lRes.ok) {
      const lData = await lRes.json();
      if (lData.prizePool && lData.prizePool !== "Coming Soon") state.prizePool = lData.prizePool;
      if (lData.maxWeeklyTries) state.maxTries = lData.maxWeeklyTries;
      if (typeof lData.maxDailyAds === "number") state.maxDailyAds = lData.maxDailyAds;
      if (lData.stageStatus) state.stageStatus = lData.stageStatus;
      renderLeaderboard(lData.leaders || []);
    }
    document.getElementById("tries-max").textContent = String(state.maxTries);
    applyStageNotices();
    syncAdButtonState();
  } catch (e) { console.error("Sync error:", e); }
}
function renderMembersDrawer() {
  const container = document.getElementById("member-list"); container.innerHTML = "";
  state.members.forEach((m) => {
    const card = document.createElement("div"); card.className = "member-card";
    card.innerHTML = \`<img class="member-avatar" src="\${m.photoUrl || ""}" alt="\${m.username}" onerror="this.style.background='#2b3d5c'" /><div><div style="font-weight:700;font-size:13px;">@\${m.username}</div><div style="font-size:11px;color:var(--muted);">Ads watched: \${m.adsWatched}</div></div>\`;
    card.addEventListener("click", () => openMemberCalendar(m)); container.appendChild(card);
  });
}
function openMemberCalendar(member) {
  const year = member.year || state.year;
  document.getElementById("calendar-title").textContent = \`@\${member.username} — \${year} Calendar\`;
  const grid = document.getElementById("calendar-grid"); grid.innerHTML = "";
  const cal = member.calendar || {};
  MONTHS.forEach((monthName, idx) => {
    const key = \`\${year}-\${String(idx + 1).padStart(2, "0")}\`;
    const entry = cal[key] || { pts: 0, ads: 0 };
    const cell = document.createElement("div"); cell.className = "month-cell";
    cell.innerHTML = \`<div style="font-weight:700;color:var(--accent);">\${monthName}</div><div>pts +\${entry.pts}</div><div>ads \${entry.ads}</div>\`;
    grid.appendChild(cell);
  });
  document.getElementById("calendar-modal").classList.add("open");
}
function renderLeaderboard(leaders) {
  const list = document.getElementById("leaderboard-list"); list.innerHTML = "";
  leaders.forEach((row, i) => { const el = document.createElement("div"); el.className = "leader-row"; el.innerHTML = \`<div><strong>#\${i + 1}</strong> @\${row.username}</div><div><strong>\${row.points}</strong> pts</div>\`; list.appendChild(el); });
}
function setDrawerOpen(open) { document.getElementById("member-drawer").classList.toggle("open", open); document.getElementById("drawer-backdrop").classList.toggle("open", open); }
function initSwipeDrawer() {
  let startX = 0, tracking = false;
  document.addEventListener("touchstart", (e) => { const x = e.touches[0].clientX; const open = document.getElementById("member-drawer").classList.contains("open"); if (x <= 24 || open) { startX = x; tracking = true; } }, { passive: true });
  document.addEventListener("touchend", (e) => { if (!tracking) return; const delta = e.changedTouches[0].clientX - startX; if (delta > 60) setDrawerOpen(true); if (delta < -60) setDrawerOpen(false); tracking = false; }, { passive: true });
}
async function handleSubmitAnswer() {
  const checked = document.querySelector("#options-list input[type='checkbox']:checked");
  if (!checked) return;
  const replyIdx = Number(checked.value); const pts = RANK_POINTS[replyIdx] ?? 0;
  state.points += pts; state.answers.push({ qIndex: state.index, replyIdx, pts });
  document.getElementById("session-points").textContent = String(state.points);
  if (state.index < MAFIA_SURVEY.length - 1) { fadeToNext(() => { state.index += 1; renderQuestion(); }); return; }
  const res = await fetch("/api/survey/submit", { method: "POST", headers: { "Content-Type": "application/json", "X-Telegram-Init-Data": getInitData() }, body: JSON.stringify({ answers: state.answers, points: state.points }) });
  const data = await res.json().catch(() => ({}));
  if (typeof data.triesLeft === "number") { state.triesLeft = data.triesLeft; document.getElementById("tries-left").textContent = String(state.triesLeft); }
  syncAdButtonState();
  fadeToNext(() => {
    document.getElementById("final-summary").textContent = \`Done! Scored \${data.points ?? state.points} pts. Tries left: \${state.triesLeft}/\${state.maxTries}.\`;
    if (data.leaders) renderLeaderboard(data.leaders);
    setActiveView("leaderboard");
  });
}
async function handleWatchAd() {
  syncAdButtonState();
  const btn = document.getElementById("watch-ad-btn");
  if (!btn || btn.disabled) return;
  btn.disabled = true;
  try {
    const cfgRes = await fetch("/api/config").catch(() => null);
    const cfg = cfgRes && cfgRes.ok ? await cfgRes.json().catch(() => ({})) : {};
    const controller = getAdsgramController(cfg.adsgramBlockId, cfg.adsgramDebug);
    if (!controller) return;
    await controller.show();
    const res = await fetch("/api/ad/claim", { method: "POST", headers: { "X-Telegram-Init-Data": getInitData() } });
    const data = await res.json().catch(() => ({}));
    if (res.status === 429) {
      if (typeof data.dailyAdsWatched === "number") {
        state.dailyAdsWatched = data.dailyAdsWatched;
        setLocalDailyAds(data.dailyAdsWatched);
      }
      if (typeof data.nextAdAt === "number") {
        state.nextAdAt = data.nextAdAt;
        localStorage.setItem(cooldownStorageKey(), String(data.nextAdAt));
      }
    } else if (res.ok) {
      const updated = typeof data.dailyAdsWatched === "number" ? data.dailyAdsWatched : getLocalDailyAds() + 1;
      state.dailyAdsWatched = updated;
      setLocalDailyAds(updated);
      if (typeof data.triesLeft === "number") {
        state.triesLeft = data.triesLeft;
        document.getElementById("tries-left").textContent = String(state.triesLeft);
      }
      if (typeof data.nextAdAt === "number") {
        state.nextAdAt = data.nextAdAt;
        localStorage.setItem(cooldownStorageKey(), String(data.nextAdAt));
      }
      await loadMembersAndLeaderboard();
    }
  } catch (err) {
    console.warn("AdsGram ad skipped or inactive:", err);
  } finally {
    syncAdButtonState();
  }
}
async function bootApp() {
  enforceButtonsAndLinksOnly();
  const splash = document.getElementById("splash-screen"), notice = document.getElementById("browser-telegram-notice"), appRoot = document.getElementById("app-root");
  if (!isInsideTelegram()) {
    await runSplashTypewriter();
    if (notice) { notice.style.display = "block"; notice.textContent = "Mafia's Online only runs inside Telegram. Open this mini app in Telegram to enter."; }
    return;
  }
  const tg = window.Telegram.WebApp; tg.ready(); tg.expand(); state.user = tg.initDataUnsafe?.user || null;
  await Promise.all([loadMembersAndLeaderboard(), runSplashTypewriter()]);
  await sleep(200);
  renderQuestion();
  initSwipeDrawer();
  syncAdButtonState();
  setInterval(syncAdButtonState, 1000);
  setActiveView("survey");
  appRoot.style.display = "flex";
  if (splash) splash.classList.add("splash-hidden");
}
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("open-drawer-btn").addEventListener("click", () => setDrawerOpen(true));
  document.getElementById("close-drawer-btn").addEventListener("click", () => setDrawerOpen(false));
  document.getElementById("drawer-backdrop").addEventListener("click", () => setDrawerOpen(false));
  document.getElementById("header-leaderboard-btn").addEventListener("click", () => setActiveView(state.activeView === "leaderboard" ? "survey" : "leaderboard"));
  document.getElementById("back-to-survey-btn").addEventListener("click", () => setActiveView("survey"));
  document.getElementById("close-calendar-btn").addEventListener("click", () => document.getElementById("calendar-modal").classList.remove("open"));
  document.getElementById("submit-answer-btn").addEventListener("click", handleSubmitAnswer);
  document.getElementById("watch-ad-btn").addEventListener("click", handleWatchAd);
  document.getElementById("refresh-leaderboard-btn").addEventListener("click", loadMembersAndLeaderboard);
  document.getElementById("export-txt-btn").addEventListener("click", exportTxtToDownloads);
  document.getElementById("leaderboard-export-btn").addEventListener("click", exportTxtToDownloads);
  bootApp();
});
`;