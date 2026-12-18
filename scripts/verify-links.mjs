// Verifies every outbound link in the data files by actually opening it,
// rewrites the data files with verified links (or search fallbacks), and
// writes LINK_REPORT.md + MISSING_LINKS.md.
//
// Usage:
//   node scripts/verify-links.mjs               verify, rewrite data, write reports
//   node scripts/verify-links.mjs --report-only rebuild reports from already-verified data
import fs from 'node:fs';
import { verify, TODAY, searchUrl, titleOverlap, saveVerifyCache } from './lib/verify.mjs';

const DSA_PATH = 'src/data/dsa-sheet.json';
const PROJ_PATH = 'src/data/projects.json';
const SUBJ_PATH = 'src/data/subjects.json';
const TRIED_PATH = '.cache/fallback-tried.json';
const REPORT_PATH = 'LINK_REPORT.md';
const MISSING_PATH = 'MISSING_LINKS.md';

const isReportOnly = process.argv.includes('--report-only');
const LOW_MATCH = 0.34;
const SLOT_ORDER = ['solve', 'practice', 'tutorial', 'article'];

// Candidates opened during manual review and rejected: the URL exists and
// returns a real title, but it is a different problem than the item asks for.
// They are re-checked on every run so a rebuild cannot silently bring them back.
const MANUAL_REJECTS = {
  'dsa:dsa-0040::solve': {
    url: 'https://leetcode.com/problems/frequency-of-the-most-frequent-element/',
    reason:
      'rejected in manual review: source links LC #1838 "Frequency of the Most Frequent Element" (max frequency after increments), a different problem',
  },
};

const sheet = JSON.parse(fs.readFileSync(DSA_PATH, 'utf8'));
const projects = JSON.parse(fs.readFileSync(PROJ_PATH, 'utf8'));
const subjects = JSON.parse(fs.readFileSync(SUBJ_PATH, 'utf8'));

let triedLog = {};
try {
  triedLog = JSON.parse(fs.readFileSync(TRIED_PATH, 'utf8'));
} catch {
  triedLog = {};
}

const outcomes = [];
const lowMatches = [];

async function resolve(link, expected, key) {
  // Already a search fallback (link absent from the source, or a candidate
  // that failed on an earlier run — the tried log remembers which).
  if (link.type === 'search') {
    const rec = triedLog[key];
    if (rec) return { link, triedUrl: rec.url, status: 'FALLBACK_FAILED', err: rec.error, date: rec.failedOn };
    return { link, triedUrl: '— (not in source)', status: 'FALLBACK_MISSING', date: '—' };
  }

  const { source, url, fallback } = link;

  if (isReportOnly) {
    if (link.type === 'candidate') return { link, triedUrl: url, status: 'PENDING', date: '—' };
    const overlap = titleOverlap(expected, link.title || '');
    if (overlap < LOW_MATCH) lowMatches.push({ key, expected, actual: link.title, url: link.url, channel: link.channel, overlap });
    return {
      link,
      triedUrl: url,
      status: link.premium ? 'VERIFIED_PREMIUM' : overlap < LOW_MATCH ? 'VERIFIED_REVIEW' : 'VERIFIED',
      date: link.checkedOn || '—',
    };
  }

  const reject = MANUAL_REJECTS[key];
  if (reject && reject.url === url) {
    triedLog[key] = { expected, source, url, error: reject.reason, failedOn: TODAY };
    return failResult(url, reject.reason, fallback);
  }

  const r = await verify(url, source);
  if (r.ok) {
    let canonical = r.canonicalUrl || url;
    if (source === 'youtube') {
      // keep the source's start timestamp (e.g. a problem explained mid-video)
      const t = url.match(/[?&]t=(\d+)/);
      if (t) canonical += `&t=${t[1]}`;
    }
    const out = { type: 'verified', url: canonical, source, title: r.title, channel: r.channel, checkedOn: TODAY };
    if (r.premium) out.premium = true;
    if (fallback) out.fallback = fallback;
    const overlap = titleOverlap(expected, r.title);
    if (overlap < LOW_MATCH) lowMatches.push({ key, expected, actual: r.title, url: canonical, channel: r.channel, overlap });
    delete triedLog[key]; // stale failure for a link that now passes
    return {
      link: out,
      triedUrl: url,
      status: r.premium ? 'VERIFIED_PREMIUM' : overlap < LOW_MATCH ? 'VERIFIED_REVIEW' : 'VERIFIED',
      date: TODAY,
      overlap,
    };
  }

  const err = r.error || `HTTP ${r.status}`;
  triedLog[key] = { expected, source, url, error: err, failedOn: TODAY };
  return failResult(url, err, fallback);
}

function failResult(url, err, fallback) {
  if (fallback) {
    return {
      link: {
        type: 'search',
        engine: fallback.engine,
        query: fallback.query,
        url: searchUrl(fallback.engine, fallback.query),
      },
      triedUrl: url,
      status: 'FALLBACK_FAILED',
      err,
      date: TODAY,
    };
  }
  // No fallback exists (e.g. the secondary takeuforward practice page): drop the slot.
  return { link: null, triedUrl: url, status: 'REMOVED', err, date: TODAY };
}

function makeOutcome(section, sortKey, itemLabel, expected, slot, res) {
  const verified = res.link?.type === 'verified';
  return {
    section,
    sortKey,
    itemLabel,
    expected,
    slot,
    urlOpened: verified ? res.link.url : res.status === 'FALLBACK_MISSING' ? '— (not in source)' : res.triedUrl,
    actual: verified ? res.link.title : res.err ? `— (${res.err})` : '—',
    channel: verified ? res.link.channel || '—' : '—',
    status: res.status,
    date: res.date || '—',
    fallbackUrl: res.link?.type === 'search' ? res.link.url : null,
    searchEngine: res.link?.type === 'search' ? res.link.engine : null,
    err: res.err || '',
  };
}

async function mapLimit(items, limit, fn) {
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const idx = cursor++;
      await fn(items[idx], idx);
    }
  });
  await Promise.all(workers);
}

/* --------------------------------- DSA ---------------------------------- */
const dsaJobs = [];
for (const item of sheet.items) {
  for (const slot of SLOT_ORDER) {
    if (item.links[slot]) dsaJobs.push({ item, slot });
  }
}
await mapLimit(dsaJobs, 6, async ({ item, slot }) => {
  const key = `dsa:${item.id}::${slot}`;
  const res = await resolve(item.links[slot], item.name, key);
  if (res.link === null) delete item.links[slot];
  else item.links[slot] = res.link;
  outcomes.push(
    makeOutcome('dsa', [item.kind === 'practice' ? 0 : 1, item.order, SLOT_ORDER.indexOf(slot)], `${item.id} · ${item.name}`, item.name, slot, res),
  );
});

/* ------------------------------- Projects -------------------------------- */
for (const p of projects) {
  if (!p.available) continue;
  for (const [slot, list] of [
    ['tutorial', p.tutorials || []],
    ['docs', p.docs || []],
  ]) {
    for (let i = 0; i < list.length; i++) {
      const ref = list[i];
      if (!ref.link) continue;
      const key = `project:${p.id}::${slot}::${i}`;
      const expected = ref.link.expected || ref.title;
      const res = await resolve(ref.link, expected, key);
      if (res.link === null) {
        delete ref.link;
        outcomes.push(makeOutcome('projects', [p.order, slot === 'tutorial' ? 0 : 1, i], `${p.title} — ${ref.title}`, expected, slot, res));
      } else {
        ref.link = res.link;
        outcomes.push(makeOutcome('projects', [p.order, slot === 'tutorial' ? 0 : 1, i], `${p.title} — ${ref.title}`, expected, slot, res));
      }
    }
  }
}

/* ------------------------------- Subjects -------------------------------- */
for (const s of subjects) {
  if (!s.available || !s.oneShot?.link) continue;
  const ref = s.oneShot;
  const key = `subject:${s.id}::oneShot`;
  const expected = ref.link.expected || ref.title;
  const res = await resolve(ref.link, expected, key);
  if (res.link === null) delete ref.link;
  else ref.link = res.link;
  outcomes.push(makeOutcome('subjects', [s.order, 0, 0], `${s.name} — ${ref.title}`, expected, 'one-shot', res));
}

/* ------------------------------ persist data ------------------------------ */
if (!isReportOnly) {
  fs.writeFileSync(DSA_PATH, JSON.stringify(sheet, null, 1));
  fs.writeFileSync(PROJ_PATH, JSON.stringify(projects, null, 2));
  fs.writeFileSync(SUBJ_PATH, JSON.stringify(subjects, null, 2));
  fs.writeFileSync(TRIED_PATH, JSON.stringify(triedLog, null, 1));
  saveVerifyCache();
}

/* -------------------------------- reports --------------------------------- */
const STATUS_LABEL = {
  VERIFIED: 'PASS',
  VERIFIED_PREMIUM: 'PASS (LeetCode Premium)',
  VERIFIED_REVIEW: 'PASS — verify title',
  FALLBACK_MISSING: 'SEARCH FALLBACK — link not in source',
  FALLBACK_FAILED: 'SEARCH FALLBACK — candidate failed',
  REMOVED: 'REMOVED — candidate failed, no fallback',
  PENDING: 'PENDING — not yet verified',
};

const esc = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
const tr = (cells) => `| ${cells.map(esc).join(' | ')} |`;
const cmp = (a, b) => {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d) return d;
  }
  return 0;
};
const sorted = (list) => [...list].sort((a, b) => cmp(a.sortKey, b.sortKey));

function count(list) {
  const c = { total: 0, verified: 0, premium: 0, review: 0, missing: 0, failed: 0, removed: 0, pending: 0 };
  for (const o of list) {
    c.total++;
    if (o.status === 'VERIFIED') c.verified++;
    else if (o.status === 'VERIFIED_PREMIUM') {
      c.verified++;
      c.premium++;
    } else if (o.status === 'VERIFIED_REVIEW') {
      c.verified++;
      c.review++;
    } else if (o.status === 'FALLBACK_MISSING') c.missing++;
    else if (o.status === 'FALLBACK_FAILED') c.failed++;
    else if (o.status === 'REMOVED') c.removed++;
    else if (o.status === 'PENDING') c.pending++;
  }
  return c;
}

const HEADER = ['Item', 'Expected topic', 'Slot', 'URL opened', 'Actual title', 'Channel / site', 'Status', 'Date'];
const tableRow = (o) => tr([o.itemLabel, o.expected, o.slot, o.urlOpened, o.actual, o.channel, STATUS_LABEL[o.status] || o.status, o.date]);

const dsaRows = sorted(outcomes.filter((o) => o.section === 'dsa'));
const projRows = sorted(outcomes.filter((o) => o.section === 'projects'));
const subjRows = sorted(outcomes.filter((o) => o.section === 'subjects'));

const dsaBySlot = Object.fromEntries(SLOT_ORDER.map((s) => [s, dsaRows.filter((o) => o.slot === s)]));

function sectionTable(title, intro, rows) {
  if (!rows.length) return [];
  return [`## ${title}`, '', intro, '', tr(HEADER), tr(HEADER.map(() => '---')), ...rows.map(tableRow), ''];
}

/* ----------------------------- LINK_REPORT.md ---------------------------- */
{
  const L = [];
  L.push('# Link Verification Report', '');
  L.push(`Generated ${new Date().toISOString()} · checks dated **${TODAY}** (Asia/Calcutta).`);
  L.push('');
  L.push('Every row marked **PASS** was produced by opening the link with `scripts/verify-links.mjs`:');
  L.push('');
  L.push('- **YouTube** — the video is resolved through the YouTube oEmbed endpoint, which returns the real video title and channel name. The stored URL is normalised to `https://www.youtube.com/watch?v=<id>`.');
  L.push('- **LeetCode** — the problem slug is looked up through the LeetCode GraphQL question endpoint, which returns the real title, difficulty and premium flag. The stored URL is the canonical problem URL.');
  L.push('- **Docs, articles and takeuforward practice pages** — the page is fetched over HTTP, redirects are followed, and its `<title>` is read. The final URL is stored.');
  L.push('');
  L.push('Rows marked **SEARCH FALLBACK** or **REMOVED** did **not** pass verification: the link was absent from the source, failed to open, or was rejected on manual review (the URL opened but turned out to be a different resource). A search fallback is a generated Google/YouTube search URL; it is never counted as a verified link and is listed in [MISSING_LINKS.md](./MISSING_LINKS.md).');
  L.push('');

  L.push('## Summary', '');
  L.push(tr(['Section', 'Total links', 'Verified PASS', 'Search fallback · not in source', 'Search fallback · failed candidate', 'Removed', 'PASS with premium note', 'PASS flagged to verify title']));
  L.push(tr(['---', '---:', '---:', '---:', '---:', '---:', '---:', '---:']));
  const allCount = { total: 0, verified: 0, missing: 0, failed: 0, removed: 0, premium: 0, review: 0, pending: 0 };
  for (const [label, rows] of [
    ['DSA sheet — problem links (`solve`)', dsaBySlot.solve],
    ['DSA sheet — practice pages (`practice`)', dsaBySlot.practice],
    ['DSA sheet — tutorials (`tutorial`)', dsaBySlot.tutorial],
    ['DSA sheet — editorials (`article`)', dsaBySlot.article],
    ['Projects & foundations', projRows],
    ['Core subjects', subjRows],
  ]) {
    const c = count(rows);
    for (const k of Object.keys(allCount)) allCount[k] += c[k];
    L.push(tr([label, c.total, c.verified, c.missing, c.failed, c.removed, c.premium, c.review]));
  }
  L.push(tr(['**Total**', `**${allCount.total}**`, `**${allCount.verified}**`, `**${allCount.missing}**`, `**${allCount.failed}**`, `**${allCount.removed}**`, `**${allCount.premium}**`, `**${allCount.review}**`]));
  L.push('');
  if (allCount.pending) L.push(`> ${allCount.pending} candidate link(s) are still PENDING verification.`, '');
  L.push('Search fallbacks are not verified links. "Expected topic" is the problem or resource name the link is supposed to lead to; "Actual title" is what the URL really returned.');
  L.push('');

  L.push(...sectionTable('DSA · Problem links (`solve`)', 'Verified LeetCode problem URL, or a Google search fallback when the source sheet has no LeetCode link (see MISSING_LINKS.md).', dsaBySlot.solve));
  L.push(...sectionTable('DSA · Practice pages (`practice`)', 'Secondary verified link: the takeuforward practice page for the same problem.', dsaBySlot.practice));
  L.push(...sectionTable('DSA · Tutorial links (`tutorial`)', 'Verified YouTube tutorial (oEmbed title + channel), or a YouTube search fallback.', dsaBySlot.tutorial));
  L.push(...sectionTable('DSA · Editorial links (`article`)', 'Verified takeuforward editorial article, or a Google search fallback.', dsaBySlot.article));

  L.push('## Projects & foundations', '');
  L.push('Tutorial videos and documentation for the Foundations track and all three projects — Project 1 (Support Assistant), Project 2 (CI Triage Agent) and Project 3 (Multi-agent PR Reviewer).', '');
  L.push(tr(HEADER), tr(HEADER.map(() => '---')), ...projRows.map(tableRow), '');

  L.push('## Core subjects', '');
  L.push('One-shot revision video for each available subject: Operating Systems, DBMS & SQL, Computer Networks, OOP, Low-Level Design and High-Level Design.', '');
  L.push(tr(HEADER), tr(HEADER.map(() => '---')), ...subjRows.map(tableRow), '');

  L.push('## Appendix · Flagged for manual review (low title overlap)', '');
  if (!lowMatches.length) {
    L.push('None.', '');
  } else {
    L.push(`These verified links opened and returned a title, but the returned title shares fewer than ${LOW_MATCH * 100}% of the expected words, so a human should confirm the resource is the right one.`, '');
    L.push(tr(['Item (expected)', 'Actual title returned', 'Channel / site', 'Overlap', 'URL']));
    L.push(tr(['---', '---', '---', '---:', '---']));
    for (const m of lowMatches) L.push(tr([m.expected, m.actual, m.channel || '—', `${Math.round(m.overlap * 100)}%`, m.url]));
    L.push('');
  }
  fs.writeFileSync(REPORT_PATH, L.join('\n'));
}

/* ----------------------------- MISSING_LINKS.md --------------------------- */
{
  const missing = outcomes.filter((o) => o.fallbackUrl);
  const removedRows = outcomes.filter((o) => o.status === 'REMOVED');

  const groups = [
    {
      key: 'solve',
      title: 'DSA · problem links — Google search fallback',
      engine: 'Google',
      rows: missing.filter((o) => o.section === 'dsa' && o.slot === 'solve'),
      note: 'The A2Z source lists no LeetCode link for these problems, or the source link was rejected on manual review as a different problem. The app shows a clearly labelled “Search Google” link instead (`<name> leetcode OR geeksforgeeks`).',
    },
    {
      key: 'tutorial',
      title: 'DSA · tutorial links — YouTube search fallback',
      engine: 'YouTube',
      rows: missing.filter((o) => o.section === 'dsa' && o.slot === 'tutorial'),
      note: 'The source lists no YouTube tutorial for these items. The app shows a clearly labelled “Search YouTube” link instead (`<name> takeuforward`). Practice problems that have a verified takeuforward practice page still show that page as a secondary link.',
    },
    {
      key: 'article',
      title: 'DSA · editorial links — Google search fallback',
      engine: 'Google',
      rows: missing.filter((o) => o.section === 'dsa' && o.slot === 'article'),
      note: 'The source lists no takeuforward editorial article for these items. The app shows a clearly labelled “Search Google” link instead (`<name> takeuforward`).',
    },
    {
      key: 'projects',
      title: 'Projects & foundations links — search fallback',
      engine: 'Google / YouTube',
      rows: missing.filter((o) => o.section === 'projects'),
      note: 'A project tutorial or documentation candidate failed verification and was replaced by its search fallback.',
    },
    {
      key: 'subjects',
      title: 'Core subject links — search fallback',
      engine: 'Google / YouTube',
      rows: missing.filter((o) => o.section === 'subjects'),
      note: 'A subject one-shot video candidate failed verification and was replaced by its search fallback.',
    },
  ];

  const L = [];
  L.push('# Missing Links & Search Fallbacks', '');
  L.push(`Generated ${new Date().toISOString()} · checks dated **${TODAY}** (Asia/Calcutta).`);
  L.push('');
  L.push('These links could not be verified because the source sheet has no link for them (or the candidate failed verification). The app shows a visibly distinct search link instead. **Search fallbacks are never counted as verified links** — verified counts live in [LINK_REPORT.md](./LINK_REPORT.md).');
  L.push('');
  L.push('## Summary', '');
  L.push(tr(['Group', 'Count', 'Fallback engine']));
  L.push(tr(['---', '---:', '---']));
  for (const g of groups) L.push(tr([g.title, g.rows.length, g.engine]));
  L.push(tr(['DSA · practice pages removed after failed verification (no fallback)', removedRows.length, '—']));
  const dsaItemsWithFallback = new Set(missing.filter((o) => o.section === 'dsa').map((o) => o.itemLabel)).size;
  L.push(tr([`**DSA items (of ${sheet.items.length}) with at least one search fallback**`, `**${dsaItemsWithFallback}**`, '—']));
  L.push('');

  const failedNote = (o) => (o.status === 'FALLBACK_FAILED' ? `${o.urlOpened} — failed (${o.err})` : 'not provided in source');
  for (const g of groups) {
    L.push(`## ${g.title} (${g.rows.length})`, '');
    if (!g.rows.length) {
      L.push('None — every link in this group was verified.', '');
      continue;
    }
    L.push(g.note, '');
    L.push(tr(['Item', 'Slot', 'Tried URL', 'Fallback search URL']));
    L.push(tr(['---', '---', '---', '---']));
    for (const o of g.rows) L.push(tr([o.itemLabel, o.slot, failedNote(o), o.fallbackUrl]));
    L.push('');
  }

  L.push(`## DSA · practice pages removed after failed verification (${removedRows.length})`, '');
  if (!removedRows.length) {
    L.push('None — every takeuforward practice page passed verification.', '');
  } else {
    L.push(tr(['Item', 'Slot', 'Tried URL', 'Error']));
    L.push(tr(['---', '---', '---', '---']));
    for (const o of removedRows) L.push(tr([o.itemLabel, o.slot, o.urlOpened, o.err]));
    L.push('');
  }
  fs.writeFileSync(MISSING_PATH, L.join('\n'));
}

/* --------------------------------- console -------------------------------- */
const totals = count(outcomes);
console.log(`\nVerified ${outcomes.length} link slots (${TODAY})`);
console.log(`  PASS: ${totals.verified}  (premium: ${totals.premium}, flagged to verify title: ${totals.review})`);
console.log(`  Search fallback — not in source: ${totals.missing}`);
console.log(`  Search fallback — candidate failed: ${totals.failed}`);
console.log(`  Removed (failed, no fallback): ${totals.removed}`);
if (totals.pending) console.log(`  PENDING (not verified yet): ${totals.pending}`);
const failedOutcomes = outcomes.filter((o) => o.status === 'FALLBACK_FAILED' || o.status === 'REMOVED' || o.status === 'PENDING');
if (failedOutcomes.length) {
  console.log('\nFAILED / PENDING candidates:');
  for (const o of failedOutcomes) console.log(`  - [${o.section}/${o.slot}] ${o.itemLabel} → ${o.urlOpened} :: ${o.err || o.status}`);
}
if (lowMatches.length) {
  console.log(`\nLOW-MATCH warnings (${lowMatches.length}) — verify these titles manually:`);
  for (const m of lowMatches) console.log(`  - ${m.expected} (${Math.round(m.overlap * 100)}%) → "${m.actual}" [${m.channel || '—'}] ${m.url}`);
}
fs.writeFileSync('.cache/low-match.json', JSON.stringify(lowMatches, null, 1));
console.log(`\nWrote ${REPORT_PATH}, ${MISSING_PATH}${isReportOnly ? '' : ', data files, .cache'}`);
