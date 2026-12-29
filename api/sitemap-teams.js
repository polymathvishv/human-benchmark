const BASE_URL = 'https://humanbenchmark.in';
const SLUG_REGEX = /^[a-z0-9][a-z0-9-]{0,120}$/;

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildUrlset(rows) {
  const entries = rows
    .filter(r => typeof r.slug === 'string' && SLUG_REGEX.test(r.slug.trim()))
    .map(r => {
      const loc = `${BASE_URL}/teams/${encodeURIComponent(r.slug.trim())}`;
      const lastmod =
        typeof r.created_at === 'string' && r.created_at.length >= 10
          ? r.created_at.slice(0, 10)
          : new Date().toISOString().slice(0, 10);
      const priority = r.is_featured ? '0.8' : '0.7';
      return [
        '  <url>',
        `    <loc>${escapeXml(loc)}</loc>`,
        `    <lastmod>${escapeXml(lastmod)}</lastmod>`,
        '    <changefreq>daily</changefreq>',
        `    <priority>${priority}</priority>`,
        '  </url>',
      ].join('\n');
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${
    entries ? `${entries}\n` : ''
  }</urlset>\n`;
}

export default async function handler(_req, res) {
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    res.status(200).send(buildUrlset([]));
    return;
  }

  try {
    const endpoint =
      'battle_rooms?select=slug,created_at,is_featured&mode=eq.team&is_public=eq.true&slug=not.is.null&or=(is_featured.eq.true,is_indexable.eq.true)&order=is_featured.desc,created_at.desc&limit=5000';
    const response = await fetch(`${supabaseUrl}/rest/v1/${endpoint}`, {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      // Gracefully return empty valid sitemap if migration hasn't been executed yet
      res.status(200).send(buildUrlset([]));
      return;
    }

    const rows = await response.json();
    res.status(200).send(buildUrlset(Array.isArray(rows) ? rows : []));
  } catch {
    res.status(200).send(buildUrlset([]));
  }
}
