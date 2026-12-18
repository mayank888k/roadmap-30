// Verification helpers: actually open each URL and return what it really is.
// Cached per URL for the day in .cache/verify.json so re-runs are cheap.
import fs from 'node:fs';
import path from 'node:path';

const CACHE_DIR = '.cache';
const CACHE_FILE = path.join(CACHE_DIR, 'verify.json');

export const TODAY = new Date().toISOString().slice(0, 10);

function loadCache() {
  try {
    return JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
  } catch {
    return {};
  }
}
let cache = loadCache();
function saveCache() {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 1));
}

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

export function decodeEntities(s) {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;|&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTitle(html) {
  const og = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i);
  if (og) return decodeEntities(og[1]);
  const t = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (t) return decodeEntities(t[1].replace(/<[^>]+>/g, ''));
  return '';
}

export function youtubeId(url) {
  const m =
    url.match(/youtu\.be\/([\w-]{11})/) ||
    url.match(/[?&]v=([\w-]{11})/) ||
    url.match(/\/embed\/([\w-]{11})/) ||
    url.match(/\/shorts\/([\w-]{11})/);
  return m ? m[1] : null;
}

export function leetcodeSlug(url) {
  const m = url.match(/leetcode\.com\/problems\/([^/?#]+)/i);
  return m ? m[1] : null;
}

async function fetchWithTimeout(url, opts = {}, ms = 25000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...opts, signal: ctrl.signal, redirect: 'follow' });
  } finally {
    clearTimeout(t);
  }
}

async function checkYoutube(url) {
  const id = youtubeId(url);
  if (!id) return { ok: false, error: 'no video id' };
  const watch = `https://www.youtube.com/watch?v=${id}`;
  const r = await fetchWithTimeout(
    `https://www.youtube.com/oembed?url=${encodeURIComponent(watch)}&format=json`,
    { headers: { 'user-agent': UA, accept: 'application/json' } },
  );
  if (r.status !== 200) return { ok: false, status: r.status, error: `oEmbed HTTP ${r.status}` };
  const j = await r.json();
  if (!j.title || !j.author_name) return { ok: false, error: 'oEmbed missing title/author' };
  return {
    ok: true,
    status: 200,
    title: decodeEntities(j.title),
    channel: decodeEntities(j.author_name),
    canonicalUrl: watch,
    thumbnail: j.thumbnail_url,
  };
}

async function checkLeetcode(url) {
  const slug = leetcodeSlug(url);
  if (!slug) return { ok: false, error: 'no problem slug' };
  const query = `query($t:String!){question(titleSlug:$t){questionFrontendId title difficulty isPaidOnly}}`;
  const r = await fetchWithTimeout('https://leetcode.com/graphql', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      referer: `https://leetcode.com/problems/${slug}/`,
      'user-agent': UA,
    },
    body: JSON.stringify({ query, variables: { t: slug } }),
  });
  if (r.status !== 200) return { ok: false, status: r.status, error: `GraphQL HTTP ${r.status}` };
  const j = await r.json();
  const q = j?.data?.question;
  if (!q) return { ok: false, status: 404, error: 'LeetCode problem not found' };
  return {
    ok: true,
    status: 200,
    title: `${q.title} (${q.difficulty}) — LC #${q.questionFrontendId}`,
    channel: 'leetcode.com',
    premium: !!q.isPaidOnly,
    canonicalUrl: `https://leetcode.com/problems/${slug}/`,
    leetcodeTitle: q.title,
    leetcodeDifficulty: q.difficulty,
  };
}

async function checkPage(url) {
  try {
    const r = await fetchWithTimeout(url, {
      headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml', 'accept-language': 'en-US,en;q=0.9' },
    });
    if (r.status !== 200) return { ok: false, status: r.status, error: `HTTP ${r.status}` };
    const html = await r.text();
    const title = extractTitle(html);
    if (!title) return { ok: false, status: 200, error: 'no page title found' };
    return { ok: true, status: 200, title, channel: new URL(r.url || url).hostname.replace(/^www\./, ''), canonicalUrl: r.url || url };
  } catch (e) {
    return { ok: false, error: e.name === 'AbortError' ? 'timeout' : e.message };
  }
}

export async function verify(url, source, { force = false } = {}) {
  const key = `${source}::${url}`;
  const hit = cache[key];
  if (!force && hit && hit.checkedOn === TODAY) return hit.result;
  let result;
  try {
    if (source === 'youtube') result = await checkYoutube(url);
    else if (source === 'leetcode') result = await checkLeetcode(url);
    else result = await checkPage(url);
  } catch (e) {
    result = { ok: false, error: e.name === 'AbortError' ? 'timeout' : e.message };
  }
  cache[key] = { checkedOn: TODAY, result };
  return result;
}

export function saveVerifyCache() {
  saveCache();
}

export function searchUrl(engine, query) {
  return engine === 'youtube'
    ? `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
    : `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

/** Token overlap used to flag possibly-mismatched titles for manual review. */
export function titleOverlap(expected, actual) {
  const stop = new Set(['a', 'an', 'the', 'of', 'in', 'to', 'and', 'or', 'for', 'with', 'using', 'from', 'on', 'by', 'is', 'it', 'all', 'i', 'ii', 'part', '1', '2', '3']);
  const tok = (s) =>
    String(s || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w && !stop.has(w));
  const exp = [...new Set(tok(expected))];
  if (!exp.length) return 1;
  const act = new Set(tok(actual));
  const hit = exp.filter((w) => act.has(w) || [...act].some((a) => a.startsWith(w) || w.startsWith(a))).length;
  return hit / exp.length;
}
