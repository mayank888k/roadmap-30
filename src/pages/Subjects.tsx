import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BookOpen, CalendarRange, CheckCircle2, ChevronDown, Download, Loader2, Lock, PlayCircle } from 'lucide-react';
import type { Subject, SubjectTopic } from '@/data/schema';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useData } from '@/lib/data';
import { formatDate } from '@/lib/dates';
import { useDerived } from '@/lib/derived';
import { LinkChip, RevealQA } from '@/lib/links';
import { useProgress } from '@/lib/progress';
import { downloadSubjectPdf } from '@/lib/subjectPdf';
import { cn, pct, pluralize } from '@/lib/utils';

function TopicItem({
  topic,
  index,
  open,
  questionsOpen,
  onToggleOpen,
  onToggleQuestions,
}: {
  topic: SubjectTopic;
  index: number;
  open: boolean;
  questionsOpen: boolean;
  onToggleOpen: () => void;
  onToggleQuestions: () => void;
}) {
  const { state, toggleSubjectTopic, toggleQuestion } = useProgress();
  const d = useDerived();
  const done = !!state.subjectTopics[topic.id]?.done;
  const revealedCount = topic.questions.filter((q) => state.subjectQuestions[q.id]).length;
  const bodyId = `topic-body-${topic.id}`;
  const listId = `topic-questions-${topic.id}`;

  const dayLabel = topic.scheduledDays.length
    ? `Day ${topic.scheduledDays.join(' & ')}${d.effectiveStart ? ` · ${topic.scheduledDays.map((n) => formatDate(d.dateForDay(n), 'short')).join(' & ')}` : ''}`
    : '';

  return (
    <article
      id={`topic-${topic.id}`}
      className={cn(
        'scroll-mt-28 rounded-xl border bg-card transition-colors',
        done ? 'border-primary/30' : 'border-border',
        open && 'border-primary/40',
      )}
    >
      <div className="flex items-start gap-3 p-3 sm:px-4 sm:py-3.5">
        <Checkbox
          checked={done}
          onCheckedChange={() => toggleSubjectTopic(topic.id)}
          aria-label={`Mark topic ${topic.title} as studied`}
          className="mt-0.5"
        />
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={open}
          aria-controls={bodyId}
          className="flex min-w-0 flex-1 items-start gap-2.5 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="mt-px inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-md bg-secondary px-1.5 text-[11px] font-semibold text-muted-foreground">
            {String(topic.order || index + 1).padStart(2, '0')}
          </span>
          <span className="min-w-0 flex-1">
            <span
              className={cn(
                'block text-sm font-semibold leading-snug tracking-tight',
                done && 'text-muted-foreground line-through decoration-muted-foreground/50',
              )}
            >
              {topic.title}
            </span>
            <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
              {dayLabel ? <span>{dayLabel}</span> : null}
              <span>
                {pluralize(topic.questions.length, 'question')}
                {topic.questions.length ? ` · ${revealedCount}/${topic.questions.length} revealed` : ''}
              </span>
              {done ? (
                <span className="inline-flex items-center gap-1 font-medium text-primary">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Studied
                </span>
              ) : null}
            </span>
          </span>
          <ChevronDown
            className={cn('mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')}
            aria-hidden="true"
          />
        </button>
      </div>

      <div id={bodyId} hidden={!open} className="border-t border-border/60 px-3 pb-3.5 pt-3 sm:ml-[30px] sm:px-4">
        <p className="text-sm leading-relaxed text-muted-foreground">{topic.summary}</p>
        {topic.questions.length ? (
          <div className="mt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={onToggleQuestions}
                aria-expanded={questionsOpen}
                aria-controls={listId}
                className="inline-flex items-center gap-1.5 rounded-md text-xs font-semibold text-foreground/90 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', questionsOpen && 'rotate-180')} aria-hidden="true" />
                Interview questions ({topic.questions.length})
              </button>
              <span className="text-[11px] text-muted-foreground">
                {revealedCount}/{topic.questions.length} answers revealed
              </span>
            </div>
            <div id={listId} hidden={!questionsOpen} className="mt-2.5 space-y-2">
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Say your answer out loud first, then reveal to compare. Revealed answers are remembered in this browser.
              </p>
              {topic.questions.map((q, i) => (
                <RevealQA
                  key={q.id}
                  id={q.id}
                  index={i + 1}
                  q={q.q}
                  a={q.a}
                  revealed={!!state.subjectQuestions[q.id]}
                  onToggle={() => toggleQuestion(q.id)}
                />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </article>
  );
}

function SubjectPanel({ subject, todayTopicId }: { subject: Subject; todayTopicId: string | null }) {
  const { state, toggleSubjectTopic } = useProgress();
  const d = useDerived();
  const location = useLocation();
  const topics = useMemo(() => subject.topics ?? [], [subject]);

  // Topics start collapsed so the page stays compact. A deep link (#topic-…)
  // opens that topic (and its questions); otherwise today's topic opens on the
  // subject scheduled today.
  const initialOpen = useMemo(() => {
    const set = new Set<string>();
    const h = location.hash.slice(1);
    for (const t of topics) if (`topic-${t.id}` === h) set.add(t.id);
    if (!set.size && todayTopicId && topics.some((t) => t.id === todayTopicId)) set.add(todayTopicId);
    return set;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [openTopics, setOpenTopics] = useState<Set<string>>(initialOpen);
  const [openQuestions, setOpenQuestions] = useState<Set<string>>(() => {
    const set = new Set<string>();
    for (const t of topics) if (`topic-${t.id}` === location.hash.slice(1)) set.add(t.id);
    return set;
  });
  const [pdfState, setPdfState] = useState<'idle' | 'busy' | 'error'>('idle');

  const handleDownloadPdf = async () => {
    if (pdfState === 'busy') return;
    setPdfState('busy');
    try {
      await downloadSubjectPdf(subject);
      setPdfState('idle');
    } catch (err) {
      console.error('Could not create subject PDF', err);
      setPdfState('error');
    }
  };

  // Deep links: /subjects#topic-hld-04 opens and scrolls to the topic;
  // /subjects#subject-hld scrolls to the subject card.
  useEffect(() => {
    const h = location.hash.slice(1);
    const target = topics.find((t) => `topic-${t.id}` === h);
    if (target) {
      setOpenTopics((prev) => (prev.has(target.id) ? prev : new Set(prev).add(target.id)));
      setOpenQuestions((prev) => (prev.has(target.id) ? prev : new Set(prev).add(target.id)));
      const id = `topic-${target.id}`;
      const timer = window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 220);
      return () => window.clearTimeout(timer);
    }
    if (h === `subject-${subject.id}`) {
      const timer = window.setTimeout(() => {
        document.getElementById(`subject-${subject.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 180);
      return () => window.clearTimeout(timer);
    }
  }, [location.hash, location.key, subject.id, topics]);

  const toggleOpen = (id: string) =>
    setOpenTopics((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleQuestions = (id: string) =>
    setOpenQuestions((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const doneCount = topics.filter((t) => state.subjectTopics[t.id]?.done).length;
  const totalQuestions = topics.reduce((n, t) => n + t.questions.length, 0);
  const revealed = topics.reduce((n, t) => n + t.questions.filter((q) => state.subjectQuestions[q.id]).length, 0);
  const startLabel = formatDate(d.dateForDay(subject.startDay) ?? '', 'short');
  const hasDates = !!d.effectiveStart;

  return (
    <section id={`subject-${subject.id}`} aria-labelledby={`subject-title-${subject.id}`} className="scroll-mt-24 space-y-4">
      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 max-w-2xl">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge>
                <BookOpen className="h-3 w-3" aria-hidden="true" /> Core subject
              </Badge>
              <Badge variant="outline">
                Days {subject.startDay}–{subject.endDay}
              </Badge>
              {hasDates ? (
                <Badge variant="outline" className="border-transparent bg-secondary/60">
                  {startLabel} – {formatDate(d.dateForDay(subject.endDay), 'short')}
                </Badge>
              ) : null}
            </div>
            <h2 id={`subject-title-${subject.id}`} className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">
              {subject.name}
            </h2>
            {subject.tagline ? <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{subject.tagline}</p> : null}
          </div>
          <div className="w-full rounded-xl border border-border/70 bg-secondary/40 p-3 sm:w-64">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-medium">Topics studied</span>
              <span className="text-muted-foreground">
                {doneCount}/{topics.length}
              </span>
            </div>
            <Progress className="mt-2" value={pct(doneCount, topics.length)} aria-label={`${subject.name} topics studied`} />
            <p className="mt-2 text-[11px] text-muted-foreground">
              {pluralize(topics.length, 'topic')} · {pluralize(totalQuestions, 'interview question')} · {revealed} {revealed === 1 ? 'answer' : 'answers'} revealed
            </p>
          </div>
        </div>

        {subject.oneShot ? (
          <div className="mt-3 rounded-xl border border-primary/20 bg-primary/5 p-3 sm:p-3.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
              <PlayCircle className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="text-sm font-medium">{subject.oneShot.title}</span>
              <LinkChip link={subject.oneShot.link} slot="one-shot" />
            </div>
            {subject.oneShot.note ? <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{subject.oneShot.note}</p> : null}
          </div>
        ) : null}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            onClick={handleDownloadPdf}
            disabled={pdfState === 'busy' || topics.length === 0}
            id={`download-pdf-${subject.id}`}
            aria-label={`Download PDF of all ${subject.name} questions and answers`}
          >
            {pdfState === 'busy' ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="h-4 w-4" aria-hidden="true" />
            )}
            {pdfState === 'busy' ? 'Preparing PDF…' : 'Download PDF'}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => topics.forEach((t) => !state.subjectTopics[t.id]?.done && toggleSubjectTopic(t.id))}>
            Mark all topics studied
          </Button>
          <span className="text-xs text-muted-foreground">
            PDF includes all {totalQuestions} questions with answers. One topic per subject day; revision days are a buffer for anything unfinished.
          </span>
          {pdfState === 'error' ? (
            <p role="alert" className="w-full text-xs font-medium text-destructive">
              Could not create the PDF. Please try again.
            </p>
          ) : null}
        </div>
      </Card>

      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold tracking-tight">Topics</h3>
        <span className="text-xs text-muted-foreground">
          {topics.length ? 'Open a topic for its notes, then reveal the interview questions.' : ''}
        </span>
      </div>

      {topics.length ? (
        <div className="space-y-2">
          {topics.map((t, i) => (
            <TopicItem
              key={t.id}
              topic={t}
              index={i}
              open={openTopics.has(t.id)}
              questionsOpen={openQuestions.has(t.id)}
              onToggleOpen={() => toggleOpen(t.id)}
              onToggleQuestions={() => toggleQuestions(t.id)}
            />
          ))}
        </div>
      ) : (
        <Card className="p-5 text-sm text-muted-foreground">Topic notes for this subject have not been authored yet.</Card>
      )}
    </section>
  );
}

function SchedulePanel() {
  const { subjects, months, subjectTopicById } = useData();
  const { state, toggleSubjectTopic } = useProgress();
  const d = useDerived();
  const currentMonthNumber = d.currentMonth?.month ?? months[0]?.month ?? 1;
  const [openMonth, setOpenMonth] = useState<number | null>(currentMonthNumber);

  // Subject topics actually scheduled in each loaded month, in study order.
  const scheduledByMonth = useMemo(
    () =>
      months
        .map((m) => {
          const firstDay = new Map<string, number>();
          const subjectOrderByTopic = new Map<string, number>();
          for (const s of subjects) for (const t of s.topics ?? []) subjectOrderByTopic.set(t.id, s.order);
          for (const day of m.days)
            for (const id of day.subject?.topicIds ?? []) if (subjectTopicById.has(id) && !firstDay.has(id)) firstDay.set(id, day.day);
          const topics = [...firstDay.entries()]
            .map(([id, day]) => ({ topic: subjectTopicById.get(id)!, day, subjectOrder: subjectOrderByTopic.get(id) ?? 0 }))
            .sort((a, b) => a.day - b.day || a.subjectOrder - b.subjectOrder || a.topic.order - b.topic.order)
            .map((x) => x.topic);
          return { month: m.month, topics };
        })
        .filter((x) => x.topics.length > 0),
    [months, subjects, subjectTopicById],
  );

  return (
    <div className="space-y-4">
      <div className="max-w-3xl">
        <h2 className="text-lg font-semibold tracking-tight">Subject schedule by month</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          One subject topic on each subject day. Tick a topic here, or open it to jump to its notes and interview questions.
        </p>
      </div>

      <div className="space-y-2.5">
        {scheduledByMonth.map(({ month, topics: scheduled }) => {
          const open = openMonth === month;
          const done = scheduled.filter((t) => state.subjectTopics[t.id]?.done).length;
          const listId = `schedule-list-${month}`;
          return (
            <section key={month} id={`schedule-month-${month}`} className="scroll-mt-24 rounded-xl border border-border/70 bg-card">
              <h3>
                <button
                  type="button"
                  id={`schedule-toggle-${month}`}
                  aria-expanded={open}
                  aria-controls={listId}
                  onClick={() => setOpenMonth((prev) => (prev === month ? null : month))}
                  className="flex w-full items-center gap-3 rounded-xl p-3.5 text-left transition-colors hover:bg-secondary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-4"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold tracking-tight">Month {month} subject schedule</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {scheduled.length} topics · {done}/{scheduled.length} topics studied{open ? '' : ' · click to expand'}
                    </span>
                  </span>
                  <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} aria-hidden="true" />
                </button>
              </h3>
              <div id={listId} hidden={!open} className="border-t border-border/60 px-3 pb-3 pt-2 sm:px-4">
                <ol className="space-y-1">
                  {scheduled.map((t) => {
                    const doneTopic = !!state.subjectTopics[t.id]?.done;
                    return (
                      <li key={t.id} className="flex items-start gap-2.5 rounded-lg px-1.5 py-1.5 transition-colors hover:bg-secondary/40">
                        <Checkbox
                          checked={doneTopic}
                          onCheckedChange={() => toggleSubjectTopic(t.id)}
                          aria-label={`Mark ${t.title} as studied`}
                          className="mt-0.5"
                        />
                        <div className={cn('min-w-0 flex-1', doneTopic && 'opacity-60')}>
                          <Link
                            to={`/subjects#topic-${t.id}`}
                            className={cn('text-sm font-medium underline-offset-2 hover:text-primary hover:underline', doneTopic && 'line-through')}
                          >
                            {t.title}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            Day {t.scheduledDays.join(' & ')}
                            {d.effectiveStart ? ` · ${t.scheduledDays.map((n) => formatDate(d.dateForDay(n), 'short')).join(' & ')}` : ''} · {t.questions.length} questions
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function subjectIdFromHash(hash: string, subjectIds: Set<string>, topicSubject: Map<string, string>): string | null {
  if (hash === 'schedule') return 'schedule';
  if (hash.startsWith('subject-')) {
    const id = hash.slice('subject-'.length);
    return subjectIds.has(id) ? id : null;
  }
  if (hash.startsWith('topic-')) {
    const id = hash.slice('topic-'.length);
    const subjectId = topicSubject.get(id);
    return subjectId && subjectIds.has(subjectId) ? subjectId : null;
  }
  return null;
}

/** The subject scheduled on a plan day (clamped to the first / last subject outside all ranges). */
function subjectForDay(subjects: Subject[], day: number | null): string | null {
  if (!subjects.length) return null;
  if (day === null) return subjects[0].id;
  const running = subjects.find((s) => day >= s.startDay && day <= s.endDay);
  if (running) return running.id;
  const before = [...subjects].reverse().find((s) => s.startDay <= day);
  return (before ?? subjects[0]).id;
}

export default function Subjects() {
  const { subjects } = useData();
  const { state } = useProgress();
  const d = useDerived();
  const location = useLocation();

  const active = useMemo(() => subjects.filter((s) => s.available).sort((a, b) => a.order - b.order), [subjects]);
  const locked = useMemo(() => subjects.filter((s) => !s.available).sort((a, b) => a.order - b.order), [subjects]);

  const activeIds = useMemo(() => new Set(active.map((s) => s.id)), [active]);
  const topicSubject = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of subjects) for (const t of s.topics ?? []) map.set(t.id, s.id);
    return map;
  }, [subjects]);

  // The switcher opens on the subject running today (OS before a start date).
  const defaultId = useMemo(() => subjectForDay(active, d.planDay) ?? active[0]?.id ?? '', [active, d.planDay]);
  const [activeTab, setActiveTab] = useState(() => subjectIdFromHash(location.hash.slice(1), activeIds, topicSubject) ?? defaultId);
  const ensureTab = activeTab === 'schedule' || activeIds.has(activeTab) ? activeTab : defaultId;

  // Deep links (/subjects#topic-hld-04, /subjects#subject-hld, /subjects#schedule)
  // select the owning subject (or the schedule) before the panel scrolls.
  useEffect(() => {
    const fromHash = subjectIdFromHash(location.hash.slice(1), activeIds, topicSubject);
    if (fromHash) setActiveTab(fromHash);
  }, [location.hash, location.key, activeIds, topicSubject]);

  const todayTopicId = d.planDayData?.subject?.topicIds?.[0] ?? null;

  return (
    <div className="space-y-5">
      <div className="max-w-3xl">
        <h1 className="text-2xl font-semibold tracking-tight">Core subjects</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          From Day 15, one subject day sits alongside DSA and your project. Pick a subject — one topic per subject day, with the interview questions it really gets
          asked (answer out loud, then reveal). Open <span className="font-medium text-foreground/80">Schedule</span> to see which topic lands on each day.
        </p>
      </div>

      {active.length ? (
        <Tabs value={ensureTab} onValueChange={setActiveTab}>
          <TabsList aria-label="Choose a subject" className="flex w-full flex-nowrap justify-start gap-1 overflow-x-auto p-1 sm:w-auto">
            {active.map((s) => {
              const topics = s.topics ?? [];
              const done = topics.filter((t) => state.subjectTopics[t.id]?.done).length;
              return (
                <TabsTrigger key={s.id} value={s.id} id={`subject-tab-${s.id}`} title={s.name} className="shrink-0 gap-1.5 px-2.5 py-1.5">
                  <span className="text-xs font-semibold">{s.short}</span>
                  <span className="text-[10px] font-normal tabular-nums text-muted-foreground">
                    {done}/{topics.length}
                  </span>
                </TabsTrigger>
              );
            })}
            <TabsTrigger value="schedule" id="subject-tab-schedule" className="shrink-0 gap-1.5 px-2.5 py-1.5">
              <CalendarRange className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="text-xs font-semibold">Schedule</span>
            </TabsTrigger>
          </TabsList>

          {active.map((s) => (
            <TabsContent key={s.id} value={s.id} className="mt-4 focus-visible:outline-none">
              <SubjectPanel subject={s} todayTopicId={todayTopicId} />
            </TabsContent>
          ))}
          <TabsContent value="schedule" className="mt-4 focus-visible:outline-none">
            <SchedulePanel />
          </TabsContent>
        </Tabs>
      ) : null}

      {locked.length ? (
        <section aria-labelledby="subjects-locked">
          <h2 id="subjects-locked" className="text-lg font-semibold tracking-tight">
            Later subjects
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">These unlock with their months, after the earlier months are approved.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {locked.map((s) => (
              <Card key={s.id} className="flex flex-col border-dashed bg-card/60 p-5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline">
                    Days {s.startDay}–{s.endDay}
                  </Badge>
                  <Lock className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                </div>
                <h3 className="mt-3 text-base font-semibold leading-snug tracking-tight">{s.name}</h3>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted-foreground">{s.lockedNote}</p>
              </Card>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
