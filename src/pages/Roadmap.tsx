import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CalendarRange, CheckCircle2, ChevronDown, Lock } from 'lucide-react';
import type { DayKind, Difficulty, PlanDay } from '@/data/schema';
import { MockCard } from '@/components/MockCard';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { plan, site, useData } from '@/lib/data';
import { formatDate } from '@/lib/dates';
import { useDerived, type DayProgress } from '@/lib/derived';
import { DsaLinkChips, LinkChip } from '@/lib/links';
import { useProgress } from '@/lib/progress';
import { cn, formatHours, formatMinutes, pluralize } from '@/lib/utils';

function DiffBadge({ difficulty }: { difficulty: Difficulty | null }) {
  if (!difficulty) return null;
  return <Badge variant={difficulty === 'Easy' ? 'default' : difficulty === 'Medium' ? 'warning' : 'danger'}>{difficulty}</Badge>;
}

function kindBadge(kind: DayKind) {
  if (kind === 'study') return <Badge>Study day</Badge>;
  if (kind === 'revision') return <Badge variant="warning">Revision day</Badge>;
  return <Badge variant="warning">Final mock</Badge>;
}

export default function Roadmap() {
  const bundle = useData();
  const { state, toggleProblem, toggleTheory, toggleProjectTask, toggleSubjectTopic } = useProgress();
  const d = useDerived();
  const { months, problemById, taskById, subjectTopicById } = bundle;
  const lockedMonths = plan.months.filter((m) => !m.available);
  const location = useLocation();

  // Months are collapsible. By default only the month that contains today's
  // plan day is expanded (Month 1 before a start date is set; the last month
  // once the plan is finished). Other months open on click.
  const currentMonthNumber = d.currentMonth?.month ?? months[0]?.month ?? 1;
  const [openMonths, setOpenMonths] = useState<Set<number>>(() => new Set([currentMonthNumber]));
  const prevCurrentMonth = useRef(currentMonthNumber);
  useEffect(() => {
    if (prevCurrentMonth.current === currentMonthNumber) return;
    prevCurrentMonth.current = currentMonthNumber;
    setOpenMonths(new Set([currentMonthNumber]));
  }, [currentMonthNumber]);

  // Deep links (/roadmap#day-154, /roadmap#month-6) expand the month (and day)
  // before scrolling, so targets inside collapsed months are still reachable.
  useEffect(() => {
    const hash = location.hash.slice(1);
    if (!hash) return;
    const dayMatch = /^day-(\d+)$/.exec(hash);
    const monthMatch = /^month-(\d+)$/.exec(hash);
    const monthNumber = monthMatch
      ? Number(monthMatch[1])
      : dayMatch
        ? months.find((m) => m.days.some((day) => day.day === Number(dayMatch[1])))?.month ?? null
        : null;
    if (monthNumber === null || !months.some((m) => m.month === monthNumber)) return;
    setOpenMonths((prev) => (prev.has(monthNumber) ? prev : new Set(prev).add(monthNumber)));
    const timer = window.setTimeout(() => {
      const target = document.getElementById(hash);
      if (!target) return;
      if (dayMatch && target instanceof HTMLDetailsElement) target.open = true;
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 180);
    return () => window.clearTimeout(timer);
  }, [location.hash, location.key, months]);

  const toggleMonth = (monthNumber: number) => {
    setOpenMonths((prev) => {
      const next = new Set(prev);
      if (next.has(monthNumber)) next.delete(monthNumber);
      else next.add(monthNumber);
      return next;
    });
  };

  const renderDay = (day: PlanDay, dp: DayProgress) => {
    const problems = [...day.dsa.problemIds.map((id) => ({ id, revisit: false })), ...day.dsa.revisitIds.map((id) => ({ id, revisit: true }))]
      .map((x) => ({ ...x, item: problemById.get(x.id) }))
      .filter((x): x is { id: string; revisit: boolean; item: NonNullable<typeof x.item> } => !!x.item);
    const theory = day.dsa.theoryIds.map((id) => problemById.get(id)).filter((x): x is NonNullable<typeof x> => !!x);
    const tasks = (day.project?.taskIds ?? []).map((id) => taskById.get(id)).filter((x): x is NonNullable<typeof x> => !!x);
    const project = bundle.projectById.get(day.project?.projectId ?? '');
    const subject = day.subject ? bundle.subjectById.get(day.subject.subjectId) : undefined;
    const topics = (day.subject?.topicIds ?? []).map((id) => subjectTopicById.get(id)).filter((x): x is NonNullable<typeof x> => !!x);
    const itemCount = problems.length + theory.length + tasks.length + topics.length;

    return (
      <details
        key={day.day}
        id={`day-${day.day}`}
        open={dp.isToday || undefined}
        className={cn(
          'group scroll-mt-28 rounded-xl border bg-card transition-colors',
          dp.isToday ? 'border-primary/60 ring-1 ring-primary/30' : 'border-border',
        )}
      >
        <summary className="flex cursor-pointer list-none items-start gap-3 rounded-xl p-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-4 [&::-webkit-details-marker]:hidden">
          <span className="flex h-11 w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-secondary leading-tight">
            <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Day</span>
            <span className="text-sm font-semibold">{day.day}</span>
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm font-semibold">{day.title}</span>
              {kindBadge(day.kind)}
              {dp.isToday ? <Badge className="ring-1 ring-primary/40">Today</Badge> : null}
              {dp.complete ? (
                <Badge variant="outline" className="border-primary/30 text-primary">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Complete
                </Badge>
              ) : dp.isPast ? (
                <Badge variant="warning">{dp.pending.length} open</Badge>
              ) : null}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {dp.date ? formatDate(dp.date, 'medium') : 'Date appears once you pick a start date'} · {formatHours(day.hours.total)} planned
              {day.kind === 'study' ? ` · ${itemCount} items` : ` · ${day.dsa.revisionProblemIds?.length ?? 0} problems to re-solve`}
              {day.mock ? ` · mock ${formatMinutes(day.mock.minutes)}` : ''}
            </p>
          </div>
          <ChevronDown className="mt-1.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>

        <div className="border-t border-border/60 p-3.5 sm:p-4">
          {day.kind !== 'study' ? (
            <div className="grid items-start gap-4 md:grid-cols-2">
              <div className="space-y-3 rounded-xl border border-border/70 bg-background/30 p-3.5">
                <p className="text-sm leading-relaxed text-muted-foreground">{day.dsa.revisionRule}</p>
                {day.dsa.revisionProblemIds?.length ? (
                  <div>
                    <h4 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Re-solve without notes ({day.dsa.revisionProblemIds.length})</h4>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {day.dsa.revisionProblemIds.map((id) => {
                        const it = problemById.get(id);
                        if (!it) return null;
                        const key = it.duplicateOf ?? it.id;
                        return (
                          <Link
                            key={id}
                            to={`/dsa?focus=${key}`}
                            className={cn(
                              'rounded-full border px-2.5 py-1 text-xs transition-colors hover:border-primary/50 hover:text-primary',
                              state.problems[key]?.done ? 'border-primary/30 bg-primary/10 text-primary' : 'border-border bg-background',
                            )}
                          >
                            {it.name}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
              <div className="space-y-3">
                {day.mock ? (
                  <MockCard mock={day.mock} />
                ) : (
                  <p className="rounded-xl border border-border/70 bg-background/30 p-3.5 text-xs leading-relaxed text-muted-foreground">
                    No timed mock on this day — use the time to re-solve weak problems and tighten your notes.
                  </p>
                )}
                <p className="rounded-xl border border-border/70 bg-background/30 p-3.5 text-xs leading-relaxed text-muted-foreground">
                  Backlog and missed days are handled on the{' '}
                  <Link to="/missed" className="font-medium text-primary underline-offset-2 hover:underline">
                    Missed page
                  </Link>
                  .
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <section aria-label="DSA" className="rounded-xl border border-border/70 bg-background/30 p-3.5 sm:p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <h4 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">DSA</h4>
                  <span className="text-[11px] text-muted-foreground">
                    {pluralize(problems.length, 'problem')}
                    {theory.length ? ` · ${pluralize(theory.length, 'theory lesson')}` : ''}
                  </span>
                </div>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                  {problems.map(({ item, revisit }) => {
                    const key = item.duplicateOf ?? item.id;
                    const done = !!state.problems[key]?.done;
                    return (
                      <div key={item.id} className="flex items-start gap-2.5 rounded-lg border border-border/60 bg-card/50 p-2.5 transition-colors hover:border-primary/35">
                        <Checkbox checked={done} onCheckedChange={() => toggleProblem(key)} aria-label={`Mark ${item.name} as ${done ? 'not done' : 'done'}`} className="mt-0.5" />
                        <div className={cn('min-w-0 flex-1 space-y-1.5', done && 'opacity-60')}>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <Link to={`/dsa?focus=${key}`} className={cn('text-sm font-medium underline-offset-2 hover:text-primary hover:underline', done && 'line-through')}>
                              {item.name}
                            </Link>
                            <DiffBadge difficulty={item.difficulty} />
                            {revisit ? <Badge variant="secondary">Revisit</Badge> : null}
                          </div>
                          <DsaLinkChips links={item.links} />
                        </div>
                      </div>
                    );
                  })}
                  {theory.map((item) => {
                    const done = !!state.theory[item.id]?.done;
                    return (
                      <div key={item.id} className="flex items-start gap-2.5 rounded-lg border border-border/60 bg-card/50 p-2.5 transition-colors hover:border-primary/35">
                        <Checkbox checked={done} onCheckedChange={() => toggleTheory(item.id)} aria-label={`Mark theory lesson ${item.name} as ${done ? 'not done' : 'done'}`} className="mt-0.5" />
                        <div className={cn('min-w-0 flex-1 space-y-1.5', done && 'opacity-60')}>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <Link to={`/dsa?focus=${item.id}`} className={cn('text-sm font-medium underline-offset-2 hover:text-primary hover:underline', done && 'line-through')}>
                              {item.name}
                            </Link>
                            <Badge variant="secondary">Theory</Badge>
                          </div>
                          <DsaLinkChips links={item.links} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <div className={cn('grid grid-cols-1 items-start gap-4', subject && day.subject && 'md:grid-cols-2')}>
                <section aria-label="Project task" className="min-w-0 rounded-xl border border-border/70 bg-background/30 p-3.5">
                  <h4 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Project{project ? ` · ${project.title}` : ''}</h4>
                  {tasks.length ? (
                    <div className="mt-2 space-y-1">
                      {tasks.map(({ task }) => {
                        const done = !!state.projectTasks[task.id]?.done;
                        return (
                          <div key={task.id} className="flex items-start gap-2.5 rounded-lg px-1 py-1.5 hover:bg-secondary/40">
                            <Checkbox checked={done} onCheckedChange={() => toggleProjectTask(task.id)} aria-label={`Mark project task ${task.title} as ${done ? 'not done' : 'done'}`} className="mt-0.5" />
                            <div className={cn('min-w-0 flex-1', done && 'opacity-60')}>
                              <Link to={`/projects#task-${task.id}`} className={cn('text-sm font-medium underline-offset-2 hover:text-primary hover:underline', done && 'line-through')}>
                                {task.title}
                              </Link>
                              <p className="text-xs leading-relaxed text-muted-foreground">{task.deliverable}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-muted-foreground">Buffer day — no new project task.</p>
                  )}
                </section>

                {subject && day.subject ? (
                  <section aria-label="Core subject" className="min-w-0 rounded-xl border border-border/70 bg-background/30 p-3.5">
                    <h4 className="flex flex-wrap items-center gap-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      {subject.name}
                      {day.subject.oneShotDay && subject.oneShot ? <LinkChip link={subject.oneShot.link} slot="one-shot" /> : null}
                    </h4>
                    <div className="mt-2 space-y-1">
                      {topics.map((topic) => {
                        const done = !!state.subjectTopics[topic.id]?.done;
                        return (
                          <div key={topic.id} className="flex items-start gap-2.5 rounded-lg px-1 py-1.5 hover:bg-secondary/40">
                            <Checkbox checked={done} onCheckedChange={() => toggleSubjectTopic(topic.id)} aria-label={`Mark ${topic.title} as studied`} className="mt-0.5" />
                            <div className={cn('min-w-0 flex-1', done && 'opacity-60')}>
                              <Link to={`/subjects#topic-${topic.id}`} className={cn('text-sm font-medium underline-offset-2 hover:text-primary hover:underline', done && 'line-through')}>
                                {topic.title}
                              </Link>
                              <p className="text-xs leading-relaxed text-muted-foreground">{topic.summary}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </details>
    );
  };

  return (
    <div className="space-y-8">
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
              <CalendarRange className="h-5 w-5 text-primary" aria-hidden="true" /> The 180-day roadmap
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {site.tagline}{' '}
              {lockedMonths.length === 0
                ? `All ${plan.months.length} months are fully open — every month was authored, link-checked and approved before it unlocked.`
                : `${months.length === 1 ? 'Month 1 is' : `Months 1–${months.length} are`} fully open, and each later month is authored and link-checked before it appears.`}
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-x-5 gap-y-2 rounded-xl border border-border/70 bg-secondary/40 px-4 py-3 text-xs">
            <div>
              <dt className="text-muted-foreground">Day 1</dt>
              <dd className="font-medium">{d.effectiveStart ? formatDate(d.effectiveStart, 'medium') : 'Not set'}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Day 180</dt>
              <dd className="font-medium">{d.endDate ? formatDate(d.endDate, 'medium') : 'Not set'}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Today</dt>
              <dd className="font-medium">{d.hasStarted ? `Day ${d.planDay}` : d.beforeStart ? 'Not started' : '—'}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Shifted</dt>
              <dd className="font-medium">{d.totalShiftDays > 0 ? `+${d.totalShiftDays} days` : 'No'}</dd>
            </div>
          </dl>
        </div>
        <div className="mt-5 space-y-1.5">
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="font-medium">Completed through Day {d.completedThroughDay}</span>
            <span className="text-muted-foreground">{d.completedThroughDay} of 180 days</span>
          </div>
          <Progress value={(d.completedThroughDay / plan.totalDays) * 100} aria-label="Days completed out of 180" />
          <p className="text-xs text-muted-foreground">
            {!state.startDate ? (
              <>
                No start date yet.{' '}
                <Link to="/" className="font-medium text-primary underline-offset-2 hover:underline">
                  Pick one on the dashboard
                </Link>{' '}
                to put real dates on every day.
              </>
            ) : d.daysBehind > 0 ? (
              <>
                {d.daysBehind} {d.daysBehind === 1 ? 'day is' : 'days are'} behind schedule.{' '}
                <Link to="/missed" className="font-medium text-primary underline-offset-2 hover:underline">
                  Shift the schedule or clear the backlog
                </Link>
                .
              </>
            ) : (
              'A day counts as complete when every DSA item, project task and subject topic on it is ticked off. Revision days count as complete once the days before them are — and, from Month 5, once any timed mock scheduled on the day is ticked.'
            )}
          </p>
        </div>
      </Card>

      {months.map((month) => {
        const monthMeta = plan.months.find((m) => m.month === month.month) ?? plan.months[0];
        const titleId = `month-title-${month.month}`;
        const daysId = `month-${month.month}-days`;
        const isOpen = openMonths.has(month.month);
        const isCurrent = month.month === currentMonthNumber;
        const firstDay = month.days[0]?.day ?? (month.month - 1) * 30 + 1;
        const lastDay = month.days[month.days.length - 1]?.day ?? month.month * 30;
        const daysComplete = month.days.filter((day) => d.dayByNumber.get(day.day)?.complete).length;
        return (
          <section key={month.month} aria-labelledby={titleId} id={`month-${month.month}`} className="scroll-mt-24">
            <h2 id={titleId}>
              <button
                type="button"
                id={`month-toggle-${month.month}`}
                aria-expanded={isOpen}
                aria-controls={daysId}
                onClick={() => toggleMonth(month.month)}
                className={cn(
                  'flex w-full items-start gap-3 rounded-xl border bg-card p-4 text-left transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:gap-4 sm:p-5',
                  isOpen ? 'border-primary/40' : 'border-border',
                )}
              >
                <span className="flex h-11 w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-secondary leading-tight">
                  <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Month</span>
                  <span className="text-sm font-semibold">{month.month}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="text-lg font-semibold tracking-tight sm:text-xl">
                      Month {month.month} · {monthMeta.title}
                    </span>
                    {isCurrent ? <Badge className="ring-1 ring-primary/40">Current month</Badge> : null}
                    <Badge variant="outline" className="border-primary/30 text-primary">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Unlocked
                    </Badge>
                  </span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    {monthMeta.subtitle} · about {monthMeta.hoursPerDay} a day · {monthMeta.theme}
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    Days {firstDay}–{lastDay} · {daysComplete} of {month.days.length} days complete
                    {isOpen ? '' : ' · click to expand'}
                  </span>
                </span>
                <ChevronDown
                  className={cn('mt-1 h-5 w-5 shrink-0 text-muted-foreground transition-transform', isOpen && 'rotate-180')}
                  aria-hidden="true"
                />
              </button>
            </h2>
            <div id={daysId} hidden={!isOpen} className="mt-3">
              <div className="space-y-2.5">{month.days.map((day) => renderDay(day, d.dayByNumber.get(day.day)!))}</div>
            </div>
          </section>
        );
      })}

      {lockedMonths.length ? (
        <section aria-labelledby="months-locked">
          <div>
            <h2 id="months-locked" className="text-xl font-semibold tracking-tight">
              Coming next
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">Each month is added, link-verified and approved before it unlocks here.</p>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {lockedMonths.map((m) => (
              <Card key={m.month} className="flex flex-col border-dashed bg-card/60 p-5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline">Month {m.month}</Badge>
                  <Lock className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                </div>
                <h3 className="mt-3 font-semibold leading-snug">{m.title}</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {m.subtitle} · about {m.hoursPerDay} a day
                </p>
                <p className="mt-2.5 flex-1 text-sm leading-relaxed text-muted-foreground">{m.summary}</p>
                <p className="mt-3 text-xs text-muted-foreground/80">Locked until the previous month is approved and this month&apos;s content is added.</p>
              </Card>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
