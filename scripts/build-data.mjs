// Builds the DSA catalog and month schedule from the parsed A2Z source snapshot.
// Usage: node scripts/build-data.mjs [month]
import fs from 'node:fs';
import path from 'node:path';
import { MODULES, MODULE_BY_KEY, TOPIC_TITLES } from './taxonomy.mjs';
import { searchUrl } from './lib/verify.mjs';

const MONTH = Number(process.argv[2] || 1);
const tree = JSON.parse(fs.readFileSync('scripts/source/a2z-tree.json', 'utf8'));
const projects = JSON.parse(fs.readFileSync('src/data/projects.json', 'utf8'));
const subjects = JSON.parse(fs.readFileSync('src/data/subjects.json', 'utf8'));

/* ------------------------------ flatten sheet ------------------------------ */
const all = [];
(function walk(nodes, p) {
  for (const n of nodes) {
    if (n.type === 'category') walk(n.children, [...p, n.label.trim()]);
    else if (n.layoutType === 'learning' || n.layoutType === 'practice' || n.layoutType === 'undefined') {
      if (n.layoutType === 'undefined') continue; // contest entries — not problems
      all.push({ ...n, path: p });
    }
  }
})(tree, []);

const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const slugify = (s) =>
  clean(s)
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const practiceRaw = all.filter((x) => x.layoutType === 'practice');
const levelToDiff = { basic: 'Easy', core: 'Medium', pro: 'Hard' };
const unit = { basic: 0.8, core: 1.0, pro: 1.4 };
const firstByKey = {};
const practice = practiceRaw.map((p, idx) => {
  const key = p.leetcode_link ? p.leetcode_link.replace(/\/+$/g, '').toLowerCase() : 'slug:' + p.slug;
  let dupOf = null;
  if (firstByKey[key] !== undefined) dupOf = firstByKey[key];
  else firstByKey[key] = idx;
  const level = p.difficulty || 'core';
  return {
    idx,
    order: idx + 1,
    id: `dsa-${String(idx + 1).padStart(4, '0')}`,
    name: clean(p.label),
    slug: clean(p.slug),
    level,
    difficulty: levelToDiff[level],
    weight: unit[level],
    dupOf,
    moduleKey: p.path[0],
    subKey: p.path[1] || p.path[0],
    yt: p.yt_video || null,
    blog: p.free_blog_link || null,
    lc: p.leetcode_link || null,
    estimateMin: parseInt(p.duration, 10) || undefined,
  };
});

/* --------------------------- schedule (DP packing) -------------------------- */
const studyDays = [];
for (let d = 1; d <= 179; d++) if (d % 7 !== 0) studyDays.push(d);
const N = practice.length;
const D = studyDays.length;
const target = practice.reduce((s, i) => s + i.weight, 0) / D;
const INF = 1e18;
const dp = Array.from({ length: D + 1 }, () => new Array(N + 1).fill(INF));
const par = Array.from({ length: D + 1 }, () => new Array(N + 1).fill(0));
dp[0][0] = 0;
for (let d = 1; d <= D; d++) {
  for (let i = 0; i <= N; i++) {
    if (dp[d - 1][i] >= INF) continue;
    for (let k = 2; k <= 3; k++) {
      if (i + k > N) continue;
      let w = 0;
      for (let j = i; j < i + k; j++) w += practice[j].weight;
      const c = (w - target) ** 2;
      if (dp[d - 1][i] + c < dp[d][i + k]) {
        dp[d][i + k] = dp[d - 1][i] + c;
        par[d][i + k] = i;
      }
    }
  }
}
if (dp[D][N] >= INF) throw new Error('No feasible schedule');
let cursor = N;
const segs = [];
for (let d = D; d >= 1; d--) {
  const s = par[d][cursor];
  segs.push({ day: studyDays[d - 1], items: practice.slice(s, cursor) });
  cursor = s;
}
segs.reverse();
const dayItems = new Map(segs.map((s) => [s.day, s.items]));

/* ------------------------ theory order & attachment ------------------------ */
const theoryRaw = [];
let practiceSeen = 0;
for (const node of all) {
  if (node.layoutType === 'practice') practiceSeen++;
  else if (node.layoutType === 'learning') {
    theoryRaw.push({ node, afterPractice: practiceSeen });
  }
}
const theory = theoryRaw.map((t, i) => {
  const n = t.node;
  return {
    idx: i,
    order: i + 1,
    id: `theory-${String(i + 1).padStart(3, '0')}`,
    name: clean(n.label),
    slug: clean(n.slug),
    afterPractice: t.afterPractice,
    moduleKey: n.path[0],
    subKey: n.path[1] || n.path[0],
    yt: n.yt_video || null,
    blog: n.free_blog_link || null,
  };
});

/* ------------------------------ topic registry ----------------------------- */
const topicByKey = new Map();
const topics = [];
const modulesOut = [];
function topicFor(moduleKey, subKey) {
  const m = MODULE_BY_KEY[moduleKey];
  if (!m) throw new Error('Unknown module: ' + moduleKey);
  const key = `${moduleKey} > ${subKey}`;
  const title = TOPIC_TITLES[key];
  if (!title) throw new Error('Missing topic title mapping for: ' + key);
  const id = `${m.id}--${slugify(title)}`;
  if (!topicByKey.has(id)) {
    const topic = { id, moduleId: m.id, module: m.name, title, path: [m.name, title], order: 0 };
    topicByKey.set(id, topic);
    topics.push(topic);
  }
  return topicByKey.get(id);
}

/* --------------------------------- links ---------------------------------- */
function search(engine, query) {
  return { type: 'search', engine, query, url: searchUrl(engine, query) };
}
function candidate(source, url, expected, fallback) {
  return { type: 'candidate', source, url, expected, ...(fallback ? { fallback } : {}) };
}

function practiceLinks(p) {
  const gQuery = `${p.name} leetcode OR geeksforgeeks`;
  const solve = p.lc
    ? candidate('leetcode', p.lc, p.name, { engine: 'google', query: gQuery })
    : search('google', gQuery);
  const practiceLink = candidate('takeuforward', `https://takeuforward.org/practice/dsa/${encodeURIComponent(p.slug)}`, p.name);
  const tutorial = p.yt
    ? candidate('youtube', p.yt, p.name, { engine: 'youtube', query: `${p.name} takeuforward` })
    : search('youtube', `${p.name} takeuforward`);
  const article = p.blog
    ? candidate('article', `https://takeuforward.org${p.blog}`, p.name, { engine: 'google', query: `${p.name} takeuforward` })
    : search('google', `${p.name} takeuforward`);
  return { solve, practice: practiceLink, tutorial, article };
}
function theoryLinks(t) {
  const tutorial = t.yt
    ? candidate('youtube', t.yt, t.name, { engine: 'youtube', query: `${t.name} takeuforward` })
    : search('youtube', `${t.name} takeuforward`);
  const article = t.blog
    ? candidate('article', `https://takeuforward.org${t.blog}`, t.name, { engine: 'google', query: `${t.name} takeuforward` })
    : search('google', `${t.name} takeuforward`);
  return { tutorial, article };
}

/* ----------------------------- month selection ----------------------------- */
const dayStart = (MONTH - 1) * 30 + 1;
const dayEnd = MONTH * 30;
const mStudyDays = studyDays.filter((d) => d >= dayStart && d <= dayEnd);
const mPractice = mStudyDays.flatMap((d) => dayItems.get(d) || []);
const lastPracticeOrder = mPractice[mPractice.length - 1].order;
const prevLastPracticeOrder = (() => {
  let last = 0;
  for (const d of studyDays) {
    if (d >= dayStart) break;
    for (const p of dayItems.get(d) || []) last = p.order;
  }
  return last;
})();
// This month's theory slice: lessons positioned after the previous month's last
// practice and before this month's last practice. The catalog below is
// cumulative (Months 1..MONTH) so /dsa lists every authored item.
const mTheory = theory.filter((t) => t.afterPractice >= prevLastPracticeOrder && t.afterPractice < lastPracticeOrder);
const catalogPractice = practice.filter((p) => p.order <= lastPracticeOrder);
const catalogTheory = theory.filter((t) => t.afterPractice < lastPracticeOrder);

// attach theory lessons one per study day from the start of the month
const theoryByDay = new Map();
let tCursor = 0;
for (const d of mStudyDays) {
  // theory lessons whose position comes before the day's last problem
  const dayProblems = dayItems.get(d) || [];
  const maxOrder = dayProblems[dayProblems.length - 1].order;
  const list = [];
  while (tCursor < mTheory.length && mTheory[tCursor].afterPractice <= maxOrder && list.length < 2) {
    list.push(mTheory[tCursor].id);
    tCursor++;
  }
  if (list.length) theoryByDay.set(d, list);
}

/* ----------------------------- DSA catalog -------------------------------- */
const items = [];
// first establish topic encounter order over the whole sheet so ids/order stay stable across months
for (const p of practice) topicFor(p.moduleKey, p.subKey);
for (const t of theory) topicFor(t.moduleKey, t.subKey);
topics.forEach((t, i) => (t.order = i + 1));
for (const p of catalogPractice) {
  const topic = topicFor(p.moduleKey, p.subKey);
  const item = {
    id: p.id,
    kind: 'practice',
    order: p.order,
    name: p.name,
    level: p.level,
    difficulty: p.difficulty,
    topicId: topic.id,
    moduleId: topic.moduleId,
    links: practiceLinks(p),
    ...(p.estimateMin ? { estimateMin: p.estimateMin } : {}),
  };
  if (p.dupOf !== null) item.duplicateOf = practice[p.dupOf].id;
  items.push(item);
}
for (const t of catalogTheory) {
  const topic = topicFor(t.moduleKey, t.subKey);
  items.push({
    id: t.id,
    kind: 'theory',
    order: t.order,
    name: t.name,
    level: null,
    difficulty: null,
    topicId: topic.id,
    moduleId: topic.moduleId,
    links: theoryLinks(t),
  });
}
items.sort((a, b) => (a.kind === b.kind ? a.order - b.order : a.kind === 'practice' ? -1 : 1));
const usedTopics = topics.filter((t) => items.some((it) => it.topicId === t.id));
for (const m of MODULES) {
  if (usedTopics.some((t) => t.moduleId === m.id)) {
    modulesOut.push({ id: m.id, name: m.name, order: MODULES.indexOf(m) + 1, description: m.description });
  }
}

const sheet = {
  generatedAt: new Date().toISOString(),
  source: {
    name: "Striver's A2Z sheet (takeuforward.org)",
    url: 'https://takeuforward.org/dsa/strivers-a2z-sheet-learn-dsa-a-to-z',
    countNote: 'Verified 2026-12-18: 495 items = 453 practice problems + 42 theory lessons; 16 contest entries excluded; 15 repeat practice entries collapsed as revisits.',
  },
  modules: modulesOut,
  topics: topics.filter((t) => items.some((it) => it.topicId === t.id)),
  items,
};

/* ------------------------------ project wiring ----------------------------- */
const projectById = new Map(projects.map((p) => [p.id, p]));
const taskByProjectDay = new Map();
for (const p of projects) {
  for (const t of p.tasks || []) taskByProjectDay.set(`${p.id}::${t.day}`, t.id);
}

/* ------------------------------ subject wiring ----------------------------- */
const subjectTopicsByDay = new Map();
for (const s of subjects) {
  if (!s.available) continue;
  for (const tp of s.topics || []) {
    for (const d of tp.scheduledDays || []) {
      if (!subjectTopicsByDay.has(d)) subjectTopicsByDay.set(d, []);
      subjectTopicsByDay.get(d).push({ subjectId: s.id, topicId: tp.id });
    }
  }
}
const subjectStartDay = new Map(subjects.filter((s) => s.available).map((s) => [s.id, s.startDay]));

/* -------------------------------- days ------------------------------------ */
const MONTH_GOALS = {
  1: [
    'Get comfortable writing and running Python, using Git, and calling APIs.',
    'Understand what an LLM is, how embeddings work, and how RAG fits together.',
    'Solve all 78 Month 1 DSA problems — pattern printing, basic maths, basic arrays/strings/recursion, sorting and first array patterns.',
    'Start Project 1: choose the product, pull its docs and GitHub issues, and get the first clean chunks stored.',
    'Finish OS topics on processes, threads, scheduling, synchronization and deadlocks.',
  ],
  2: [
    'Ship Project 1 with measured evaluation, production hardening, a live deployment and 5+ real user feedbacks.',
    'Be able to walk through the RAG support assistant end to end: ingestion, retrieval, generation, evaluation numbers and trade-offs.',
    'Finish OS: memory allocation and fragmentation, paging and the TLB, virtual memory and page replacement, thrashing, file systems and disk scheduling.',
    'Learn DBMS foundations: ER modelling, keys and constraints, normalization to BCNF, transactions, ACID and concurrency control.',
    'Index like an engineer: B+ trees, clustered vs non-clustered indexes, and how to read a query execution plan.',
  ],
  3: [
    'Start Project 2: pull real failed GitHub Actions runs, label an eval set and beat a non-LLM rule baseline.',
    'Build a LangGraph triage graph that classifies failures and drafts a fix — behind a checkpointed human approval gate.',
    'Solve the recursion, linked list, bit manipulation and greedy block: 76 problems (73 new + 3 revisits) plus 7 theory lessons.',
    'Finish DBMS & SQL: joins, aggregation, subqueries, CTEs, window functions and the 20 must-know query patterns.',
    'Learn Computer Networks from OSI and subnetting to TCP, DNS, HTTP/TLS and sockets.',
  ],
  4: [
    'Make Project 2 reliable: retries, rate limits, caching, cost tracking, observability and restart-safe idempotent actions.',
    'Measure Project 2 against the labelled eval set: accuracy, retrieval, usefulness, latency and cost, with ablations and a baseline.',
    'Triage real failed runs in public repositories, collect maintainer feedback and ship the case study, README and resume bullet.',
    'Solve the Sliding Window, Stacks & Queues and Binary Trees block: 73 problems plus 3 theory lessons — and finish Greedy.',
    'Finish Computer Networks, complete Object-Oriented Programming and start Low-Level Design.',
  ],
  6: [
    'Ship Project 3: the PR reviewer is evaluated on the frozen corpus, deployed on real repositories, and its case study, README, demo and resume bullet quote only measured numbers.',
    'Solve the last 74 problems (73 new + 1 revisit): the Graphs tail (5), the full Dynamic Programming block (52), Tries (6), advanced string algorithms (8) and the Sieve/number-theory finish (3).',
    'Finish High-Level Design: APIs, rate limiting, caching, CDNs, SQL at scale, NoSQL, messaging, consistency and reliability, then four classic designs — URL shortener, news feed, chat and video streaming.',
    'Sit 4 timed mocks — HLD design, timed DSA, Project 3 deep-dive and a second HLD design — and the final full mock on Day 180: 2 DSA problems + 1 system design + 1 project deep-dive.',
    'Move into interview mode: re-solve starred problems on revision days, clear the backlog and rehearse every project trade-off and resume number aloud.',
  ],
};
const MONTH_META = {
  1: { title: 'Foundations & first contact with AI', subtitle: 'Days 1-30 · Weeks 1-4', theme: 'Python, Git, APIs, FastAPI, LLM basics and the first 78 DSA problems; OS starts on Day 15.' },
  2: { title: 'RAG support assistant ships · OS & DBMS', subtitle: 'Days 31-60 · Weeks 5-8', theme: 'Project 1 is evaluated, deployed and put in front of real users; OS finishes and DBMS & SQL runs.' },
  3: { title: 'CI/CD triage agent begins · Linked list, bits, greedy, CN', subtitle: 'Days 61-90 · Weeks 9-12', theme: 'Project 2 starts from real failed GitHub Actions runs; linked lists, bits and greedy; Computer Networks runs.' },
  4: { title: 'CI/CD triage agent ships · Stack, trees, OOP, LLD', subtitle: 'Days 91-120 · Weeks 13-16', theme: 'Project 2 completes with a human approval gate and measured evaluation; stacks, trees and OOP / LLD start.' },
  5: { title: 'Multi-agent PR reviewer begins · Graphs, heaps, LLD, HLD', subtitle: 'Days 121-150 · Weeks 17-21', theme: 'Project 3 begins as a GitHub App; graphs, BST and heaps; LLD finishes, HLD starts; mock interviews begin.' },
  6: { title: 'DP, Project 3 ships & final mock', subtitle: 'Days 151-180 · Weeks 22-26', theme: 'Project 3 is evaluated, deployed and shipped; the full dynamic programming block, tries, advanced strings and number theory; HLD finishes on Day 165; 4 timed mocks and the final full mock on Day 180.' },
};

// Timed mock interviews run on revision days from Month 5 onward; Day 180 is the full final mock.
const MOCKS = {
  126: { id: 'mock-126', type: 'dsa', title: 'Mock 1 · Timed DSA', minutes: 30 },
  133: { id: 'mock-133', type: 'design', title: 'Mock 2 · LLD design', minutes: 30 },
  140: { id: 'mock-140', type: 'project', title: 'Mock 3 · Project 3 deep-dive', minutes: 30 },
  147: { id: 'mock-147', type: 'dsa', title: 'Mock 4 · Timed DSA', minutes: 30 },
  154: { id: 'mock-154', type: 'design', title: 'Mock 5 · HLD design', minutes: 45 },
  161: { id: 'mock-161', type: 'dsa', title: 'Mock 6 · Timed DSA', minutes: 45 },
  168: { id: 'mock-168', type: 'project', title: 'Mock 7 · Project 3 deep-dive', minutes: 45 },
  175: { id: 'mock-175', type: 'design', title: 'Mock 8 · HLD design', minutes: 45 },
  180: { id: 'mock-180', type: 'full', title: 'Final mock · Full interview loop', minutes: 150 },
};

const days = [];
const warnings = [];
for (let d = dayStart; d <= dayEnd; d++) {
  const week = Math.ceil(d / 7);
  const month = MONTH;
  const isRevision = d % 7 === 0 && d < 180;
  const isFinal = d === 180;
  const kind = isFinal ? 'final' : isRevision ? 'revision' : 'study';
  const projectId = d <= 10 ? 'foundations' : d <= 60 ? 'support-assistant' : d <= 120 ? 'ci-triage' : 'pr-reviewer';

  if (kind !== 'study') {
    const from = Math.max(1, d - 6);
    const revProblems = [];
    for (let x = from; x < d; x++) {
      for (const it of dayItems.get(x) || []) if (it.dupOf === null) revProblems.push(it.id);
    }
    const mock = MOCKS[d];
    const baseRule =
      kind === 'final'
        ? 'Timed full mock (150 min): 2 DSA problems + 1 system design + 1 project deep-dive. Then review every mistake.'
        : `Re-solve every starred problem from Days ${from}-${d - 1} without notes, re-explain the rest aloud, then clear any backlog.`;
    const revisionRule = mock && kind !== 'final' ? `${baseRule} Then sit ${mock.title} (${mock.minutes} min) under a timer and log your score and next drill.` : baseRule;
    if (!mock) warnings.push(`No mock scheduled for ${kind} day ${d}`);
    const hours =
      kind === 'final'
        ? { dsa: 1.5, project: 0.5, subject: 0, mock: 2.5, total: 4.5 }
        : mock && mock.minutes !== 30
          ? { dsa: 2.25, project: 1, subject: 0, mock: 0.75, total: 4 }
          : mock
            ? { dsa: 2.5, project: 1, subject: 0, mock: 0.5, total: 4 }
            : { dsa: 2.75, project: 1.25, subject: 0, total: 4 };
    days.push({
      day: d,
      week,
      month,
      kind,
      title: kind === 'final' ? 'Final mock & review' : mock ? 'Revision, backlog & mock' : 'Revision & backlog',
      focus:
        kind === 'final'
          ? `Full interview simulation (${mock.title}, ${mock.minutes} min) · revisit every starred problem · finalise resume bullets with measured numbers`
          : mock
            ? `Revise Days ${from}-${d - 1} · re-solve starred problems · clear backlog before Day ${d + 1} · ${mock.title} (${mock.minutes} min)`
            : `Revise Days ${from}-${d - 1} · re-solve starred problems · clear backlog before Day ${d + 1}`,
      dsa: {
        problemIds: [],
        revisitIds: [],
        theoryIds: [],
        revisionProblemIds: revProblems,
        revisionRule,
        weight: 0,
      },
      project: { projectId, taskIds: [], buffer: true },
      ...(mock ? { mock } : {}),
      hours,
    });
    continue;
  }

  const todays = dayItems.get(d) || [];
  const topicTitles = [];
  for (const p of todays) {
    const tp = topicFor(p.moduleKey, p.subKey);
    if (!topicTitles.includes(tp.title)) topicTitles.push(tp.title);
  }
  const newIds = todays.filter((p) => p.dupOf === null).map((p) => p.id);
  const revisitIds = todays.filter((p) => p.dupOf !== null).map((p) => p.id);
  const theoryIds = theoryByDay.get(d) || [];
  const weight = Number(todays.reduce((s, p) => s + p.weight, 0).toFixed(1));

  // project
  const taskId = taskByProjectDay.get(`${projectId}::${d}`);
  if (!taskId) warnings.push(`No project task for ${projectId} on day ${d}`);
  const project = taskId ? { projectId, taskIds: [taskId] } : { projectId, taskIds: [], buffer: true };

  // subject
  const subjList = subjectTopicsByDay.get(d) || [];
  let subject;
  let subjectHours = 0;
  if (subjList.length) {
    const subjectId = subjList[0].subjectId;
    subject = {
      subjectId,
      topicIds: subjList.filter((s) => s.subjectId === subjectId).map((s) => s.topicId),
      ...(subjectStartDay.get(subjectId) === d ? { oneShotDay: true } : {}),
    };
    subjectHours = 0.5;
  }

  // hours
  let dsaH, projectH;
  if (d < 11) {
    dsaH = 2.75;
    projectH = 1.75;
  } else {
    dsaH = 3.0;
    projectH = subject ? 1.0 : 1.5;
  }
  const total = Number((dsaH + projectH + subjectHours).toFixed(2));

  const title =
    topicTitles.length <= 2 ? topicTitles.join(' → ') : `${topicTitles[0]} → ${topicTitles[topicTitles.length - 1]}`;
  const focus = todays.map((p) => p.name).join(' · ');

  days.push({
    day: d,
    week,
    month,
    kind,
    title,
    focus,
    dsa: { problemIds: newIds, revisitIds, theoryIds, weight },
    project,
    ...(subject ? { subject } : {}),
    hours: { dsa: dsaH, project: projectH, subject: subjectHours, total },
  });
}

const monthData = {
  month: MONTH,
  ...MONTH_META[MONTH],
  dayStart,
  dayEnd,
  goals: MONTH_GOALS[MONTH],
  days,
};

fs.writeFileSync('src/data/dsa-sheet.json', JSON.stringify(sheet, null, 1));
fs.writeFileSync(`src/data/months/month-${MONTH}.json`, JSON.stringify(monthData, null, 1));

const lv = {};
for (const p of mPractice) lv[p.difficulty] = (lv[p.difficulty] || 0) + 1;
console.log(`Month ${MONTH}: ${days.length} days (${days.filter((d) => d.kind === 'study').length} study, ${days.filter((d) => d.kind !== 'study').length} revision)`);
console.log(`Practice: ${mPractice.length} (new ${mPractice.filter((p) => p.dupOf === null).length}, revisits ${mPractice.filter((p) => p.dupOf !== null).length}) ${JSON.stringify(lv)}`);
console.log(`Theory: ${mTheory.length}; catalog items: ${items.length} (${catalogPractice.length} practice + ${catalogTheory.length} theory); topics: ${sheet.topics.length}; modules: ${sheet.modules.length}`);
console.log('Units/day avg:', (mPractice.reduce((s, p) => s + p.weight, 0) / (days.filter((d) => d.kind === 'study').length)).toFixed(2));
if (warnings.length) console.log('WARNINGS:\n' + warnings.join('\n'));
