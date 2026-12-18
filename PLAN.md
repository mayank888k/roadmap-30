# 6-Month Roadmap to Crack 30+ LPA — Step 1 proposal

> Status: **awaiting approval**. Nothing is built yet. This file is the
> month-by-month outline and data schema you asked to see first.

---

## 0. What was checked before writing this proposal

| Check | Result |
|---|---|
| Striver A2Z page opened (`takeuforward.org/dsa/strivers-a2z-sheet-learn-dsa-a-to-z`) | HTTP 200, sheet data embedded in the page. **Current count: 495 items = 453 practice problems + 42 learning (theory) lessons** across 19 modules + "Beginner Problems". 16 contest entries are excluded (not problems). |
| Your "about 474" note | The sheet has grown. 495 is the verified current count. After collapsing repeat entries (see below) there are **438 unique problems to solve + 15 scheduled revisits**. |
| Duplicate entries inside the sheet | 15 practice entries point at a LeetCode problem that already appeared earlier in the sheet (e.g. *Subsets I* is also *Power Set* and *Power Set (Bit Manipulation)*; *Course Schedule I* appears 3×). They stay in their original position, but render as **revisit** chips linked to the first occurrence's checkbox, so progress is counted once. |
| LeetCode links in sheet | 289 of 453 practice items have a LeetCode link (274 unique). **164 have none** — they are takeUforward's own judge problems. |
| takeUforward practice URL pattern | `https://takeuforward.org/practice/dsa/<slug>` returns 200 with the matching problem title (tested on `reverse-a-number`, `count-all-digits-of-a-number`, `pattern-1`, `two-sum`). Every practice item gets this verified fallback link when there is no LeetCode link. |
| YouTube tutorials in sheet | 369 of 495 items carry a takeUforward YouTube link. **107 practice items and 19 theory items have none** → they get a generated **YouTube search link** ("Search YouTube") and are listed in `MISSING_LINKS.md`. No video ID is ever guessed. |
| **Search-link fallbacks (your rule)** | Wherever an outbound link is absent from the sheet, fails verification or has no verified replacement: a **missing practice / LeetCode / GFG link → Google search link** (`google.com/search?q=<problem name> leetcode OR geeksforgeeks`); a **missing tutorial / docs video → YouTube search link** (`youtube.com/results?search_query=<name> takeuforward` / `<topic> tutorial`). Search links are marked `type: "search"` in the data, rendered distinctly from verified links, never counted as verified, and listed in `MISSING_LINKS.md` with the URL that was tried. |
| YouTube verification method | `youtube.com/oembed` returns title + channel for each video ID (tested). Each link is opened individually and its title/channel is matched to the topic. |
| LeetCode verification method | LeetCode GraphQL `question(titleSlug)` returns title, difficulty and `isPaidOnly` (tested: `two-sum` → "Two Sum", Easy). Links to premium-only problems are flagged. |
| Krish Naik Agentic AI starting video | Verified: `https://youtu.be/rV3HJ4LEZ7k` → "Complete Agentic AI Course In 10 Hours- Langchain, Langgraph, RAG,Vectorless RAG, Guardrails,Evals" by **Krish Naik**. Used as the Project 1 starting point. |
| Instagram handle | `https://www.instagram.com/monkeytalks.json` → HTTP 200 (title "Instagram"; profile body is behind Instagram's login wall, so it is recorded as *user-provided, HTTP 200, title generic*). Shown in the header of every page. |

---

## 1. Scheduling rules the generator enforces

- **180 days · 26 weeks · 6 months of 30 days.** You pick a start date; all real dates derive from it.
- **Revision days: every 7th day** — days 7, 14, 21, …, 175 (25 days). No new DSA problems; DSA revision + backlog. **Day 180** is the final full mock/review.
- **Study days: 154** (26 / 26 / 26 / 25 / 26 / 25 per month).
- **DSA every study day.** Ordered strictly by A2Z sheet order (already prerequisite-ordered).
  - Workload unit: `basic = 0.8`, `core = 1.0`, `pro = 1.4`. Total = **483 units → 3.14 units/day**.
  - A dynamic-programming pass over the ordered list partitions it into 154 consecutive blocks of **2 or 3 problems** (145 days × 3, 9 days × 2, the 2-problem days being the heaviest `pro` clusters) minimising squared deviation from the daily target. No day gets 1 problem and no day gets 4.
  - **42 theory lessons** are attached in A2Z order to the day their section starts (watch/read slot inside the DSA hours).
- **Projects** run in the project slot of every study day (and a light task on revision days so momentum never breaks). Foundations D1–10, Project 1 D11–60, Project 2 D61–120, Project 3 D121–175, release/demo D176–180.
- **Subjects** run in the subject slot on study days from D15 to D175: OS → DBMS & SQL → CN → OOP → LLD → HLD. One topic per study day, each with 5–8 hidden-until-clicked interview Q&As; one YouTube one-shot per subject (verified).
- **Mock interviews**: revision days in months 5–6 (D126, 133, 140, 147, 154, 161, 168, 175) alternating timed DSA mocks / system-design or project deep-dives, plus the Day 180 full mock. Results saved in progress.
- **Missed days**: the app computes `expected day` from the start date. If you are behind it offers **"Shift plan forward by N days"** (moves the start date forward, nothing piles up), **"Catch up"** (keep dates, shows backlog) or lets you start today. Shifts are logged.
- **Hours per day (study):** DSA 3.0 h · Project 1.0–1.25 h · Subject 0.5 h = **4.5–4.75 h**.
  **Revision day:** DSA revision/backlog 2.5 h · Project 1.0 h · (M5–M6 mock 0.5 h) = **3.5–4.5 h**.

---

## 2. Month-by-month outline

### Month 1 — Foundations & first contact with AI  (Days 1–30 · W1–W4 · 26 study days, 4 revision)
- **DSA (78 problems):** A2Z *Beginner Problems* (60 — patterns, basic maths, arrays, hashing, strings, basic recursion, C++/Java/Python/JS basics lessons) + *Sorting* (7) + first 11 of *Arrays* (Fundamentals + Logic Building). 2.62 units/day — lightest month on purpose, to absorb Python + tooling setup.
- **Projects:** **Foundations D1–10** — Python basics, data structures, typing/OOP, files/JSON/env, Git & GitHub, HTTP/REST/APIs, FastAPI, LLM basics (tokens, prompts, embeddings, RAG, tool calling, limits), Agentic AI overview with Krish Naik's 10-hour course. **Project 1 starts D11** (pick product, GitHub/docs ingestion).
- **Subjects:** **OS** starts D15 (processes vs threads, process states, context switching, CPU scheduling).
- **Mocks:** none.

### Month 2 — RAG support assistant ships · OS & DBMS  (Days 31–60 · W5–W8 · 26 study days, 4 revision)
- **DSA (75):** rest of *Arrays* (21) + *Hashing* (5) + *Binary Search* (32 — all of it, 12 pro) + *Strings (Basic & Medium)* (7) + first 10 of *Recursion*. 3.12 units/day.
- **Projects:** **Project 1 — Support Assistant (RAG, LangChain)** builds, evaluates, deploys, gets ≥5 real-user feedbacks, ships README + resume bullet with measured numbers (done by D60).
- **Subjects:** OS finishes D42 (synchronization, semaphores, deadlock, paging/segmentation, virtual memory, page replacement, file systems, I/O). **DBMS & SQL** D43–60 (architecture, ER, keys, normalization, transactions/ACID, concurrency control, indexing, joins, aggregation, subqueries/CTEs/window functions).
- **Mocks:** none.

### Month 3 — CI/CD triage agent begins · Linked list, bits, greedy, CN  (Days 61–90 · W9–W12 · 26 study days, 4 revision)
- **DSA (76):** rest of *Recursion* (11 — subsequences, N-Queens, Sudoku, word search, rat in a maze) + *Linked-List* (43 — single, doubly, hard FAQ) + *Bit Manipulation* (13) + first 9 of *Greedy*. 3.03 units/day.
- **Projects:** **Project 2 — CI/CD Failure Triage Agent (LangGraph)** starts D61: GitHub Actions log ingestion from real failed runs, LangGraph state machine, retrieval over past failures, draft-fix + **human approval gate**, checkpointing.
- **Subjects:** DBMS & SQL finishes D70 (SQL practice sets: DDL/DML, views, 20 must-know queries). **Computer Networks** D71–90 (OSI/TCP-IP, data link, Ethernet/ARP, IP/subnetting/CIDR, routing/NAT, TCP vs UDP, handshakes, congestion control, DNS/HTTP/TLS, HTTP versions, sockets).
- **Mocks:** none.

### Month 4 — CI/CD triage agent ships · Stack, trees, OOP, LLD start  (Days 91–120 · W13–W16 · 25 study days, 5 revision)
- **DSA (73):** rest of *Greedy* (5) + *Sliding Window / 2 Pointer* (12) + *Stack / Queues* (30 — implementation, conversions, monotonic stack, LRU/LFU) + first 26 of *Binary Trees*. 3.25 units/day.
- **Projects:** **Project 2** completes D120: prompt-injection defenses for untrusted logs, rate-limit/backoff, eval set of real failed runs with labelled root causes, ≥5 repos/users feedback, deploy, README + resume bullet with measured numbers.
- **Subjects:** **Computer Networks** finishes D98 (numericals, socket programming questions). **OOP** D99–119 (pillars, inheritance/polymorphism, vtable, interfaces vs abstract, composition, SOLID, UML, exception handling). **LLD** starts D120 (approach + drill of SOLID in code).
- **Mocks:** none.

### Month 5 — Multi-agent PR reviewer begins · Graphs, BST, heaps, LLD, HLD start  (Days 121–150 · W17–W21 · 26 study days, 4 revision)
- **DSA (77):** rest of *Binary Trees* (5) + *Binary Search Trees* (14) + *Heaps* (19) + first 39 of *Graphs* (BFS/DFS, cycles, topological sort, Dijkstra, Bellman-Ford, Floyd-Warshall, MST/DSU). 3.32 units/day.
- **Projects:** **Project 3 — Multi-agent PR Reviewer (GitHub App, LangGraph)** starts D121: GitHub App registration + JWT/installation tokens + webhook, supervisor → bug / security / tests agents, inline comment posting, dedupe, prompt-injection defenses for untrusted PR text.
- **Subjects:** **LLD** finishes D147 (strategy, factory, observer, decorator, singleton, builder, adapter/facade, UML diagrams, parking lot, Splitwise, elevator, rate limiter, logger, chess, BookMyShow, ATM, LRU, concurrency in LLD). **HLD** starts D148 (framework, capacity estimation, back-of-envelope).
- **Mocks:** **4 mocks** on D126, D133, D140, D147 (DSA timed ↔ design/project deep-dive).

### Month 6 — Finish graphs/DP, ship PR reviewer, interview mode  (Days 151–180 · W22–W26 · 25 study days + Day 180, 4 revision)
- **DSA (74):** rest of *Graphs* (5) + ***Dynamic Programming* (52 — full)** + *Tries* (6) + *Strings (Advanced Algo)* (8) + *Maths* (3). 3.50 units/day — **heaviest DSA month**; project slot is kept at ~1 h and subjects are revision-oriented.
- **Projects:** **Project 3** completes by D175 (evaluation on real PRs, measured precision/recall, false-positive rate, p95 latency, cost/PR, ≥5 repos/users feedback, deploy). **D176–180:** open-source release, README + demo video, resume bullets filled with measured numbers only, final full mock (D180).
- **Subjects:** **HLD** finishes D175 (load balancers, CDN, caching, SQL vs NoSQL, sharding, replication, CAP, queues/Kafka, URL shortener, rate limiter, Twitter feed, WhatsApp, YouTube, Uber, e-commerce, observability, security). D176–179: subject rapid revision (no new topics).
- **Mocks:** **4 mocks** on D154, D161, D168, D175 + **final full mock D180**.

### Totals
| Month | Days | Study days | DSA problems | Units/day | Project focus | Subjects | Mocks |
|---|---|---|---|---|---|---|---|
| 1 | 1–30 | 26 | 78 | 2.62 | Foundations + P1 start | OS (start) | 0 |
| 2 | 31–60 | 26 | 75 | 3.12 | P1 ships | OS → DBMS & SQL | 0 |
| 3 | 61–90 | 26 | 76 | 3.03 | P2 start | DBMS → CN | 0 |
| 4 | 91–120 | 25 | 73 | 3.25 | P2 ships | CN → OOP → LLD start | 0 |
| 5 | 121–150 | 26 | 77 | 3.32 | P3 start | LLD → HLD | 4 |
| 6 | 151–180 | 25 + final | 74 | 3.50 | P3 ships + release | HLD + revision | 4 + final |
| **Total** | **180** | **154 + Day 180** | **453** | **3.14 avg** | 3 projects | 6 subjects | **9** |

---

## 3. Track 2 — projects in detail

All three follow your rules: real data, deployed on free tiers, explicit failure/rate-limit
handling, auth where needed, prompt-injection defenses, cost + latency tracking, an evaluation
set with measured results, feedback from ≥5 real users or repositories, only current
LangChain/LangGraph APIs (verified against official docs when each month is built), and a
resume bullet that may only quote numbers actually measured.

### Foundations (D1–10) — 9 study days, one task + tutorial links per day
Topics in order: Python setup & syntax → built-in data structures → functions/OOP/typing/errors → files, JSON, env vars, `httpx`/`requests` → Git & GitHub → HTTP/REST/auth → FastAPI → LLM basics → Agentic AI overview (Krish Naik, `youtu.be/rV3HJ4LEZ7k`).

### Project 1 — Support Assistant for an open-source product · RAG · LangChain (D11–60)
- **Problem:** users of a real open-source product ask questions scattered across its docs and GitHub issues. Build an assistant that answers only from those sources, cites the exact doc page / issue for every claim, says "I don't know" when evidence is thin, and collects thumb-up/down + comment feedback.
- **Data:** markdown docs from a real OSS repository + its real GitHub issues via REST API (product chosen & recorded on D11).
- **Architecture:** ingest → chunk → embed → vector store (pgvector on a free Postgres tier or Qdrant/Chroma) → retrieve + rerank → answer with citations → self-check / refusal → feedback store (Postgres/SQLite) → FastAPI service + minimal web UI → deployed on a free tier (Render/Fly/HF Spaces) → dashboards for cost & latency.
- **Non-demo requirements:** eval set of 40–60 real questions from docs/issues with expected source(s) + expected refusal cases; measured citation accuracy, answer correctness, refusal accuracy; prompt-injection tests (instructions embedded in docs/issues must not be followed); retry/backoff on provider 429s; auth on ingestion/admin routes; per-request token/$/latency logging.
- **Done criteria (D60):** public URL; eval report in README; ≥5 real users tested with feedback recorded; injection test suite passing; p50/p95 latency and cost per query reported; resume bullet with only measured numbers.
- **Costs:** free tiers only; README states the exact free-tier limits and what a paid tier would cost.

### Project 2 — CI/CD Failure Triage Agent · LangGraph (D61–120)
- **Problem:** failed GitHub Actions runs are triaged by hand. Build an agent that reads failed job logs, identifies the likely root cause, finds similar past failures/issues, drafts a fix (suggested diff + comment), and **posts only after a human approves**.
- **Data:** real failed workflow runs from public repositories via the GitHub Actions API + past issues. A labelled eval set of real failed runs with root causes.
- **Architecture:** LangGraph `StateGraph` with explicit states (ingest → parse/summarise logs → failure classification → retrieve similar failures → root-cause hypothesis → draft fix → `interrupt()` for human approval → post / abort), checkpointer (SQLite or free Postgres) so approvals survive restarts, retry/backoff nodes and rate-limit handling for the GitHub API.
- **Non-demo requirements:** logs are untrusted input → prompt-injection defenses; approval gate before any write; measured top-1 root-cause accuracy and acceptance rate on the eval set; latency and cost per triage; ≥5 repositories/users giving feedback; deployed (public endpoint or installable GitHub workflow); README + resume bullet with measured numbers.

### Project 3 — Multi-agent PR Reviewer · GitHub App · LangGraph (D121–175)
- **Problem:** a GitHub App that reviews real pull requests. Separate specialist agents for **bugs**, **security** and **tests** run under a supervisor, aggregate findings, and post inline comments on the correct lines.
- **Architecture:** GitHub App (webhook → JWT → installation access token, least-privilege permissions) → verified webhook receiver → LangGraph supervisor graph → bug / security / tests agents → aggregation + dedupe + severity → inline review comments. Deployed on a free tier.
- **Non-demo requirements:** PR text and code are untrusted (injection defenses); rate-limit & retry handling; evaluation on real PRs against a labelled set of known review findings (precision/recall/false-positive rate); latency and cost per PR; ≥5 repositories/users feedback; installed and working on real PRs; README + demo; resume bullet with measured numbers.

---

## 4. Track 3 — core subjects (one YouTube one-shot each, verified at build time)

| Order | Subject | Days | Topics (one per study day) |
|---|---|---|---|
| 1 | **OS** | 15–42 | Intro & OS types · processes vs threads · process states & PCB · context switching · CPU scheduling algorithms · synchronization (mutex, spinlocks) · semaphores & classic problems · deadlock (conditions, prevention, Banker's) · contiguous memory & fragmentation · paging, segmentation & TLB · virtual memory & page replacement · thrashing, file systems, disk scheduling |
| 2 | **DBMS & SQL** | 43–70 | DBMS vs files, 3-schema architecture · ER modelling · keys & constraints · normalization 1NF–BCNF · transactions & ACID · concurrency control (locks, 2PL, isolation levels) · indexing (B+ tree, clustered) · query execution & optimization · JOINs · GROUP BY/HAVING & aggregates · subqueries, CTEs, window functions · DDL/DML/views/triggers + 20 must-know SQL queries |
| 3 | **Computer Networks** | 71–98 | OSI vs TCP/IP · network types & topologies · data link, framing, error detection · MAC, Ethernet, switching, ARP · IP addressing, subnetting, CIDR · routing basics & NAT · TCP vs UDP, handshakes · flow & congestion control · DNS, HTTP/HTTPS, TLS · HTTP/1.1 vs 2 vs 3, cookies, CORS · SMTP/IMAP/FTP/DHCP · sockets, ports & numericals |
| 4 | **OOP** | 99–119 | OOP vs procedural · class & object · encapsulation & abstraction · inheritance types · polymorphism, overloading vs overriding · constructors, `this`/`static` · access modifiers, abstract/final/friend · interface vs abstract class · composition vs inheritance · SOLID (5 topics in one) · association/aggregation/composition & UML · exception handling · vtable, shallow vs deep copy, diamond problem |
| 5 | **LLD** | 120–147 | LLD framework & SOLID in code · strategy · factory · observer · decorator · singleton & thread-safe singleton · builder · adapter/facade · UML class & sequence diagrams · parking lot · Splitwise · elevator · rate limiter · logger · chess · BookMyShow · ATM · LRU cache · concurrency in LLD (19 topics → revision days absorb) |
| 6 | **HLD** | 148–175 | HLD framework · capacity estimation & back-of-envelope · load balancers · CDN & caching · SQL vs NoSQL, sharding, replication · CAP & consistency patterns · message queues & Kafka basics · URL shortener · rate limiter · Twitter/X feed · WhatsApp chat · YouTube streaming · Uber ride-hailing · e-commerce/notifications · observability & reliability · security basics |

Each topic carries 5–8 interview questions with concise answers that stay hidden until clicked.
Each subject has one verified YouTube one-shot video pinned at the top of its page (title, channel and video ID checked individually; if no suitable one is verifiable it shows a **"Search YouTube"** link instead — `youtube.com/results?search_query=<subject> one shot` — and is listed in `MISSING_LINKS.md`).

---

## 5. Data schema

Content is typed JSON, completely separate from the UI. Month files are dynamically
imported (lazy-loaded per month); the DSA catalog is on its own route chunk.

```
src/data/
  schema.ts                 # all TypeScript interfaces below (source of truth)
  site.json                 # title, Instagram handle/URL, accent, hours, links
  plan.json                 # months, weeks, revision rule, milestones
  dsa-sheet.json            # 453 practice entries + 42 theory entries, A2Z order
  projects.json             # foundations + 3 projects (incl. daily tasks)
  subjects.json             # 6 subjects, topics, Q&A, one-shot video
  months/
    month-1.json … month-6.json   # PlanDay[] — lazy-loaded on demand
  index.ts                  # typed loaders: loadMonth(n) => import(...)
```

### 5.1 Core types (`schema.ts`)

```ts
export type DayKind = 'study' | 'revision' | 'final';
export type A2ZLevel = 'basic' | 'core' | 'pro';
export type Difficulty = 'Easy' | 'Medium' | 'Hard';

/** Every outbound link is either verified (opened + title checked) or a generated
 *  search fallback for a link that is absent / failed verification. */
export type ResolvedLink =
  | { type: 'verified'; url: string;
      source: 'leetcode' | 'geeksforgeeks' | 'takeuforward' | 'youtube' | 'docs' | 'article';
      title?: string;        // actual title returned when opened
      channel?: string;      // YouTube channel / site name
      premium?: boolean;     // LeetCode premium-only flag
      checkedOn: string }    // ISO date of the actual check
  | { type: 'search'; engine: 'google' | 'youtube'; query: string; url: string
      // url = https://www.google.com/search?q=<query>
      //    or https://www.youtube.com/results?search_query=<query>
      // never counted as verified; listed in MISSING_LINKS.md with what was tried
    };

export interface DsaTopic {          // our own display taxonomy (not TUF labels/ids)
  id: string;               // "arrays-patterns-2"
  moduleId: string;         // "arrays"
  module: string;           // "Arrays"
  title: string;            // "Pattern building II"
  path: string[];           // ["Arrays", "Pattern building II"]
  order: number;
}

export interface DsaProblem {
  id: string;               // "dsa-0042"  (our id, practice)
  kind: 'practice' | 'theory';
  order: number;            // position in the sheet sequence (1..453 practice, 1..42 theory)
  name: string;             // problem name (trimmed sheet label)
  sourceSlug: string;       // stored only to build/verify source URLs — never displayed
  level: A2ZLevel | null;   // sheet tag (null for theory)
  difficulty: Difficulty | null; // basic→Easy, core→Medium, pro→Hard
  topicId: string;
  moduleId: string;
  links: {
    solve: ResolvedLink;    // LeetCode (verified) → else Google search "… leetcode OR geeksforgeeks"
    practice?: ResolvedLink;// our verified takeUforward practice URL when it resolves 200
    tutorial: ResolvedLink; // YouTube video (verified) → else YouTube search "… takeuforward"
    article?: ResolvedLink;// editorial/blog (verified) when present
  };
  duplicateOf?: string;     // id of first occurrence (revisit, tracked once)
  scheduledDay?: number;    // first-occurrence day (generated)
  revisionDays?: number[];  // spaced-repetition revisits generated later
}

export interface TheoryLesson {        // the 42 learning lessons
  id: string; kind: 'theory'; order: number; name: string; sourceSlug: string;
  topicId: string; moduleId: string;
  links: { tutorial: ResolvedLink; article?: ResolvedLink; practice?: ResolvedLink };
}

export interface DayDsa {
  problemIds: string[];      // ≤3 canonical ids (revisits appear as duplicateOf others)
  revisitIds: string[];      // duplicate entries scheduled this day (linked to canonical)
  theoryIds: string[];       // theory lessons attached to this day
  revisionProblemIds: string[]; // only on revision days: spatial-repetition picks
  revisionRule?: string;     // e.g. "Revise Days 1–6 core/pro + starred + backlog"
  weight: number;            // units for this day (for balance display)
}

export interface PlanDay {
  day: number;               // 1..180
  week: number;              // 1..26
  month: number;             // 1..6
  kind: DayKind;             // day % 7 === 0 && day < 180 → revision; 180 → final
  title: string;             // "Arrays · FAQs (Medium)"
  focus: string;             // one-line summary of the day
  dsa: DayDsa;
  project?: {
    projectId: 'foundations' | 'support-assistant' | 'ci-triage' | 'pr-reviewer';
    taskIds: string[];       // ids inside projects.json
    light?: boolean;         // true on revision days
  };
  subject?: {
    subjectId: 'os' | 'dbms' | 'cn' | 'oop' | 'lld' | 'hld';
    topicIds: string[];
    oneShotDay?: boolean;    // true on the first day of the subject (one-shot video)
  };
  mock?: { id: string; type: 'dsa' | 'design' | 'project' | 'full'; title: string; minutes: number };
  hours: { dsa: number; project: number; subject: number; mock?: number; total: number };
}

export interface MonthData {
  month: number; title: string; subtitle: string; theme: string;
  dayStart: number; dayEnd: number; goals: string[];
  days: PlanDay[];
}
```

### 5.2 Projects (`projects.json`)

```ts
export interface LinkRef {                 // tutorials, docs and one-shot videos
  title: string;
  kind: 'video' | 'article' | 'docs' | 'course';
  link: ResolvedLink;                       // verified URL, or YouTube/Google search fallback
  note?: string;                            // what to read/watch
}

export interface ProjectTask {
  id: string;               // "p1-t12"
  day: number;              // scheduled day (1..180)
  title: string;
  detail: string;
  deliverable: string;
  minutes: number;
}

export interface EvalMetric { id: string; name: string; target: string; how: string; measuredField: string }

export interface Project {
  id: 'foundations' | 'support-assistant' | 'ci-triage' | 'pr-reviewer';
  order: number; title: string; tagline: string; startDay: number; endDay: number;
  problemStatement: string;
  architecture: { summary: string; diagramMermaid: string;
    components: { name: string; role: string }[];
    dataFlow: string[] };
  stack: string[];
  realData: string;
  phases: { id: string; title: string; startDay: number; endDay: number; goal: string }[];
  tasks: ProjectTask[];
  tutorials: LinkRef[];
  docs: LinkRef[];
  doneCriteria: string[];                 // includes the "more than a demo" rules
  evaluation: { evalSet: string; metrics: EvalMetric[] };
  hardening: { promptInjection: string[]; rateLimits: string[]; auth: string[]; failures: string[] };
  feedback: { target: string; how: string };
  interviewQuestions: { q: string; a: string }[];
  resumeBullet: { template: string; slots: string[] }; // {docs_count}, {citation_acc}, … measured only
  costs: { item: string; freeTier: string; paidNote: string }[];
  repoLayout?: string[];
}
```

### 5.3 Subjects (`subjects.json`)

```ts
export interface SubjectQuestion { id: string; q: string; a: string }
export interface SubjectTopic {
  id: string; order: number; title: string; summary: string;
  scheduledDay: number;
  questions: SubjectQuestion[];
}
export interface Subject {
  id: 'os' | 'dbms' | 'cn' | 'oop' | 'lld' | 'hld';
  order: number; name: string; short: string; startDay: number; endDay: number;
  oneShot: LinkRef;                       // verified YouTube one-shot
  topics: SubjectTopic[];
}
```

### 5.4 Plan + site (`plan.json`, `site.json`)

```ts
export interface PlanMeta {
  id: 'six-month-30lpa'; title: string; totalDays: 180; weeks: 26;
  revisionEvery: 7; finalDay: 180;
  months: { month: number; title: string; subtitle: string; theme: string;
            dayStart: number; dayEnd: number; hoursPerDay: string }[];
  milestones: { day: number; title: string; description: string }[];
}
export interface SiteMeta {
  title: string; tagline: string;
  instagram: { handle: string; url: string };
  accent: string; defaultTheme: 'dark';
}
```

### 5.5 Progress (localStorage, one key `roadmap30.progress.v1`)

```ts
export interface ProblemProgress { done: boolean; doneAt?: string; attempts?: number }
export interface TaskProgress { done: boolean; doneAt?: string }
export interface MockResult { done: boolean; doneAt?: string; score?: string; notes?: string }

export interface ProgressState {
  version: 1;
  startDate: string;                 // "YYYY-MM-DD" chosen by user
  problems: Record<string, ProblemProgress>;   // canonical problem id
  theory: Record<string, TaskProgress>;
  projectTasks: Record<string, TaskProgress>;
  subjectTopics: Record<string, TaskProgress>;
  subjectQuestions: Record<string, boolean>;   // answered / revealed
  mocks: Record<string, MockResult>;
  notes: Record<string, string>;     // problemId → note
  starred: string[];                 // "revise later"
  activity: Record<string, number>;  // "YYYY-MM-DD" → items completed (heatmap + streak)
  shifts: { at: string; days: number; reason?: string }[];  // schedule moved forward
  settings: { theme: 'dark' | 'light' };
  lastImportedAt?: string;
}
export interface ProgressExport { app: 'roadmap30'; exportedAt: string; data: ProgressState }
```

Export = download of `ProgressExport` JSON. Import = schema/version validated, then replaces state.
Reset = clears the key after confirmation. All derived numbers (streak, %, days ahead/behind,
per-track progress, heatmap) are computed, never stored twice.

---

## 6. Link verification pipeline (mandatory, per month)

1. `scripts/verify-links.mjs` reads the month's + catalog's data files, collects every URL with
   its expected topic/context, and **opens each one individually**:
   - **YouTube** → `oembed` returns title, author and video exists; title + channel are matched
     against the expected topic (keyword/token overlap + manual review printout). Non-video
     playlists/channels are not used as "tutorial links".
   - **LeetCode** → GraphQL `question(titleSlug)` → title, difficulty, `isPaidOnly`; slug and
     title must match the scheduled problem.
   - **takeUforward** → GET with redirects; must be 200 and the `<title>` must contain the
     problem/topic name (practice pages say "*X* - DSA Practice | takeUforward").
   - **Docs & articles** → GET; 200 and `<title>`/`og:title` match the expected page.
2. Any failure, mismatch, private/deleted video or unverifiable item → the link is **replaced by a
   generated search fallback** (`type: "search"`): missing practice / LeetCode / GFG link → **Google
   search**; missing tutorial / docs video → **YouTube search**. The item renders the fallback as
   a distinctly styled "Search Google" / "Search YouTube" action (with a note that no verified link
   exists), and the item is appended to `MISSING_LINKS.md` (item, what is missing, URL(s) tried,
   fallback search URL, where it is referenced). Nothing is ever guessed.
3. Verified links are stored as `type: "verified"` with the actual title, channel/site and check
   date returned when opened, and every check goes into **`LINK_REPORT.md`**: URL · expected topic
   · actual title · channel/site · HTTP/verification status · date checked · PASS/FAIL. Search
   fallbacks also get a row (status `SEARCH FALLBACK`, not PASS).
4. I only write PASS after the script (or I) actually opened it. Nothing is inferred from a 200
   alone. Both reports are generated from the run log, never typed by hand.

---

## 7. Pages, design & performance

| Route | Page | Contents |
|---|---|---|
| `/` | **Dashboard** | Today's plan (DSA problems, project task, subject topic, hours), current day/date, streak, days ahead/behind, progress bars per track, 26-week activity heatmap, "shift forward" prompt when behind |
| `/roadmap` | **Roadmap** | Month → week → day drill-down; month cards with goals; day detail with checkboxes, project task, subject topic, hours, mock |
| `/dsa` | **DSA** | All 453 practice + 42 theory entries; filter by stage, module, difficulty, status (todo/done/starred/revisit); search by name; checkbox, star, notes; solve link (LeetCode/GFG or "Search Google"), tutorial (video or "Search YouTube"); sequence order preserved |

### 7.1 DSA page is our own design, not a takeUforward clone
- **Original visual system:** our dark/emerald card-and-list layout, our progress rings, filter bar, badges and empty states — no TUF sidebar, logo, colours, "Plus"/premium locks, upsell blocks, or copied page copy. Our brand and layout on every pixel.
- **Our own taxonomy and wording:** modules and sub-topics are renamed in our own plain-English terminology (e.g. *Recursion & Backtracking*, *Sliding Window & Two Pointers*, *Stacks & Queues*, *Heaps & Priority Queues*, *Number Theory & Maths*) and given our own ids/topic descriptions. Problem names stay as the problem names (they identify the problem); difficulty is shown as Easy/Medium/Hard, not the sheet's internal tags.
- **Our own ids and fields:** `dsa-0001 …`, `sourceSlug` is stored only to build/verify outbound URLs and is never shown.
- **Single small attribution line** in the page footer: *"Problem sequence follows Striver's A2Z sheet (takeuforward.org). Interface, schedule, notes and progress tracking are original to this roadmap."* Link back to the source page. Nothing else is taken from their UI or content.
- No TUF logos, brand fonts, screenshots, editorial text or code are copied; outbound links point to the source pages.
| `/projects` | **Projects** | Foundations + 3 projects: problem statement, architecture diagram, phases, day-wise tasks, tutorial & doc links, done criteria, eval plan, hardening, interview Q&A, resume bullet builder, costs |
| `/subjects` | **Subjects** | 6 subjects in order; one-shot video; topics grouped; click-to-reveal interview answers; progress per topic |
| `/missed` (also a dashboard banner) | **Missed days** | Behind-by-N summary, backlog list, **Shift schedule forward by N days** (or start today), catch-up option, shift log |
| Header (every page) | | Brand + **Instagram @monkeytalks.json → instagram.com/monkeytalks.json** + theme toggle (dark default) + mobile nav |

- **Design:** dark by default, light toggle persisted; one accent colour (proposed: emerald
  `#10b981` on near-black zinc surfaces); clean cards, subtle Framer Motion transitions
  (respects `prefers-reduced-motion`), mobile-first bottom/top nav, keyboard accessible
  (focus rings, real checkboxes/buttons, accordion via `<button aria-expanded>`, skip link).
- **Lighthouse 90+:** route-level code splitting (`React.lazy`), month JSON lazy-imported,
  self-hosted variable font subset, inline critical CSS via Vite, no chart library (heatmap is
  CSS grid), lucide tree-shaken icons, explicit image/font sizes, semantic landmarks, meta
  description, `netlify.toml` with long-cache headers for hashed assets.
- **Deploy:** fully static `dist/` on Netlify free tier + `netlify.toml` (SPA redirect, headers).
- **Stack:** Vite · React 18 · TypeScript · Tailwind CSS · shadcn/ui components (in-repo) ·
  Framer Motion · lucide-react · react-router-dom.

---

## 8. Build sequence after you approve

1. **Scaffold + shell:** Vite/TS/Tailwind/shadcn/Framer/lucide, layout + header with Instagram,
   theme toggle, routes, progress store (localStorage + export/import/reset), Dashboard, Roadmap,
   Missed-days shift, data schema, link-verification script skeleton.
2. **Month 1 data:** generate `months/month-1.json`, DSA catalog entries for Month 1, foundations
   + Project 1 tasks (D1–60 tasks written fully, Month 1 days wired), OS topics D15–42.
   Verify every link referenced by Month 1 (DSA videos, practice, LeetCode, tutorials, docs).
   Run build + Lighthouse, fix, report results + `LINK_REPORT.md` / `MISSING_LINKS.md` → **wait for
   your approval before Month 2**.
3. Then months 2 → 6 one at a time, each with its own link verification pass and report update.
4. Final audit: duplicate problems, days without DSA, missing/broken links, unverified list.

---

## 9. Assumptions (tell me if any should change)

1. Accent colour emerald; dark default with light toggle.
2. **Search-link rule (your update):** a missing outbound problem link (LeetCode/GFG, or a TUF
   practice page that fails verification) becomes a **Google search link**
   (`google.com/search?q=<problem name> leetcode OR geeksforgeeks`). A missing tutorial video
   (the 107 practice + 19 theory items without one, any failed/removed video, or a project/subject
   tutorial without a verified replacement) becomes a **YouTube search link**
   (`youtube.com/results?search_query=<name> takeuforward`, or `<topic> tutorial` for projects/docs
   and `<subject> one shot` for subjects). All are flagged as search fallbacks, never as verified,
   and listed in `MISSING_LINKS.md`.
3. For the 164 practice items with no LeetCode link, the "solve" slot is the Google search link
   (query includes `leetcode OR geeksforgeeks`); where a takeuforward practice page verifies 200
   with the matching title it is shown as a secondary "Practice" link. The sheet contains no GFG links.
4. The DSA page uses our own visual design, section names and ids; only problem names + sequence
   follow the sheet, with a single attribution line (see §7.1).
5. Day 180 is the final assessment (no new problems); revision days are every 7th day before it.
6. Project 1's open-source product is chosen and recorded on Day 11 from a shortlist of real repos
   with public docs and GitHub issues; Project 2/3 use public repositories' real workflow runs and
   PRs. All tutorial/doc links for these are verified before entering the data.
