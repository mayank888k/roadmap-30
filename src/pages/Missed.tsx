import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarClock, CheckCircle2, CircleAlert, FastForward, History, ListChecks, RotateCcw } from 'lucide-react';
import type { ReactNode } from 'react';
import { StartDateForm } from '@/components/StartDateForm';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { formatDate, formatTimestamp } from '@/lib/dates';
import { useDerived, type DayProgress, type PendingItem, type TaskKind } from '@/lib/derived';
import { useProgress } from '@/lib/progress';
import { cn, pluralize } from '@/lib/utils';

const KIND_META: Record<TaskKind, { label: string; plural?: string; className: string }> = {
  problem: { label: 'DSA problem', className: 'border-primary/25 bg-primary/10 text-primary' },
  theory: { label: 'DSA theory', plural: 'DSA theory lessons', className: 'border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300' },
  project: { label: 'Project', className: 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300' },
  subject: { label: 'Subject', className: 'border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-300' },
  mock: { label: 'Mock interview', plural: 'Mock interviews', className: 'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300' },
};

function Stat({ icon: Icon, label, value, hint }: { icon: typeof CalendarClock; label: string; value: string; hint: ReactNode }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
        <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
      </div>
      <div className="mt-2 text-2xl font-semibold tracking-tight">{value}</div>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{hint}</p>
    </Card>
  );
}

function BacklogRow({ item }: { item: PendingItem }) {
  const { toggleProblem, toggleTheory, toggleProjectTask, toggleSubjectTopic, toggleMock } = useProgress();
  const meta = KIND_META[item.kind];
  const toggle = () => {
    if (item.kind === 'problem') toggleProblem(item.id);
    else if (item.kind === 'theory') toggleTheory(item.id);
    else if (item.kind === 'project') toggleProjectTask(item.id);
    else if (item.kind === 'subject') toggleSubjectTopic(item.id);
    else toggleMock(item.id);
  };
  const href =
    item.href ??
    (item.kind === 'project'
      ? `/projects#task-${item.id}`
      : item.kind === 'subject'
        ? `/subjects#topic-${item.id}`
        : `/dsa?focus=${item.id}`);

  return (
    <div className="flex items-start gap-2.5 rounded-lg px-1 py-2 transition-colors hover:bg-secondary/40">
      <Checkbox checked={false} onCheckedChange={toggle} aria-label={`Mark ${item.label} as done`} className="mt-0.5" />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Link to={href} className="text-sm font-medium leading-snug underline-offset-2 hover:text-primary hover:underline">
            {item.label}
          </Link>
          <span className={cn('inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium leading-none', meta.className)}>{meta.label}</span>
        </div>
        <p className="text-xs text-muted-foreground">{item.sub}</p>
      </div>
    </div>
  );
}

function BacklogDay({ day }: { day: DayProgress }) {
  // group pending items by kind, keeping their original order
  const order: TaskKind[] = ['problem', 'theory', 'project', 'subject', 'mock'];
  const grouped = order
    .map((kind) => ({ kind, items: day.pending.filter((p) => p.kind === kind) }))
    .filter((g) => g.items.length);

  return (
    <div className="rounded-xl border border-border/70 bg-background/40 p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="inline-flex h-9 w-12 shrink-0 items-center justify-center rounded-lg bg-secondary text-sm font-semibold">D{day.day}</span>
        <div className="min-w-0 flex-1">
          <Link to={`/roadmap#day-${day.day}`} className="text-sm font-semibold underline-offset-2 hover:text-primary hover:underline">
            {day.title}
          </Link>
          <p className="text-xs text-muted-foreground">
            {day.date ? `${formatDate(day.date, 'medium')} · ` : ''}
            {day.pending.length} open {day.pending.length === 1 ? 'task' : 'tasks'}
          </p>
        </div>
        <Badge variant="warning">Behind</Badge>
      </div>
      <div className="mt-2.5 space-y-2 sm:pl-[60px]">
        {grouped.map((g) => (
          <div key={g.kind}>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground/80">{KIND_META[g.kind].plural ?? `${KIND_META[g.kind].label}s`}</p>
            <div className="mt-0.5 divide-y divide-border/40">
              {g.items.map((item) => (
                <BacklogRow key={`${item.kind}:${item.id}`} item={item} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Missed() {
  const { state, setStartDate, addShift } = useProgress();
  const d = useDerived();
  const [customDays, setCustomDays] = useState('1');
  const [justShifted, setJustShifted] = useState<string | null>(null);

  const parsedCustom = Math.min(14, Math.max(1, Math.round(Number(customDays) || 0)));
  const customValid = Number.isFinite(Number(customDays)) && Number(customDays) >= 1 && Number(customDays) <= 14;

  const backlogHours = useMemo(() => d.backlogDays.reduce((s, day) => s + (day.pending.length ? 1 : 0), 0), [d.backlogDays]);

  if (!state.startDate) {
    return (
      <div className="space-y-6">
        <div className="max-w-3xl">
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <CalendarClock className="h-5 w-5 text-primary" aria-hidden="true" /> Missed days &amp; catch-up
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Pick a start date and the roadmap begins counting plan days. Any day that passes with tasks still open shows up here, where you can either clear
            the backlog or shift the rest of the schedule forward.
          </p>
        </div>
        <Card className="p-5 sm:p-6">
          <h2 className="text-base font-semibold leading-snug tracking-tight">Set your start date</h2>
          <CardDescription className="mt-1">Day 1 is the first plan day. You can change this later in Progress settings.</CardDescription>
          <div className="mt-4">
            <StartDateForm inputId="missed-start-date" />
          </div>
          <div className="mt-6 rounded-xl border border-border/70 bg-background/40 p-4">
            <h2 className="text-sm font-semibold">How catch-up works</h2>
            <ul className="mt-2 space-y-2 text-sm leading-relaxed text-muted-foreground">
              <li className="flex gap-2.5">
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>A day counts as <span className="font-medium text-foreground">behind</span> when its calendar date has passed and any DSA problem, theory lesson, project task, subject topic or mock interview on it is still unticked.</span>
              </li>
              <li className="flex gap-2.5">
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>Revision days (every 7th day) carry no new problems — only a short timed mock interview from Month 5 onward. They are free buffer days for finishing anything you owe, and a mock day counts as behind only if that mock is still unticked.</span>
              </li>
              <li className="flex gap-2.5">
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>Shifting forward by <span className="font-medium text-foreground">N days</span> moves every remaining plan day later by N days so you are back on track; your shift history is kept below.</span>
              </li>
            </ul>
          </div>
        </Card>
      </div>
    );
  }

  if (d.beforeStart) {
    return (
      <div className="space-y-6">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <CalendarClock className="h-5 w-5 text-primary" aria-hidden="true" /> Missed days &amp; catch-up
        </h1>
        <Card className="p-5 sm:p-6">
          <h2 className="text-base font-semibold leading-snug tracking-tight">Your plan has not started yet</h2>
          <CardDescription className="mt-1">
            Day 1 is {formatDate(d.effectiveStart, 'long')}. Come back on or after that date to track missed days.
          </CardDescription>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button type="button" onClick={() => setStartDate(d.today)}>
              Start today instead
            </Button>
            <Button asChild variant="outline">
              <Link to="/roadmap">Preview the plan</Link>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const doShift = (days: number, auto: boolean) => {
    if (!Number.isFinite(days) || days < 1) return;
    const n = Math.min(14, Math.round(days));
    addShift(n, d.daysBehind, auto ? `Catch up: shifted ${n} ${n === 1 ? 'day' : 'days'} to absorb ${pluralize(d.daysBehind, 'missed day')}` : `Manual schedule shift (+${n} ${n === 1 ? 'day' : 'days'})`);
    setJustShifted(`Schedule shifted forward by ${pluralize(n, 'day')}. You are now back on track.`);
  };

  const onTrack = d.daysBehind === 0;
  const totalBacklog = d.backlogItems.length;

  return (
    <div className="space-y-6">
      <div className="max-w-3xl">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <CalendarClock className="h-5 w-5 text-primary" aria-hidden="true" /> Missed days &amp; catch-up
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          A day is behind when its date has passed and it still has unticked tasks. Either finish the backlog below — it clears itself as you tick items off — or
          shift the rest of the plan forward.
        </p>
      </div>

      <section aria-label="Catch-up overview" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          icon={CalendarClock}
          label="Today is plan day"
          value={`${d.planDay} / 180`}
          hint={`${formatDate(d.today, 'medium')} · started ${formatDate(d.effectiveStart, 'medium')}`}
        />
        <Stat
          icon={CircleAlert}
          label="Days behind"
          value={String(d.daysBehind)}
          hint={
            d.daysBehind === 0
              ? 'Nothing overdue. Every past day is fully complete.'
              : `${pluralize(d.daysBehind, 'past day')} still ${d.daysBehind === 1 ? 'has' : 'have'} open work.`
          }
        />
        <Stat
          icon={ListChecks}
          label="Backlog items"
          value={String(totalBacklog)}
          hint={
            totalBacklog === 0
              ? 'No open tasks from earlier days.'
              : `Across ${pluralize(backlogHours, 'overdue day')}. Tick them below as you clear them.`
          }
        />
        <Stat
          icon={FastForward}
          label="Total schedule shift"
          value={d.totalShiftDays > 0 ? `+${pluralize(d.totalShiftDays, 'day')}` : '0 days'}
          hint={
            d.effectiveStart
              ? `Target end date is now ${formatDate(d.endDate, 'medium')} (Day 180).`
              : ''
          }
        />
      </section>

      {d.finished ? (
        <Card className="border-primary/30 p-5">
            <h2 className="flex items-center gap-2 text-base font-semibold leading-snug tracking-tight">
              <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" /> You are past Day 180
            </h2>
          <CardDescription className="mt-1">
            The 180-day window is over. This page still lists any unfinished work from the authored months and lets you shift the schedule if you want a longer runway.
          </CardDescription>
        </Card>
      ) : null}

      {/* Shift card */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex items-center gap-2 text-base font-semibold leading-snug tracking-tight">
              <FastForward className="h-4 w-4 text-primary" aria-hidden="true" /> Shift the schedule
            </h2>
            {onTrack ? (
              <Badge>
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> You&apos;re on track
              </Badge>
            ) : (
              <Badge variant="warning">{pluralize(d.daysBehind, 'day')} behind</Badge>
            )}
          </div>
          <CardDescription>
            Shifting by N days pushes today&apos;s plan day back by N — so you are on Day {Math.max(1, (d.planDay ?? 1) - d.daysBehind)} again. Tasks already ticked stay
            ticked, and notes, stars and the start date are untouched.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {justShifted ? (
            <p role="status" className="flex items-start gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2.5 text-sm text-primary">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {justShifted}
            </p>
          ) : null}

          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            {!onTrack ? (
              <div className="space-y-1.5">
                <Button type="button" onClick={() => doShift(d.daysBehind, true)} disabled={d.daysBehind > 14}>
                  <FastForward aria-hidden="true" /> Shift forward by {pluralize(Math.min(14, d.daysBehind), 'day')}
                </Button>
                <p className="text-xs text-muted-foreground">
                  {d.daysBehind > 14
                    ? 'More than 14 days behind — use the custom shift below to move in chunks, or clear the backlog instead.'
                    : `Moves Day ${d.planDay} to ${formatDate(d.dateForDay(Math.min(180, (d.planDay ?? 1) + d.daysBehind)), 'medium')}, absorbing every overdue day at once.`}
                </p>
              </div>
            ) : (
              <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
                Nothing is overdue, so there is no catch-up shift to apply. You can still add a planned break — for example before a trip — so upcoming days do not
                turn into a backlog.
              </p>
            )}

            <form
              className="flex flex-wrap items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (customValid) doShift(parsedCustom, false);
              }}
            >
              <div className="space-y-1">
                <label htmlFor="shift-days" className="text-xs font-medium">
                  Custom shift (1–14 days)
                </label>
                <div className="flex items-center gap-2">
                  <Input
                    id="shift-days"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={14}
                    value={customDays}
                    onChange={(e) => setCustomDays(e.target.value)}
                    className="w-20"
                    aria-invalid={!customValid}
                  />
                  <Button type="submit" variant="outline" disabled={!customValid}>
                    {onTrack ? 'Add rest days' : 'Shift'}
                  </Button>
                </div>
              </div>
            </form>
          </div>

          <div className="rounded-lg border border-border/70 bg-background/40 p-3 text-xs leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground/90">What counts as behind?</span> Every day before today whose tasks are not all ticked. Revision days need
            nothing of their own, except any timed mock scheduled on the day from Month 5 onward; revision days without a mock are never listed. Clearing the backlog is
            always free — if you finish the overdue items without shifting, the plan is simply on track again.
          </div>
        </CardContent>
      </Card>

      {/* Backlog */}
      <section aria-labelledby="backlog-title" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="backlog-title" className="text-lg font-semibold tracking-tight">
              Backlog {totalBacklog ? `(${totalBacklog})` : ''}
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {totalBacklog
                ? 'Overdue work, oldest day first. Tick an item to complete it right here — it disappears from the backlog immediately.'
                : 'Nothing overdue. Closed days are complete, and revision days carry nothing forward beyond a scheduled mock.'}
            </p>
          </div>
        </div>

        {totalBacklog ? (
          <div className="space-y-3">
            {d.backlogDays.map((day) => (
              <BacklogDay key={day.day} day={day} />
            ))}
          </div>
        ) : (
          <Card className="flex flex-col items-center gap-2 border-dashed p-8 text-center">
            <CheckCircle2 className="h-8 w-8 text-primary" aria-hidden="true" />
            <p className="text-sm font-medium">Backlog is clear</p>
            <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
              Every day before today is fully ticked. Keep going — today&apos;s plan is on the dashboard.
            </p>
            <Button asChild variant="outline" size="sm" className="mt-2">
              <Link to="/">
                Go to today&apos;s plan <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </Card>
        )}
      </section>

      {/* Shift history */}
      <Card>
        <CardHeader className="pb-3">
          <h2 className="flex items-center gap-2 text-base font-semibold leading-snug tracking-tight">
            <History className="h-4 w-4 text-primary" aria-hidden="true" /> Shift history
          </h2>
          <CardDescription>Every shift applied to this plan, newest first. Changing the start date clears this history.</CardDescription>
        </CardHeader>
        <CardContent>
          {state.shifts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No shifts yet — your schedule has run on its original dates.</p>
          ) : (
            <ol className="space-y-2">
              {[...state.shifts].reverse().map((s, i) => (
                <li key={`${s.at}-${i}`} className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-border/70 bg-background/40 px-3 py-2.5 text-sm">
                  <Badge>+{pluralize(s.days, 'day')}</Badge>
                  <span className="text-muted-foreground">{formatTimestamp(s.at)}</span>
                  {s.behindAtShift ? <Badge variant="warning">Was {pluralize(s.behindAtShift, 'day')} behind</Badge> : null}
                  {s.reason ? <span className="w-full text-xs text-muted-foreground sm:w-auto">{s.reason}</span> : null}
                </li>
              ))}
            </ol>
          )}
          {d.totalShiftDays > 0 ? (
            <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
              <RotateCcw className="h-3 w-3" aria-hidden="true" /> Day {d.planDay} of 180 maps to {formatDate(d.today, 'medium')} after {pluralize(d.totalShiftDays, 'day')} of shift.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
