const RANK_POINTS = [40, 25, 15, 5];

// Seeded in-memory fallback; pair with Cloudflare KV / D1 in production for multi-isolate persistence
const MEMBERS = new Map([
  [
    "don_vance",
    {
      username: "don_vance",
      photoUrl: "https://t.me/i/userpic/320/don_vance.jpg",
      adsWatched: 12,
      weeklyTries: 3,
      weekKey: "",
      points: 1820,
      year: 2026,
      calendar: {
        "2026-01": { pts: 140, ads: 2 },
        "2026-02": { pts: 190, ads: 3 },
        "2026-12": { pts: 260, ads: 3 }
      }
    }
  ]
]);

function currentWeekKey() {
  const now = new Date();
  const oneJan = new Date(now.getFullYear(), 0, 1);
  const week = Math.ceil((((now - oneJan) / 86400000) + oneJan.getDay() + 1) / 7);
  return `${now.getFullYear()}-W${week}`;
}

function currentMonthKey(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function getOrCreateMember(initDataHeader) {
  let username = "capo_guest";
  try {
    const params = new URLSearchParams(initDataHeader || "");
    const rawUser = params.get("user");
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      if (parsed.username) username = parsed.username;
    }
  } catch (_) {}

  const wk = currentWeekKey();
  const now = new Date();
  const yr = now.getFullYear();

  if (!MEMBERS.has(username)) {
    MEMBERS.set(username, {
      username,
      photoUrl: `https://t.me/i/userpic/320/${encodeURIComponent(username)}.jpg`,
      adsWatched: 0,
      weeklyTries: 3,
      weekKey: wk,
      points: 0,
      year: yr,
      calendar: {}
    });
  }

  const m = MEMBERS.get(username);
  if (m.weekKey !== wk) {
    m.weekKey = wk;
    m.weeklyTries = 3;
  }
  if (m.year !== yr) {
    m.year = yr; // Rolls cleanly into new year calendar keys
  }
  return m;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/" || url.pathname === "/index.html") {
      return new Response(HTML_PAGE, {
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" }
      });
    }

    if (url.pathname === "/splash-bg.js") {
      return new Response(SPLASH_BG_JS, {
        headers: { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "no-cache" }
      });
    }

    if (url.pathname === "/mafia-app.js") {
      return new Response(MAFIA_APP_JS, {
        headers: { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "no-cache" }
      });
    }

    if (url.pathname === "/api/members") {
      return Response.json({ members: Array.from(MEMBERS.values()) });
    }

    if (url.pathname === "/api/leaderboard") {
      const leaders = Array.from(MEMBERS.values())
        .sort((a, b) => b.points - a.points)
        .slice(0, 20)
        .map((m) => ({ username: m.username, points: m.points, adsWatched: m.adsWatched }));
      return Response.json({ prizePool: env?.PRIZE_POOL || "$2,500", leaders });
    }

    if (url.pathname === "/api/ad/claim" && request.method === "POST") {
      const member = getOrCreateMember(request.headers.get("X-Telegram-Init-Data"));
      if (member.weeklyTries >= 3) {
        return Response.json({ ok: false, error: "Weekly ad try limit reached (3/week)", triesLeft: member.weeklyTries }, { status: 429 });
      }
      member.weeklyTries += 1;
      member.adsWatched += 1;
      const mk = currentMonthKey();
      member.calendar[mk] = member.calendar[mk] || { pts: 0, ads: 0 };
      member.calendar[mk].ads += 1;
      return Response.json({ ok: true, triesLeft: member.weeklyTries, adsWatched: member.adsWatched });
    }

    if (url.pathname === "/api/survey/submit" && request.method === "POST") {
      const member = getOrCreateMember(request.headers.get("X-Telegram-Init-Data"));
      if (member.weeklyTries <= 0) {
        return Response.json({ ok: false, error: "No weekly tries left; watch an ad", triesLeft: 0 }, { status: 403 });
      }

      const body = await request.json().catch(() => ({}));
      const answers = Array.isArray(body.answers) ? body.answers : [];
      const rankedPoints = answers.reduce((sum, a) => sum + (RANK_POINTS[a.replyIdx] ?? 0), 0);

      member.weeklyTries -= 1;
      member.points += rankedPoints;

      const mk = currentMonthKey();
      member.calendar[mk] = member.calendar[mk] || { pts: 0, ads: 0 };
      member.calendar[mk].pts += rankedPoints;

      const leaders = Array.from(MEMBERS.values())
        .sort((a, b) => b.points - a.points)
        .slice(0, 20)
        .map((m) => ({ username: m.username, points: m.points, adsWatched: m.adsWatched }));

      return Response.json({
        ok: true,
        points: rankedPoints,
        totalPoints: member.points,
        triesLeft: member.weeklyTries,
        leaders
      });
    }

    return new Response("Not found", { status: 404 });
  }
};

const SPLASH_BG_JS = `/* Replace imageUrl with your GitHub image URL */
export const SPLASH_BG_CONFIG = {
  imageUrl: "https://raw.githubusercontent.com/full-submit/employer99.github.io/main/1797590674120.jpg",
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
}`;

const HTML_PAGE = `<!-- Paste the html.txt contents above or import from build -->`;
const MAFIA_APP_JS = `/* Paste the mafia-app.js contents above or bundle via Wrangler */`;