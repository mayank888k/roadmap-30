import { Fragment, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronDown, ListChecks, Search, Star } from 'lucide-react';
import type { Difficulty, DsaProblem, DsaTopic } from '@/data/schema';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { useData } from '@/lib/data';
import { useDerived } from '@/lib/derived';
import { cleanLinkText, DsaLinkChips, LinkChip, LinkLegend, primaryPracticeLink } from '@/lib/links';
import { useProgress } from '@/lib/progress';
import { cn, pct } from '@/lib/utils';

type LevelFilter = 'all' | 'Easy' | 'Medium' | 'Hard' | 'Theory';
type StatusFilter = 'all' | 'todo' | 'done' | 'starred';

function DiffBadge({ difficulty }: { difficulty: Difficulty | null }) {
  if (!difficulty) return null;
  return <Badge variant={difficulty === 'Easy' ? 'default' : difficulty === 'Medium' ? 'warning' : 'danger'}>{difficulty}</Badge>;
}

const EXTRA_LABEL: Record<'tutorial' | 'article', string> = {
  tutorial: 'Video',
  article: 'Article',
};

/** Rows of one problem's practice / video / article links, laid out as a label–value grid. */
function ResourceDetail({ item }: { item: DsaProblem }) {
  const practice = primaryPracticeLink(item.links);
  const extras = (['tutorial', 'article'] as const).filter((slot) => !!item.links[slot]);
  return (
    <dl className="grid grid-cols-[5.5rem_1fr] items-start gap-x-3 gap-y-2.5 text-xs">
      {practice ? (
        <>
          <dt className="pt-1 font-medium text-foreground/80">Practice</dt>
          <dd className="flex flex-wrap items-center gap-2">
            <LinkChip link={practice} slot="practice" label="Practice" />
            <span className="text-muted-foreground">
              {practice.type === 'verified' ? 'Verified link — opens in a new tab.' : 'No verified practice link yet — opens a search.'}
            </span>
          </dd>
        </>
      ) : null}
      {extras.map((slot) => {
        const link = item.links[slot]!;
        return (
          <Fragment key={slot}>
            <dt className="pt-1 font-medium text-foreground/80">{EXTRA_LABEL[slot]}</dt>
            <dd className="flex flex-wrap items-center gap-2">
              <LinkChip link={link} slot={slot} />
              <span className="min-w-0 break-words text-muted-foreground">
                {link.type === 'verified' ? cleanLinkText(link.title) : `No verified ${slot === 'tutorial' ? 'video' : 'article'} link — opens a search.`}
              </span>
            </dd>
          </Fragment>
        );
      })}
      <dt className="pt-1 font-medium text-foreground/80">Estimated time</dt>
      <dd className="pt-1 text-muted-foreground">{item.estimateMin ? `~${item.estimateMin} min` : 'Not specified'}</dd>
    </dl>
  );
}

function ProblemRow({ item, open, focused, onToggleOpen }: { item: DsaProblem; open: boolean; focused: boolean; onToggleOpen: () => void }) {
  const { state, toggleProblem, toggleTheory, toggleStar, setNote } = useProgress();
  const isTheory = item.kind === 'theory';
  const canonical = item.duplicateOf ?? item.id;
  const done = isTheory ? !!state.theory[item.id]?.done : !!state.problems[canonical]?.done;
  const starred = state.starred.includes(canonical);
  const note = state.notes[canonical] ?? '';
  const noteId = `note-${canonical}`;
  const detailsId = `details-${item.id}`;

  return (
    <article
      id={`item-${item.id}`}
      className={cn(
        'scroll-mt-32 rounded-xl border bg-card px-3 py-2.5 transition-colors sm:px-4',
        open ? 'border-primary/40' : 'border-border',
        focused && 'ring-2 ring-primary/40',
      )}
    >
      <div className="flex items-start gap-2.5 sm:gap-3">
        <Checkbox
          checked={done}
          onCheckedChange={() => (isTheory ? toggleTheory(item.id) : toggleProblem(canonical))}
          aria-label={`Mark ${item.name} as ${done ? 'not done' : 'done'}`}
          className="mt-0.5"
        />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className={cn('text-sm font-semibold leading-snug', done && 'text-muted-foreground line-through decoration-muted-foreground/50')}>{item.name}</h3>
            {isTheory ? <Badge variant="secondary">Theory</Badge> : <DiffBadge difficulty={item.difficulty} />}
            {item.duplicateOf ? (
              <Badge variant="outline" title="Repeat of an earlier problem — progress and notes are shared with the first occurrence">
                Revisit
              </Badge>
            ) : null}
            {item.estimateMin ? <span className="text-[11px] text-muted-foreground">~{item.estimateMin} min</span> : null}
          </div>
          <DsaLinkChips links={item.links} />
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => toggleStar(canonical)}
            aria-pressed={starred}
            aria-label={starred ? `Remove star from ${item.name}` : `Star ${item.name} for revision`}
            title={starred ? 'Starred for revision' : 'Star for revision'}
          >
            <Star className={cn('h-4 w-4', starred && 'fill-primary text-primary')} aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onToggleOpen}
            aria-expanded={open}
            aria-controls={detailsId}
            aria-label={open ? `Hide details and notes for ${item.name}` : `Show details and notes for ${item.name}`}
            title={open ? 'Hide details' : 'Details & notes'}
          >
            <ChevronDown className={cn('h-4 w-4 transition-transform', open && 'rotate-180')} aria-hidden="true" />
          </Button>
        </div>
      </div>

      {open ? (
        <div id={detailsId} className="mt-3 border-t border-border/60 pt-3 sm:ml-[30px]">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-border/70 bg-background/40 p-3">
              <h4 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Links &amp; details</h4>
              <div className="mt-2.5">
                <ResourceDetail item={item} />
              </div>
            </div>
            <div>
              <label htmlFor={noteId} className="text-xs font-medium">
                Notes — approach, mistakes, time taken
              </label>
              <Textarea
                id={noteId}
                value={note}
                onChange={(e) => setNote(canonical, e.target.value)}
                placeholder="e.g. Two-pointer approach; forgot the empty-array edge case on the first try."
                className="mt-1.5 min-h-[92px]"
              />
              <p className="mt-1 text-[11px] text-muted-foreground">Saved in this browser as you type. Notes stay with the problem, so revisits share them.</p>
            </div>
          </div>
        </div>
      ) : null}
    </article>
  );
}

const BEGINNER_TOPIC_ORDER = [
  'foundations--language-toolkits',
  'foundations--how-programs-work',
  'foundations--standard-libraries',
  'foundations--logic-building-foundations',
  'foundations--complexity-analysis',
  'foundations--pattern-printing',
];

const LEVELS: LevelFilter[] = ['all', 'Easy', 'Medium', 'Hard', 'Theory'];
const STATUSES: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'todo', label: 'To do' },
  { value: 'done', label: 'Done' },
  { value: 'starred', label: 'Starred' },
];

function pillClass(active: boolean) {
  return cn(
    'rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
    active ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
  );
}

const selectClass =
  'h-9 rounded-lg border border-input bg-background px-2.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

export default function Dsa() {
  const bundle = useData();
  const { state } = useProgress();
  const d = useDerived();
  const { sheet, months, problemById, topicTitleById } = bundle;
  const [searchParams, setSearchParams] = useSearchParams();
  const focus = searchParams.get('focus');

  const [query, setQuery] = useState('');
  const [moduleId, setModuleId] = useState('all');
  const [topicId, setTopicId] = useState('all');
  const [level, setLevel] = useState<LevelFilter>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);

  // Jump-to-problem from the dashboard, roadmap or backlog: /dsa?focus=<id>
  useEffect(() => {
    if (!focus) return;
    const raw = problemById.get(focus);
    const item = raw ? problemById.get(raw.duplicateOf ?? raw.id) ?? raw : undefined;
    if (item) {
      setQuery(item.name);
      setModuleId('all');
      setTopicId('all');
      setLevel('all');
      setStatus('all');
      setOpenId(item.id);
      setFocusId(item.id);
      window.setTimeout(() => {
        document.getElementById(`item-${item.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 140);
    }
    setSearchParams({}, { replace: true });
  }, [focus, problemById, setSearchParams]);

  // Day on which each item first appears in the schedule (drives topic order)
  const firstDayByItem = useMemo(() => {
    const m = new Map<string, number>();
    for (const day of months.flatMap((month) => month.days)) {
      for (const id of [...day.dsa.problemIds, ...day.dsa.revisitIds, ...day.dsa.theoryIds]) {
        const it = problemById.get(id);
        if (!it) continue;
        if (!m.has(it.id)) m.set(it.id, day.day);
        const canonical = it.duplicateOf ?? it.id;
        if (!m.has(canonical)) m.set(canonical, day.day);
      }
    }
    return m;
  }, [months, problemById]);

  // Beginner-first topic order on this page: tooling and mental models before
  // patterns, then the rest in the order the plan meets them.
  const topicsInPlanOrder = useMemo(() => {
    const minDay = new Map<string, number>();
    for (const it of sheet.items) {
      const day = firstDayByItem.get(it.id) ?? firstDayByItem.get(it.duplicateOf ?? it.id) ?? 999;
      const cur = minDay.get(it.topicId);
      if (cur === undefined || day < cur) minDay.set(it.topicId, day);
    }
    const rank = (id: string) => {
      const i = BEGINNER_TOPIC_ORDER.indexOf(id);
      return i === -1 ? BEGINNER_TOPIC_ORDER.length : i;
    };
    return [...sheet.topics].sort(
      (a, b) => rank(a.id) - rank(b.id) || (minDay.get(a.id) ?? 999) - (minDay.get(b.id) ?? 999) || a.order - b.order,
    );
  }, [sheet.items, sheet.topics, firstDayByItem]);

  // Display ordinal in the beginner-first order (01, 02, …) — the raw sheet
  // numbers would read 76, 75, 77… once the six foundation topics move first.
  const topicNumber = useMemo(() => new Map(topicsInPlanOrder.map((t, i) => [t.id, i + 1])), [topicsInPlanOrder]);

  const moduleName = (id: string) => sheet.modules.find((m) => m.id === id)?.name ?? id;
  const topicOptions = topicsInPlanOrder.filter((t) => moduleId === 'all' || t.moduleId === moduleId);
  const q = query.trim().toLowerCase();

  const filtered = sheet.items.filter((it) => {
    if (moduleId !== 'all' && it.moduleId !== moduleId) return false;
    if (topicId !== 'all' && it.topicId !== topicId) return false;
    if (level === 'Theory' && it.kind !== 'theory') return false;
    if (level !== 'all' && level !== 'Theory' && it.difficulty !== level) return false;
    const canonical = it.duplicateOf ?? it.id;
    const done = it.kind === 'theory' ? !!state.theory[it.id]?.done : !!state.problems[canonical]?.done;
    if (status === 'todo' && done) return false;
    if (status === 'done' && !done) return false;
    if (status === 'starred' && !state.starred.includes(canonical)) return false;
    if (q) {
      const hay = `${it.name} ${topicTitleById.get(it.topicId) ?? ''} ${moduleName(it.moduleId)}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  type Group = { topic: DsaTopic; items: DsaProblem[] };
  const groups: Group[] = [];
  for (const topic of topicsInPlanOrder) {
    const list = filtered
      .filter((it) => it.topicId === topic.id)
      .sort((a, b) => (a.kind === b.kind ? a.order - b.order : a.kind === 'practice' ? -1 : 1));
    if (list.length) groups.push({ topic, items: list });
  }

  const filtersActive = query.trim() !== '' || moduleId !== 'all' || topicId !== 'all' || level !== 'all' || status !== 'all';
  const clearFilters = () => {
    setQuery('');
    setModuleId('all');
    setTopicId('all');
    setLevel('all');
    setStatus('all');
    setFocusId(null);
  };

  const practiceCount = sheet.items.filter((i) => i.kind === 'practice').length;
  const theoryCount = sheet.items.filter((i) => i.kind === 'theory').length;
  const revisitCount = sheet.items.filter((i) => i.duplicateOf).length;
  const overallPct = pct(d.totals.tasksDone, d.totals.tasksTotal);
  const loadedLabel = months.length > 1 ? `Months 1–${months.length}` : 'Month 1';

  return (
    <div className="space-y-6">
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-2xl">
            <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
              <ListChecks className="h-5 w-5 text-primary" aria-hidden="true" /> DSA · {loadedLabel}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {practiceCount} practice entries ({practiceCount - revisitCount} unique problems + {revisitCount} revisits) and {theoryCount} theory lessons, grouped by topic in a
              beginner-friendly order — tooling and how programs work first, then patterns and the rest of the sheet.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge>
              {d.totals.problemsDone}/{d.totals.problemsTotal} problems
            </Badge>
            <Badge variant="secondary">
              {d.totals.theoryDone}/{d.totals.theoryTotal} theory
            </Badge>
            <Badge variant="outline">
              <Star className="h-3 w-3" aria-hidden="true" /> {d.totals.starred} starred
            </Badge>
          </div>
        </div>
        <div className="mt-4 space-y-1.5">
          <Progress value={overallPct} aria-label={`Task completion across ${loadedLabel}`} />
          <p className="text-xs text-muted-foreground">
            {d.totals.tasksDone} of {d.totals.tasksTotal} tasks complete {months.length > 1 ? `across ${loadedLabel}` : 'in Month 1'} ({overallPct}%).
          </p>
        </div>
        <LinkLegend className="mt-4" />
      </Card>

      <Card className="space-y-3 p-4 sm:p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setFocusId(null);
            }}
            placeholder="Search problems, topics or modules…"
            aria-label="Search DSA problems, topics or modules"
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="dsa-module" className="sr-only">
            Filter by module
          </label>
          <select
            id="dsa-module"
            value={moduleId}
            onChange={(e) => {
              const next = e.target.value;
              setModuleId(next);
              setTopicId('all');
              if (next !== 'all' && topicId !== 'all' && !sheet.topics.some((t) => t.id === topicId && t.moduleId === next)) setTopicId('all');
            }}
            className={selectClass}
          >
            <option value="all">All modules</option>
            {sheet.modules.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <label htmlFor="dsa-topic" className="sr-only">
            Filter by topic
          </label>
          <select id="dsa-topic" value={topicId} onChange={(e) => setTopicId(e.target.value)} className={cn(selectClass, 'max-w-[15rem]')}>
            <option value="all">All topics</option>
            {topicOptions.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap gap-1 rounded-lg bg-secondary p-1" role="group" aria-label="Filter by level">
            {LEVELS.map((lv) => (
              <button key={lv} type="button" aria-pressed={level === lv} onClick={() => setLevel(lv)} className={pillClass(level === lv)}>
                {lv === 'all' ? 'All levels' : lv}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1 rounded-lg bg-secondary p-1" role="group" aria-label="Filter by status">
            {STATUSES.map((s) => (
              <button key={s.value} type="button" aria-pressed={status === s.value} onClick={() => setStatus(s.value)} className={pillClass(status === s.value)}>
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
          <span aria-live="polite">
            Showing {filtered.length} of {sheet.items.length} items
          </span>
          {filtersActive ? (
            <button type="button" onClick={clearFilters} className="font-medium text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              Clear filters
            </button>
          ) : null}
        </div>
      </Card>

      {groups.length ? (
        <div className="space-y-7">
          {groups.map(({ topic, items }) => (
            <section key={topic.id} aria-labelledby={`topic-${topic.id}`} className="space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-1">
                <h2 id={`topic-${topic.id}`} className="text-sm font-semibold tracking-tight">
                  <span className="mr-1.5 text-xs font-medium text-primary">{String(topicNumber.get(topic.id) ?? topic.order).padStart(2, '0')}</span>
                  {topic.title}
                </h2>
                <span className="text-xs text-muted-foreground">
                  {moduleName(topic.moduleId)} · {items.length} {items.length === 1 ? 'item' : 'items'}
                </span>
              </div>
              <div className="space-y-2">
                {items.map((item) => (
                  <ProblemRow
                    key={item.id}
                    item={item}
                    open={openId === item.id}
                    focused={focusId === item.id}
                    onToggleOpen={() => {
                      setOpenId((cur) => (cur === item.id ? null : item.id));
                      setFocusId(null);
                    }}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <Card className="flex flex-col items-center gap-3 p-8 text-center">
          <p className="text-sm text-muted-foreground">No items match these filters.</p>
          <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        </Card>
      )}
    </div>
  );
}
