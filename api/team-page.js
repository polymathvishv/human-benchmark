import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = 'https://humanbenchmark.in';
const DEFAULT_IMAGE = `${BASE_URL}/logo.webp`;
const SLUG_REGEX = /^[a-z0-9][a-z0-9-]{0,120}$/;

const LOWER_IS_BETTER_GAMES = new Set([
  'reaction-time',
  'audio-reaction-time',
  'choice-reaction-time',
  'stroop-test',
  'aim-trainer',
  'schulte-table',
]);

const REACTION_GAMES = new Set([
  'reaction-time',
  'audio-reaction-time',
  'choice-reaction-time',
]);

const GAME_PATHS = {
  'reaction-time': '/reaction-time',
  'audio-reaction-time': '/audio-reaction-time',
  'choice-reaction-time': '/choice-reaction-time',
  'stroop-test': '/stroop-test',
  'aim-trainer': '/aim-trainer',
  typing: '/typing',
  'mobile-typing': '/mobile-typing',
  'sequence-memory': '/sequence-memory',
  'visual-memory': '/visual-memory',
  'corsi-block-test': '/corsi-block-test',
  'dual-n-back': '/dual-n-back',
  'schulte-table': '/schulte-table',
  'number-memory': '/number-memory',
  'verbal-memory': '/verbal-memory',
  'chimp-test': '/chimp-test',
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeJsonLd(data) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function formatAverage(gameId, avg) {
  const clean = avg.toFixed(1).replace(/\.0$/, '');
  switch (gameId) {
    case 'reaction-time':
    case 'audio-reaction-time':
    case 'choice-reaction-time':
    case 'stroop-test':
    case 'aim-trainer':
      return `${clean} ms`;
    case 'schulte-table':
      return `${avg.toFixed(2)} s`;
    case 'typing':
    case 'mobile-typing':
      return `${clean} WPM`;
    case 'verbal-memory':
      return `${clean} words`;
    case 'number-memory':
    case 'sequence-memory':
    case 'visual-memory':
    case 'chimp-test':
      return `Level ${clean}`;
    case 'corsi-block-test':
      return `Span ${clean}`;
    case 'dual-n-back':
      return `${clean} pts`;
    default:
      return clean;
  }
}

function formatRoomTitle(customTitle, gameName, teamNames) {
  const trimmed = typeof customTitle === 'string' ? customTitle.trim() : '';
  if (trimmed) return trimmed;
  const names = (teamNames || []).map(n => String(n).trim()).filter(Boolean);
  if (names.length === 0) return `${gameName} Team Battle`;
  if (names.length === 1) return `${names[0]} ${gameName} Team Battle`;
  if (names.length <= 3) return `${names.join(' vs ')} ${gameName} Team Battle`;
  return `${names[0]} vs ${names[1]} (+${names.length - 2} more) ${gameName} Team Battle`;
}

function isValidScore(gameId, score) {
  if (!Number.isFinite(score)) return false;
  if (REACTION_GAMES.has(gameId) && score < 50) return false;
  return score >= 0;
}

function loadHtmlShell() {
  const candidates = [
    path.resolve(process.cwd(), 'dist/spa-shell.html'),
    path.resolve(process.cwd(), 'dist/client/battle/index.html'),
    path.resolve(process.cwd(), 'dist/client/index.html'),
  ];
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        return fs.readFileSync(filePath, 'utf-8');
      }
    } catch {
      // try next candidate
    }
  }
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <!--app-head-->
</head>
<body>
  <div id="root"><!--app-html--></div>
</body>
</html>`;
}

function injectIntoShell(shell, headHtml, bodyHtml) {
  // Strip any pre-existing SEO head tags so robots, canonical, title, and OG never duplicate
  let cleaned = shell
    .replace(/<title>[\s\S]*?<\/title>/gi, '')
    .replace(/<meta[^>]*name=["'](?:description|robots)["'][^>]*>/gi, '')
    .replace(/<meta[^>]*property=["']og:[^"']*["'][^>]*>/gi, '')
    .replace(/<meta[^>]*name=["']twitter:[^"']*["'][^>]*>/gi, '')
    .replace(/<link[^>]*rel=["']canonical["'][^>]*>/gi, '')
    .replace(/<script[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi, '');

  if (cleaned.includes('<!--app-head-->')) {
    cleaned = cleaned.replace('<!--app-head-->', headHtml);
  } else {
    cleaned = cleaned.replace('</head>', `${headHtml}\n</head>`);
  }

  const rootMarkup = `<div id="root" data-dynamic-ssr="true">${bodyHtml}</div>`;
  if (cleaned.includes('<div id="root"><!--app-html--></div>')) {
    cleaned = cleaned.replace('<div id="root"><!--app-html--></div>', rootMarkup);
  } else {
    cleaned = cleaned.replace(/<div id="root">[\s\S]*?<\/div>\s*(?=<script\b|<\/body>)/i, rootMarkup);
  }

  return cleaned;
}

async function supabaseGet(supabaseUrl, supabaseKey, endpoint) {
  const res = await fetch(`${supabaseUrl}/rest/v1/${endpoint}`, {
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${supabaseKey}`,
      Accept: 'application/json',
    },
  });
  if (!res.ok) {
    return { ok: false, status: res.status, data: null };
  }
  const data = await res.json();
  return { ok: true, status: res.status, data };
}

async function fetchScoresPaginated(supabaseUrl, supabaseKey, roomId) {
  const PAGE_SIZE = 1000;
  const MAX_PAGES = 10; // Safety bound for serverless execution (up to 10,000 rows)
  const all = [];

  for (let page = 0; page < MAX_PAGES; page++) {
    const offset = page * PAGE_SIZE;
    const res = await supabaseGet(
      supabaseUrl,
      supabaseKey,
      `battle_scores?select=team_id,score&room_id=eq.${encodeURIComponent(roomId)}&order=id.asc&limit=${PAGE_SIZE}&offset=${offset}`
    );
    if (!res.ok || !Array.isArray(res.data)) break;
    all.push(...res.data);
    if (res.data.length < PAGE_SIZE) break;
  }

  return all;
}

function renderNotFoundPage(shell, slug) {
  const safeSlug = escapeHtml(slug || '');
  const headHtml = [
    '<title>Team Battle Not Found | Human Benchmark</title>',
    '<meta name="description" content="This global team battle could not be found. Browse live permanent team battles on Human Benchmark." />',
    '<meta name="robots" content="noindex, nofollow" />',
  ].join('\n  ');

  const bodyHtml = `<main style="max-width:760px;margin:0 auto;padding:4rem 1.5rem;font-family:Inter,system-ui,sans-serif;color:#0f172a;">
    <h1>Team Battle Not Found</h1>
    <p>No permanent team battle exists for <code>${safeSlug}</code>.</p>
    <p><a href="/teams">Browse all Global Team Battles →</a></p>
  </main>`;

  return injectIntoShell(shell, headHtml, bodyHtml);
}

function getSlugFromRequest(req) {
  if (typeof req.query?.slug === 'string' && req.query.slug.trim()) {
    return req.query.slug.trim().toLowerCase();
  }
  try {
    const parsedUrl = new URL(req.url || '', BASE_URL);
    const match = parsedUrl.pathname.match(/^\/teams\/([^/]+)\/?$/i);
    return match ? decodeURIComponent(match[1]).trim().toLowerCase() : '';
  } catch {
    return '';
  }
}

export default async function handler(req, res) {
  const shell = loadHtmlShell();
  const slug = getSlugFromRequest(req);

  res.setHeader('Content-Type', 'text/html; charset=utf-8');

  if (!slug || !SLUG_REGEX.test(slug)) {
    res.setHeader('Cache-Control', 'private, no-store');
    res.status(404).send(renderNotFoundPage(shell, slug));
    return;
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

  // Graceful fallback when env vars aren't configured yet
  if (!supabaseUrl || !supabaseKey) {
    const canonical = `${BASE_URL}/teams/${encodeURIComponent(slug)}`;
    const headHtml = [
      '<title>Global Team Battle | Human Benchmark</title>',
      '<meta name="description" content="Join permanent global team battles with unlimited players per team on Human Benchmark." />',
      '<meta name="robots" content="noindex, nofollow" />',
      `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
    ].join('\n  ');
    res.setHeader('Cache-Control', 'private, no-store');
    res.status(200).send(
      injectIntoShell(
        shell,
        headHtml,
        '<main style="max-width:760px;margin:0 auto;padding:4rem 1.5rem;font-family:Inter,system-ui,sans-serif;"><h1>Global Team Battle</h1><p><a href="/teams">Browse Global Teams →</a></p></main>'
      )
    );
    return;
  }

  try {
    const roomRes = await supabaseGet(
      supabaseUrl,
      supabaseKey,
      `battle_rooms?select=*&slug=eq.${encodeURIComponent(slug)}&limit=1`
    );

    if (!roomRes.ok) {
      // e.g., seo_team_pages_migration.sql hasn't been run yet
      const canonical = `${BASE_URL}/teams/${encodeURIComponent(slug)}`;
      const headHtml = [
        '<title>Global Team Battle | Human Benchmark</title>',
        '<meta name="description" content="Join permanent global team battles with unlimited players per team on Human Benchmark." />',
        '<meta name="robots" content="noindex, nofollow" />',
        `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
      ].join('\n  ');
      res.setHeader('Cache-Control', 'private, no-store');
      res.status(200).send(
        injectIntoShell(
          shell,
          headHtml,
          '<main style="max-width:760px;margin:0 auto;padding:4rem 1.5rem;font-family:Inter,system-ui,sans-serif;"><h1>Global Team Battle</h1><p><a href="/teams">Browse Global Teams →</a></p></main>'
        )
      );
      return;
    }

    const room = Array.isArray(roomRes.data) ? roomRes.data[0] : null;
    if (!room) {
      res.setHeader('Cache-Control', 'private, no-store');
      res.status(404).send(renderNotFoundPage(shell, slug));
      return;
    }

    const [teamsRes, scoresRows, statsRes] = await Promise.all([
      supabaseGet(
        supabaseUrl,
        supabaseKey,
        `battle_teams?select=id,name,color,team_code&room_id=eq.${encodeURIComponent(room.id)}&order=created_at.asc`
      ),
      fetchScoresPaginated(supabaseUrl, supabaseKey, room.id),
      supabaseGet(
        supabaseUrl,
        supabaseKey,
        `seo_eligible_team_rooms?select=total_participants,active_teams_5plus&room_id=eq.${encodeURIComponent(room.id)}&limit=1`
      ),
    ]);

    const teams = teamsRes.ok && Array.isArray(teamsRes.data) ? teamsRes.data : [];
    const gameId = String(room.game_id || 'reaction-time');
    const gameName = String(room.game_name || 'Cognitive Test');
    const lowerBetter = LOWER_IS_BETTER_GAMES.has(gameId);
    const isReactionGame = REACTION_GAMES.has(gameId);
    const teamNames = teams.map(t => String(t.name || '').trim()).filter(Boolean);
    const displayTitle = formatRoomTitle(room.title, gameName, teamNames);

    // Aggregate team standings safely
    const scoresByTeam = new Map();
    let validScoreCount = 0;
    for (const s of scoresRows) {
      const numeric = Number(s.score);
      if (!isValidScore(gameId, numeric)) continue;
      validScoreCount++;
      if (!s.team_id) continue;
      const list = scoresByTeam.get(s.team_id);
      if (list) list.push(numeric);
      else scoresByTeam.set(s.team_id, [numeric]);
    }

    const standings = teams
      .map(team => {
        const list = scoresByTeam.get(team.id) || [];
        const count = list.length;
        const avg = count > 0 ? list.reduce((sum, v) => sum + v, 0) / count : null;
        return {
          name: String(team.name || 'Team'),
          teamCode: team.team_code ? String(team.team_code).toUpperCase() : null,
          playerCount: count,
          averageScore: avg,
        };
      })
      .sort((a, b) => {
        if (a.averageScore === null && b.averageScore === null) return 0;
        if (a.averageScore === null) return 1;
        if (b.averageScore === null) return -1;
        return lowerBetter ? a.averageScore - b.averageScore : b.averageScore - a.averageScore;
      });

    const statsRow = statsRes.ok && Array.isArray(statsRes.data) ? statsRes.data[0] : null;
    const totalParticipants =
      typeof statsRow?.total_participants === 'number'
        ? statsRow.total_participants
        : validScoreCount;

    const activeStandings = standings.filter(s => s.playerCount > 0 && s.averageScore !== null);
    const leader = activeStandings[0] || null;
    const runnerUp = activeStandings[1] || null;

    const isIndexable =
      room.mode === 'team' &&
      room.is_public === true &&
      (room.is_featured === true || room.is_indexable === true);

    const robotsContent = isIndexable
      ? 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1'
      : 'noindex, nofollow';

    const canonical = `${BASE_URL}/teams/${encodeURIComponent(String(room.slug || slug))}`;
    const seoTitle = displayTitle.toLowerCase().includes('team battle')
      ? `${displayTitle} — Live Team Leaderboard | Human Benchmark`
      : `${displayTitle} ${gameName} Battle — Live Team Leaderboard | Human Benchmark`;

    let description = `Join ${displayTitle} — a permanent ${gameName} team battle with unlimited players per team. Pick or create a team and compete on the live leaderboard with no account required to play.`;
    if (leader && runnerUp) {
      description = `${leader.name} leads ${runnerUp.name} (${formatAverage(gameId, leader.averageScore)} vs ${formatAverage(gameId, runnerUp.averageScore)}) across ${totalParticipants} players in this permanent ${gameName} team battle. Join free and play right away.`;
    } else if (leader) {
      description = `${leader.name} leads with a ${formatAverage(gameId, leader.averageScore)} team average across ${totalParticipants} players in this permanent ${gameName} team battle. Pick your team and play free with no sign-up required.`;
    }

    const faqs = [
      {
        q: 'Can I join this team battle without an account?',
        a: `Yes. Anyone can select an existing team in ${displayTitle}, enter a display name, and submit a ${gameName} score with no login required. An account is only required to create a new team (so only the creator can delete it).`,
      },
      {
        q: 'How do I share my team code with friends or followers?',
        a: 'Click the code badge next to any team in the standings to copy a direct invite link (?team=CODE). Anyone opening that link or pasting the team code on /teams lands directly in this room with your team pre-selected.',
      },
      {
        q: 'How are team rankings calculated and updated?',
        a: `Teams are ranked live by their average ${gameName} score (${lowerBetter ? 'lower is better' : 'higher is better'}), keeping competition fair regardless of team size. New scores appear automatically in real time${isReactionGame ? ', and reaction scores under 50 ms are rejected to keep rankings authentic' : ''}.`,
      },
    ];

    const jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          name: seoTitle,
          description,
          url: canonical,
          isPartOf: {
            '@type': 'WebSite',
            name: 'Human Benchmark',
            url: `${BASE_URL}/`,
          },
        },
        {
          '@type': 'FAQPage',
          mainEntity: faqs.map(item => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.a,
            },
          })),
        },
      ],
    };

    const headHtml = [
      `<title>${escapeHtml(seoTitle)}</title>`,
      `<meta name="description" content="${escapeHtml(description)}" />`,
      `<meta name="robots" content="${robotsContent}" />`,
      `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
      `<meta property="og:title" content="${escapeHtml(seoTitle)}" />`,
      `<meta property="og:description" content="${escapeHtml(description)}" />`,
      '<meta property="og:type" content="website" />',
      `<meta property="og:url" content="${escapeHtml(canonical)}" />`,
      `<meta property="og:image" content="${DEFAULT_IMAGE}" />`,
      '<meta property="og:site_name" content="Human Benchmark" />',
      '<meta name="twitter:card" content="summary_large_image" />',
      `<meta name="twitter:title" content="${escapeHtml(seoTitle)}" />`,
      `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
      `<meta name="twitter:image" content="${DEFAULT_IMAGE}" />`,
      `<script type="application/ld+json">${escapeJsonLd(jsonLd)}</script>`,
    ].join('\n  ');

    const testPath = GAME_PATHS[gameId] || '/';
    const rowsHtml = standings.length
      ? standings
          .map(
            (st, idx) =>
              `<tr><td>#${idx + 1}</td><td>${escapeHtml(st.name)}</td><td>${st.playerCount}</td><td>${
                st.averageScore !== null ? escapeHtml(formatAverage(gameId, st.averageScore)) : '—'
              }</td></tr>`
          )
          .join('')
      : '<tr><td colspan="4">No teams created yet.</td></tr>';

    const faqHtml = faqs
      .map(
        item =>
          `<article><h3>${escapeHtml(item.q)}</h3><p>${escapeHtml(item.a)}</p></article>`
      )
      .join('');

    const bodyHtml = `<main style="max-width:820px;margin:0 auto;padding:3rem 1.5rem;font-family:Inter,system-ui,sans-serif;background:#060a13;color:#e2e8f0;min-height:100vh;">
    <nav style="margin-bottom:1rem;font-size:0.85rem;"><a href="/teams" style="color:#34d399;">Global Teams</a> / ${escapeHtml(room.room_code)}</nav>
    <h1 style="color:#ffffff;font-size:2rem;margin:0 0 0.75rem;">${escapeHtml(displayTitle)}</h1>
    <p style="line-height:1.6;">${escapeHtml(description)}</p>
    <section style="margin:2rem 0;">
      <h2 style="color:#ffffff;">Live Team Standings (${totalParticipants} players)</h2>
      <table style="width:100%;border-collapse:collapse;text-align:left;">
        <thead><tr><th>Rank</th><th>Team</th><th>Players</th><th>Team Avg</th></tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </section>
    <section style="margin:2rem 0;">
      <h2 style="color:#ffffff;">How Rankings Work</h2>
      <p style="line-height:1.6;">Teams are ranked live by mean (average) ${escapeHtml(gameName)} score (${lowerBetter ? 'lowest average wins' : 'highest average wins'}), so smaller squads compete fairly against larger communities.${isReactionGame ? ' Reaction scores under 50 ms are rejected automatically.' : ''}</p>
      <p>
        <a href="${escapeHtml(testPath)}" style="color:#6ee7b7;margin-right:1rem;">Practice ${escapeHtml(gameName)} →</a>
        <a href="/leaderboard?game=${encodeURIComponent(gameId)}" style="color:#6ee7b7;margin-right:1rem;">Global ${escapeHtml(gameName)} Leaderboard</a>
        <a href="/teams" style="color:#6ee7b7;">All Global Teams</a>
      </p>
    </section>
    <section style="margin:2rem 0;">
      <h2 style="color:#ffffff;">Frequently Asked Questions</h2>
      ${faqHtml}
    </section>
  </main>`;

    res.setHeader(
      'Cache-Control',
      isIndexable ? 'public, s-maxage=300, stale-while-revalidate=3600' : 'private, no-store'
    );
    res.status(200).send(injectIntoShell(shell, headHtml, bodyHtml));
  } catch {
    res.setHeader('Cache-Control', 'private, no-store');
    res.status(200).send(
      injectIntoShell(
        shell,
        '<title>Global Team Battle | Human Benchmark</title><meta name="robots" content="noindex, nofollow" />',
        '<main style="max-width:760px;margin:0 auto;padding:4rem 1.5rem;font-family:Inter,system-ui,sans-serif;"><h1>Global Team Battle</h1><p><a href="/teams">Browse Global Teams →</a></p></main>'
      )
    );
  }
}
