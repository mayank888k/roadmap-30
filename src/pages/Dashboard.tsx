import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CalendarClock, CheckCircle2, Circle, Flame, FolderGit2, ListChecks, PlayCircle, Star, Target } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Difficulty, DsaProblem, MonthData, PlanMeta } from '@/data/schema';
import { Heatmap } from '@/components/Heatmap';
import { MockCard } from '@/components/MockCard';
import { StartDateForm } from '@/components/StartDateForm';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { plan, site, type DataBundle, useData } from '@/lib/data';
import { formatDate } from '@/lib/dates';
import { useDerived, type DerivedProgress } from '@/lib/derived';
import { DsaLinkChips, LinkChip } from '@/lib/links';
import { useProgress } from '@/lib/progress';
import { cn, formatHours, formatMinutes, pct, pluralize } from '@/lib/utils';

/* -------------------------------------------------------------------------- */
/*  Staged mounting for below-the-fold sections                               */
/* -------------------------------------------------------------------------- */

/**
 * The landing page is readable from the hero alone; the cards below it mount
 * one per macrotask after the first paint. That keeps every task on the main
 * thread short (Total Blocking Time) without showing a loading placeholder or
 * shifting anything that is already on screen.
 */
type MountJob = () => void;
const mountQueue: MountJob[] = [];
let pumpScheduled = false;

function pumpMountQueue() {
  const job = mountQueue.shift();
  if (job) job();
  if (mountQueue.length) {
    // a fresh task per mount so React's commit never merges two sections
    setTimeout(pumpMountQueue, 0);
  } else {
    pumpScheduled = false;
  }
}

function scheduleMount(job: MountJob) {
  mountQueue.push(job);
  if (pumpScheduled) return;
  pumpScheduled = true;
  setTimeout(pumpMountQueue, 0);
}

function Deferred({ children }: { children: ReactNode }) {
  // Staging only below the fold on narrow screens. On wider viewports the
  // sections can already be inside the first screen (and the footer may be
  // visible), so they render with the first commit — no late layout shift.
  const [show, setShow] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches);
  useEffect(() => {
    if (show) return;
    let alive = true;
    scheduleMount(() => {
      if (alive) setShow(true);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return show ? <>{children}</> : null;
}

/* -------------------------------------------------------------------------- */
/*  Small building blocks                                                     */
/* -------------------------------------------------------------------------- */

function DiffBadge({ difficulty }: { difficulty: Difficulty | null }) {
  if (!difficulty) return null;
  const variant = difficulty === 'Easy' ? 'default' : difficulty === 'Medium' ? 'warning' : 'danger';
  return <Badge variant={variant}>{difficulty}</Badge>;
}

function CheckRow({ checked, onToggle, label, children, card = false }: { checked: boolean; onToggle: () => void; label: string; children: ReactNode; card?: boolean }) {
  return (
    <div
      className={cn(
        'flex items-start gap-2.5 rounded-lg transition-colors',
        card ? 'border border-border/60 bg-background/50 p-2.5 hover:border-primary/35' : 'px-1.5 py-2 hover:bg-secondary/40',
      )}
    >
      <Checkbox checked={checked} onCheckedChange={onToggle} aria-label={label} className="mt-0.5" />
      <div className={cn('min-w-0 flex-1 space-y-1', checked && 'opacity-60')}>{children}</div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, hint, children }: { icon: LucideIcon; label: string; value: string; hint?: ReactNode; children?: ReactNode }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
        <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
      </div>
      <div className="mt-2 text-2xl font-semibold tracking-tight">{value}</div>
      {children ? <div className="mt-2.5">{children}</div> : null}
      {hint ? <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*  Deferred sections                                                         */
/* -------------------------------------------------------------------------- */

function StatsSection({ d, monthCount }: { d: DerivedProgress; monthCount: number }) {
  const { state } = useProgress();
  const overallPct = pct(d.totals.tasksDone, d.totals.tasksTotal);
  const progressLabel = monthCount > 1 ? `Months 1–${monthCount} progress` : 'Month 1 progress';
  return (
    <section aria-label="Progress overview" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        icon={Target}
        label={progressLabel}
        value={`${overallPct}%`}
        hint={`${d.totals.tasksDone} of ${d.totals.tasksTotal} tasks and lessons completed${monthCount > 1 ? ' across the loaded months' : ''}${d.totals.mockTotal ? ` — including ${d.totals.mockDone}/${d.totals.mockTotal} timed mocks` : ''}.`}
      >
        <Progress value={overallPct} aria-label={progressLabel} />
      </StatCard>
      <StatCard
        icon={ListChecks}
        label="DSA problems"
        value={`${d.totals.problemsDone}/${d.totals.problemsTotal}`}
        hint={`${d.totals.theoryDone}/${d.totals.theoryTotal} theory lessons done · ${pluralize(d.totals.starred, 'problem')} starred for revision.`}
      />
      <StatCard icon={Flame} label="Current streak" value={pluralize(d.streak, 'day')} hint="Consecutive days with at least one completed task." />
      <StatCard
        icon={CalendarClock}
        label="Schedule"
        value={!state.startDate ? 'Not set' : !d.hasStarted ? 'Not started' : d.daysBehind === 0 ? 'On track' : `${pluralize(d.daysBehind, 'day')} behind`}
        hint={
          !state.startDate ? (
            'Pick a start date above to begin tracking.'
          ) : (
            <Link to="/missed" className="font-medium text-primary underline-offset-2 hover:underline">
              Open catch-up &amp; backlog <ArrowRight className="inline h-3 w-3" aria-hidden="true" />
            </Link>
          )
        }
      />
    </section>
  );
}

function TodaySection({ d, bundle }: { d: DerivedProgress; bundle: DataBundle }) {
  const { state, toggleProblem, toggleTheory, toggleProjectTask, toggleSubjectTopic } = useProgress();
  const { problemById, taskById, subjectTopicById, subjectById, projectById, months } = bundle;
  const day = d.planDayData;
  const lastLoadedDay = months[months.length - 1]?.dayEnd ?? 30;

  if (!(d.hasStarted && !d.finished)) return null;
  if (!day) {
    return d.planDay ? (
      <Card className="p-5">
        <CardTitle>Day {d.planDay}: Month {Math.ceil(d.planDay / 30)} is not loaded yet</CardTitle>
        <CardDescription className="mt-1">
          {months.length > 1 ? `Only Months 1–${months.length} (Days 1–${lastLoadedDay}) have` : 'Only Month 1 (Days 1–30) has'} been authored so far. The day-by-day tasks for later months
          appear here as each month is added.
        </CardDescription>
      </Card>
    ) : null;
  }

  const problemsToday: { item: DsaProblem; revisit: boolean }[] = [];
  for (const id of day.dsa.problemIds) {
    const item = problemById.get(id);
    if (item) problemsToday.push({ item, revisit: false });
  }
  for (const id of day.dsa.revisitIds) {
    const item = problemById.get(id);
    if (item) problemsToday.push({ item, revisit: true });
  }
  const theoryToday = day.dsa.theoryIds.map((id) => problemById.get(id)).filter((x): x is DsaProblem => !!x);
  const tasksToday = (day.project?.taskIds ?? []).map((id) => taskById.get(id)).filter((x): x is NonNullable<typeof x> => !!x);
  const subject = day.subject ? subjectById.get(day.subject.subjectId) : undefined;
  const subjectTopics = day.subject ? (day.subject.topicIds ?? []).map((id) => subjectTopicById.get(id)).filter((x): x is NonNullable<typeof x> => !!x) : [];

  return (
    <>
      <h2 className="sr-only">Today&apos;s plan</h2>
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 pb-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>Today&apos;s plan · Day {day.day}</CardTitle>
              <Badge variant={day.kind === 'study' ? 'default' : 'warning'}>{day.kind === 'study' ? 'Study day' : day.kind === 'revision' ? 'Revision day' : 'Final mock'}</Badge>
              {day.mock ? (
                <Badge variant="outline" className="border-primary/30 text-primary">
                  Mock day
                </Badge>
              ) : null}
              {(day.kind === 'study' || ((day.kind === 'revision' || day.kind === 'final') && !!day.mock)) && d.dueToday.length === 0 ? (
                <Badge variant="outline" className="border-primary/30 text-primary">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> All done
                </Badge>
              ) : null}
            </div>
            <CardDescription>{day.kind === 'study' ? day.title : day.focus}</CardDescription>
          </div>
          <div className="text-left text-xs text-muted-foreground sm:text-right">
            <div className="font-medium text-foreground">{formatHours(day.hours.total)} planned</div>
            <div>
              DSA {formatHours(day.hours.dsa)} · project {formatHours(day.hours.project)}
              {day.hours.subject ? ` · subject ${formatHours(day.hours.subject)}` : ''}
              {day.hours.mock ? ` · mock ${formatHours(day.hours.mock)}` : ''}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          {day.kind !== 'study' ? (
            <div className="rounded-xl border border-border/70 bg-background/40 p-4">
              <div className="grid items-start gap-4 md:grid-cols-2">
                <div className="space-y-4">
                  <p className="text-sm leading-relaxed text-muted-foreground">{day.dsa.revisionRule}</p>
                  {day.dsa.revisionProblemIds?.length ? (
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Re-solve without notes ({day.dsa.revisionProblemIds.length})</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {day.dsa.revisionProblemIds.map((id) => {
                          const it = problemById.get(id);
                          if (!it) return null;
                          return (
                            <Link
                              key={id}
                              to={`/dsa?focus=${it.duplicateOf ?? it.id}`}
                              className="rounded-full border border-border bg-background px-2.5 py-1 text-xs transition-colors hover:border-primary/50 hover:text-primary"
                            >
                              {it.name}
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                  <div className="flex flex-wrap gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link to="/missed">
                        Open catch-up &amp; backlog <ArrowRight aria-hidden="true" />
                      </Link>
                    </Button>
                    <Button asChild variant="ghost" size="sm">
                      <Link to="/dsa">Revise starred problems</Link>
                    </Button>
                  </div>
                </div>
                <div>
                  {day.mock ? (
                    <MockCard mock={day.mock} />
                  ) : (
                    <p className="rounded-xl border border-border/70 bg-background/50 p-4 text-xs leading-relaxed text-muted-foreground">
                      No timed mock on this day — use the time to re-solve weak problems and tighten your notes.
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* DSA */}
              <section aria-label="DSA for today" className="rounded-xl border border-border/70 bg-background/40 p-4">
                <h3 className="flex items-center gap-2 text-sm font-semibold">
                  <ListChecks className="h-4 w-4 text-primary" aria-hidden="true" /> DSA today
                  <span className="text-xs font-normal text-muted-foreground">
                    {pluralize(problemsToday.length, 'problem')}
                    {theoryToday.length ? ` · ${pluralize(theoryToday.length, 'theory lesson')}` : ''}
                  </span>
                </h3>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                  {problemsToday.map(({ item, revisit }) => {
                    const key = item.duplicateOf ?? item.id;
                    const done = !!state.problems[key]?.done;
                    return (
                      <CheckRow key={item.id} card checked={done} onToggle={() => toggleProblem(key)} label={`Mark ${item.name} as ${done ? 'not done' : 'done'}`}>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <Link to={`/dsa?focus=${key}`} className={cn('text-sm font-medium underline-offset-2 hover:text-primary hover:underline', done && 'line-through')}>
                            {item.name}
                          </Link>
                          <DiffBadge difficulty={item.difficulty} />
                          {revisit ? <Badge variant="secondary">Revisit</Badge> : null}
                        </div>
                        <DsaLinkChips links={item.links} />
                      </CheckRow>
                    );
                  })}
                  {theoryToday.map((item) => {
                    const done = !!state.theory[item.id]?.done;
                    return (
                      <CheckRow key={item.id} card checked={done} onToggle={() => toggleTheory(item.id)} label={`Mark theory lesson ${item.name} as ${done ? 'not done' : 'done'}`}>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <Link to={`/dsa?focus=${item.id}`} className={cn('text-sm font-medium underline-offset-2 hover:text-primary hover:underline', done && 'line-through')}>
                            {item.name}
                          </Link>
                          <Badge variant="secondary">Theory</Badge>
                        </div>
                        <DsaLinkChips links={item.links} />
                      </CheckRow>
                    );
                  })}
                </div>
              </section>

              <div className={cn('grid grid-cols-1 items-start gap-4', subject && day.subject && 'lg:grid-cols-2')}>
                {/* Project */}
                <section aria-label="Project task for today" className="min-w-0 rounded-xl border border-border/70 bg-background/40 p-4">
                  <h3 className="flex min-w-0 items-center gap-2 text-sm font-semibold">
                    <FolderGit2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" /> Project
                    <span className="min-w-0 truncate text-xs font-normal text-muted-foreground">{projectById.get(day.project?.projectId ?? '')?.title ?? ''}</span>
                  </h3>
                  {tasksToday.length ? (
                    <div className="mt-2 space-y-1">
                      {tasksToday.map(({ task, project }) => {
                        const done = !!state.projectTasks[task.id]?.done;
                        return (
                          <CheckRow key={task.id} checked={done} onToggle={() => toggleProjectTask(task.id)} label={`Mark project task ${task.title} as ${done ? 'not done' : 'done'}`}>
                            <Link to={`/projects#task-${task.id}`} className={cn('text-sm font-medium underline-offset-2 hover:text-primary hover:underline', done && 'line-through')}>
                              {task.title}
                            </Link>
                            <p className="text-xs text-muted-foreground">
                              {formatMinutes(task.minutes)} · {task.deliverable}
                            </p>
                            <p className="text-[11px] text-muted-foreground/80">{project.accentLabel}</p>
                          </CheckRow>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="mt-2 text-sm text-muted-foreground">Buffer day — no new project task. Use it to catch up on the last one.</p>
                  )}
                </section>

                {/* Subject */}
                {subject && day.subject ? (
                  <section aria-label="Core subject for today" className="min-w-0 rounded-xl border border-border/70 bg-background/40 p-4">
                    <h3 className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                      <BookOpen className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" /> {subject.name}
                      {day.subject.oneShotDay ? <Badge variant="secondary">One-shot day</Badge> : null}
                    </h3>
                    {day.subject.oneShotDay && subject.oneShot ? (
                      <div className="mt-2 rounded-lg border border-primary/20 bg-primary/5 p-3">
                        <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                          <PlayCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                          <span>
                            Watch the one-shot first for the map, then study today&apos;s topic below for depth.{' '}
                            <LinkChip link={subject.oneShot.link} slot="one-shot" className="ml-1 align-middle" />
                          </span>
                        </p>
                      </div>
                    ) : null}
                    <div className="mt-2 space-y-1">
                      {subjectTopics.map((topic) => {
                        const done = !!state.subjectTopics[topic.id]?.done;
                        return (
                          <CheckRow key={topic.id} checked={done} onToggle={() => toggleSubjectTopic(topic.id)} label={`Mark ${topic.title} as studied`}>
                            <Link to={`/subjects#topic-${topic.id}`} className={cn('text-sm font-medium underline-offset-2 hover:text-primary hover:underline', done && 'line-through')}>
                              {topic.title}
                            </Link>
                            <p className="text-xs text-muted-foreground">{topic.summary}</p>
                          </CheckRow>
                        );
                      })}
                    </div>
                    <Link to="/subjects" className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-2 hover:underline">
                      Q&amp;A for this topic <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </section>
                ) : null}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}

function HeatmapSection({ activity }: { activity: Record<string, number> }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>Activity</CardTitle>
        <CardDescription>Each square is a day; darker squares mean more problems, lessons and tasks completed that day.</CardDescription>
      </CardHeader>
      <CardContent>
        <Heatmap activity={activity} weeks={18} />
      </CardContent>
    </Card>
  );
}

function monthNumberForDay(day: number) {
  return plan.months.find((mo) => day >= mo.dayStart && day <= mo.dayEnd)?.month ?? Math.min(6, Math.ceil(day / 30));
}

function MilestonesSection({ d }: { d: DerivedProgress }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>Milestones</CardTitle>
        <CardDescription>
          One meaningful milestone at the end of every month — dates shift automatically if you move your start date or take a schedule shift.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="space-y-3.5">
          {plan.milestones.map((m) => {
            const date = d.dateForDay(m.day);
            const reached = d.completedThroughDay >= m.day;
            const monthNumber = monthNumberForDay(m.day);
            return (
              <li key={m.day} className="flex gap-3" data-milestone-month={monthNumber} data-milestone-day={m.day}>
                {reached ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                ) : (
                  <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/60" aria-hidden="true" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <Badge variant={reached ? 'default' : 'outline'}>Month {monthNumber}</Badge>
                    <p className="text-xs text-muted-foreground">
                      Day {m.day}
                      {date ? ` · ${formatDate(date, 'short')}` : ''}
                      {reached ? ' · done' : ''}
                    </p>
                  </div>
                  <p className="mt-1.5 text-sm font-medium leading-snug" data-milestone-title>
                    {m.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{m.description}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </CardContent>
    </Card>
  );
}

function MonthGoalsSection({ month, monthMeta }: { month: MonthData; monthMeta: PlanMeta['months'][number] }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>Your Current Goal</CardTitle>
        <CardDescription>
          Month {month.month}: {monthMeta.title} · about {monthMeta.hoursPerDay} a day
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2.5">
          {month.goals.map((g) => (
            <li key={g} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
              <Star className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span>{g}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function ScheduleRulesSection() {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>How the schedule works</CardTitle>
        <CardDescription>{plan.hoursPerDayNote}</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-x-8 gap-y-2.5 md:grid-cols-2">
          {plan.rules.map((r) => (
            <li key={r} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary/80" aria-hidden="true" />
              <span>{r}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page: hero paints immediately, everything below the fold stages in        */
/* -------------------------------------------------------------------------- */

export default function Dashboard() {
  const bundle = useData();
  const { state, setStartDate } = useProgress();
  const d = useDerived();
  const { months } = bundle;

  const activeMonth = d.currentMonth;
  const monthMeta = activeMonth ? plan.months.find((m) => m.month === activeMonth.month) ?? null : null;
  const lastLoadedDay = months[months.length - 1]?.dayEnd ?? 30;
  const day = d.planDayData;
  const inLoadedMonth = d.planDay !== null && day !== null;
  const problemsTodayCount = day ? day.dsa.problemIds.length + day.dsa.revisitIds.length : 0;
  const theoryTodayCount = day ? day.dsa.theoryIds.length : 0;
  const dsaTodayCount = problemsTodayCount + theoryTodayCount;

  return (
    // On narrow screens the first viewport is filled before the footer so the
    // sections that mount in after first paint only append below the fold.
    <div className="min-h-[100vh] space-y-6 md:min-h-0">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-7">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
        <div className="glow-primary pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative">
          <Badge variant="outline" className="mb-3 border-primary/30 bg-primary/10 text-primary dark:border-[#E9A6F2]/40 dark:bg-[#E9A6F2]/10 dark:text-[#F3C8FA] dark:shadow-[0_0_22px_rgba(233,166,242,0.2)]">
            <Target className="h-3 w-3" aria-hidden="true" /> 6-month roadmap to a 30+ LPA role
          </Badge>

          {!state.startDate ? (
            <>
              <h1 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">Pick a start date. Then show up for 180 days.</h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                {site.tagline} Every study day has DSA, a project task and — from Day 15 — one core subject. Your progress stays in this browser.
              </p>
              <div className="mt-5">
                <StartDateForm inputId="dash-start-date" />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">Not sure? Start today — you can change the date or shift the whole schedule later.</p>
            </>
          ) : d.beforeStart ? (
            <>
              <h1 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">Your plan starts on {formatDate(d.effectiveStart, 'long')}.</h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                That is {pluralize(Math.max(1, Math.abs((d.calendarDay ?? 1) - 1)), 'day')} from today. You can preview the schedule or start right now.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button onClick={() => setStartDate(d.today)}>Start today instead</Button>
                <Button asChild variant="outline">
                  <Link to="/roadmap">Preview the plan</Link>
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                <span className="font-medium text-foreground/80">{formatDate(d.today, 'long')}</span>
                <span aria-hidden="true">·</span>
                <span>Week {Math.min(26, Math.ceil((d.planDay ?? 1) / 7))} of 26</span>
                <span aria-hidden="true">·</span>
                <span>Target end {formatDate(d.endDate, 'medium')}</span>
              </div>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                Day {d.planDay} <span className="text-xl font-medium text-muted-foreground sm:text-2xl">of 180</span>
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                {d.finished
                  ? 'You are past Day 180 — the full plan is behind you. Keep revising starred problems, interview answers and your project case studies.'
                  : day
                    ? day.kind === 'study'
                      ? `Today: ${day.title}. ${formatHours(day.hours.total)} planned${day.kind === 'study' && dsaTodayCount ? ` — ${pluralize(problemsTodayCount, 'problem')} and ${pluralize(theoryTodayCount, 'theory lesson')}` : ''}.`
                      : day.kind === 'revision'
                        ? `Revision day${day.mock ? ' + mock' : ''} — no new problems. ${day.dsa.revisionRule ?? ''}`
                        : `${day.title}: ${day.dsa.revisionRule ?? 'final full mock'}`
                    : `Month ${Math.ceil((d.planDay ?? 1) / 30)} content has not been added yet. Days ${lastLoadedDay + 1}–180 unlock as each month is authored.`}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {inLoadedMonth ? (
                  d.daysBehind > 0 ? (
                    <Badge variant="warning">
                      <CalendarClock className="h-3 w-3" aria-hidden="true" /> {pluralize(d.daysBehind, 'day')} behind
                    </Badge>
                  ) : (
                    <Badge>
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> On track
                    </Badge>
                  )
                ) : null}
                {activeMonth && monthMeta ? (
                  <Badge variant="outline" className="max-w-full whitespace-normal text-left leading-snug">
                    Month {activeMonth.month} · {monthMeta.title}
                  </Badge>
                ) : !d.finished ? (
                  <Badge variant="outline">Month {Math.ceil((d.planDay ?? 1) / 30)} not authored yet</Badge>
                ) : null}
                {d.totalShiftDays > 0 ? <Badge variant="outline">Schedule shifted +{pluralize(d.totalShiftDays, 'day')}</Badge> : null}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Below the fold: one section per task, top to bottom */}
      <Deferred>
        <StatsSection d={d} monthCount={months.length} />
      </Deferred>

      <Deferred>
        <TodaySection d={d} bundle={bundle} />
      </Deferred>

      <h2 className="sr-only">Progress and planning</h2>
      {/*
        Desktop (lg+): two columns of a 5-col grid.
          Left  (cols 1-3): Activity (content-sized) → Your Current Goal → How the schedule works.
          Right (cols 4-5): Milestones, the tall card, spanning the three left rows without stretching.
        Below lg everything is one column in DOM order: Activity, Your Current Goal, Milestones, schedule.
      */}
      <div className="grid gap-4 lg:grid-cols-5 lg:items-start">
        <div className="min-w-0 lg:col-span-3 lg:col-start-1 lg:row-start-1">
          <Deferred>
            <HeatmapSection activity={state.activity} />
          </Deferred>
        </div>
        {activeMonth && monthMeta ? (
          <div className="min-w-0 lg:col-span-3 lg:col-start-1 lg:row-start-2">
            <Deferred>
              <MonthGoalsSection month={activeMonth} monthMeta={monthMeta} />
            </Deferred>
          </div>
        ) : null}
        <div className="min-w-0 lg:col-span-2 lg:col-start-4 lg:row-span-3 lg:row-start-1 lg:self-start">
          <Deferred>
            <MilestonesSection d={d} />
          </Deferred>
        </div>
        <div className="min-w-0 lg:col-span-3 lg:col-start-1 lg:row-start-3">
          <Deferred>
            <ScheduleRulesSection />
          </Deferred>
        </div>
      </div>
    </div>
  );
}
