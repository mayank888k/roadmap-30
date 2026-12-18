import { useMemo } from 'react';
import type { DayKind, DayMock, MonthData, PlanDay } from '@/data/schema';
import { useData } from '@/lib/data';
import { useProgress } from '@/lib/progress';
import { addDays, diffDays, localDateStr } from '@/lib/dates';

export type TaskKind = 'problem' | 'theory' | 'project' | 'subject' | 'mock';

export interface PendingItem {
  kind: TaskKind;
  id: string;
  label: string;
  sub: string;
  /** where the item lives when it is not a DSA, project or subject entry */
  href?: string;
}

export interface DayProgress {
  day: number;
  week: number;
  kind: DayKind;
  title: string;
  focus: string;
  /** calendar date of this plan day, once a start date is set */
  date: string | null;
  pending: PendingItem[];
  complete: boolean;
  isToday: boolean;
  isPast: boolean;
}

export interface DerivedProgress {
  today: string;
  effectiveStart: string | null;
  endDate: string | null;
  /** 1-based day on the calendar relative to effective start; can be ≤ 0 or > 180 */
  calendarDay: number | null;
  /** clamped plan day (1..180) once the plan has started, else null */
  planDay: number | null;
  hasStarted: boolean;
  beforeStart: boolean;
  finished: boolean;
  totalShiftDays: number;
  completedThroughDay: number;
  daysBehind: number;
  backlogDays: DayProgress[];
  backlogItems: PendingItem[];
  dueToday: PendingItem[];
  dayProgress: DayProgress[];
  dayByNumber: Map<number, DayProgress>;
  planDayData: PlanDay | null;
  /** authored month that contains today's plan day (Month 1 when the plan has not started; null when today's month is not authored yet) */
  currentMonth: MonthData | null;
  dateForDay: (day: number) => string | null;
  streak: number;
  totals: {
    tasksTotal: number;
    tasksDone: number;
    problemsTotal: number;
    problemsDone: number;
    theoryTotal: number;
    theoryDone: number;
    projectTotal: number;
    projectDone: number;
    subjectTotal: number;
    subjectDone: number;
    mockTotal: number;
    mockDone: number;
    starred: number;
  };
}

const MOCK_TYPE_LABEL: Record<DayMock['type'], string> = {
  dsa: 'Timed DSA',
  design: 'Design',
  project: 'Project deep-dive',
  full: 'Full loop',
};

export function useDerived(): DerivedProgress {
  const bundle = useData();
  const { state } = useProgress();
  const { months, problemById, taskById, subjectTopicById, subjectById, topicTitleById } = bundle;
  const progress = state;

  return useMemo(() => {
    const today = localDateStr();
    const days = months.flatMap((m) => m.days);
    const totalShiftDays = progress.shifts.reduce((s, x) => s + (Number(x.days) || 0), 0);
    const effectiveStart = progress.startDate ? addDays(progress.startDate, totalShiftDays) : null;
    const endDate = effectiveStart ? addDays(effectiveStart, 179) : null;
    const calendarDay = effectiveStart ? diffDays(effectiveStart, today) + 1 : null;
    const hasStarted = calendarDay !== null && calendarDay >= 1;
    const beforeStart = calendarDay !== null && calendarDay < 1;
    const finished = calendarDay !== null && calendarDay > 180;
    const planDay = calendarDay === null ? null : Math.min(180, Math.max(1, calendarDay));

    const dateForDay = (day: number): string | null => (effectiveStart ? addDays(effectiveStart, day - 1) : null);

    const pendingForDay = (d: PlanDay): PendingItem[] => {
      const out: PendingItem[] = [];
      // A timed mock scheduled on the day is tracked like any other task.
      if (d.mock && !progress.mocks[d.mock.id]?.done) {
        out.push({
          kind: 'mock',
          id: d.mock.id,
          label: d.mock.title,
          sub: `${MOCK_TYPE_LABEL[d.mock.type]} mock · ${d.mock.minutes} min · Day ${d.day}`,
          href: `/roadmap#day-${d.day}`,
        });
      }
      if (d.kind !== 'study') return out;
      const pushProblem = (id: string) => {
        // a revisit entry is the same problem as its canonical first occurrence
        const canonical = problemById.get(id)?.duplicateOf ?? id;
        if (progress.problems[canonical]?.done) return;
        const it = problemById.get(canonical);
        out.push({ kind: 'problem', id: canonical, label: it?.name ?? canonical, sub: (it && topicTitleById.get(it.topicId)) || 'DSA problem' });
      };
      d.dsa.problemIds.forEach(pushProblem);
      d.dsa.revisitIds.forEach(pushProblem);
      for (const id of d.dsa.theoryIds) {
        if (progress.theory[id]?.done) continue;
        const it = problemById.get(id);
        out.push({ kind: 'theory', id, label: it?.name ?? id, sub: (it && topicTitleById.get(it.topicId)) || 'DSA theory' });
      }
      for (const id of d.project?.taskIds ?? []) {
        if (progress.projectTasks[id]?.done) continue;
        const t = taskById.get(id);
        out.push({ kind: 'project', id, label: t?.task.title ?? id, sub: t?.project.title ?? 'Project' });
      }
      for (const id of d.subject?.topicIds ?? []) {
        if (progress.subjectTopics[id]?.done) continue;
        const t = subjectTopicById.get(id);
        const sname = d.subject ? subjectById.get(d.subject.subjectId)?.name ?? 'Subject' : 'Subject';
        out.push({ kind: 'subject', id, label: t?.title ?? id, sub: sname });
      }
      return out;
    };

    const dayProgress: DayProgress[] = [];
    let allPrevComplete = true;
    for (const d of days) {
      const pending = pendingForDay(d);
      // Revision / final days carry no new problems; they count as complete
      // once every earlier day is complete and any mock scheduled on the day
      // itself is ticked.
      const complete: boolean = d.kind !== 'study' ? allPrevComplete && pending.length === 0 : pending.length === 0;
      dayProgress.push({
        day: d.day,
        week: d.week,
        kind: d.kind,
        title: d.title,
        focus: d.focus,
        date: dateForDay(d.day),
        pending,
        complete,
        isToday: hasStarted && planDay === d.day,
        isPast: hasStarted && planDay !== null && d.day < planDay,
      });
      allPrevComplete = allPrevComplete && complete;
    }

    let completedThroughDay = 0;
    for (const dp of dayProgress) {
      if (dp.complete) completedThroughDay = dp.day;
      else break;
    }

    // overdue = days strictly before today's plan day that still have open tasks
    const backlogDays = hasStarted && planDay !== null ? dayProgress.filter((d) => d.day < planDay && d.pending.length > 0) : [];
    const backlogItems = backlogDays.flatMap((d) => d.pending.map((p) => ({ ...p })));
    const dueToday = hasStarted && planDay !== null ? dayProgress.find((d) => d.day === planDay)?.pending ?? [] : [];

    const dayByNumber = new Map(dayProgress.map((d) => [d.day, d]));
    const planDayData = planDay !== null ? days.find((d) => d.day === planDay) ?? null : null;
    const currentMonth =
      planDay === null
        ? months[0] ?? null
        : months.find((m) => planDay >= m.dayStart && planDay <= m.dayEnd) ?? (finished || !hasStarted ? months[months.length - 1] ?? null : null);

    const problemSet = new Set<string>();
    const theorySet = new Set<string>();
    const projectSet = new Set<string>();
    const subjectSet = new Set<string>();
    const mockSet = new Set<string>();
    for (const d of days) {
      if (d.mock) mockSet.add(d.mock.id);
      if (d.kind !== 'study') continue;
      d.dsa.problemIds.forEach((id) => problemSet.add(problemById.get(id)?.duplicateOf ?? id));
      d.dsa.revisitIds.forEach((id) => problemSet.add(problemById.get(id)?.duplicateOf ?? id));
      d.dsa.theoryIds.forEach((id) => theorySet.add(id));
      (d.project?.taskIds ?? []).forEach((id) => projectSet.add(id));
      (d.subject?.topicIds ?? []).forEach((id) => subjectSet.add(id));
    }
    const countDone = (set: Set<string>, rec: Record<string, { done?: boolean }>) => {
      let n = 0;
      for (const id of set) if (rec[id]?.done) n++;
      return n;
    };
    const problemsDone = countDone(problemSet, progress.problems);
    const theoryDone = countDone(theorySet, progress.theory);
    const projectDone = countDone(projectSet, progress.projectTasks);
    const subjectDone = countDone(subjectSet, progress.subjectTopics);
    const mockDone = countDone(mockSet, progress.mocks);
    const tasksTotal = problemSet.size + theorySet.size + projectSet.size + subjectSet.size + mockSet.size;
    const tasksDone = problemsDone + theoryDone + projectDone + subjectDone + mockDone;

    let streak = 0;
    if (Object.keys(progress.activity).length) {
      let cursor = today;
      if (!(Number(progress.activity[today] || 0) > 0)) cursor = addDays(today, -1);
      while (Number(progress.activity[cursor] || 0) > 0 && streak < 3660) {
        streak++;
        cursor = addDays(cursor, -1);
      }
    }

    return {
      today,
      effectiveStart,
      endDate,
      calendarDay,
      planDay,
      hasStarted,
      beforeStart,
      finished,
      totalShiftDays,
      completedThroughDay,
      daysBehind: backlogDays.length,
      backlogDays,
      backlogItems,
      dueToday,
      dayProgress,
      dayByNumber,
      planDayData,
      currentMonth,
      dateForDay,
      streak,
      totals: {
        tasksTotal,
        tasksDone,
        problemsTotal: problemSet.size,
        problemsDone,
        theoryTotal: theorySet.size,
        theoryDone,
        projectTotal: projectSet.size,
        projectDone,
        subjectTotal: subjectSet.size,
        subjectDone,
        mockTotal: mockSet.size,
        mockDone,
        starred: progress.starred.length,
      },
    };
  }, [months, problemById, taskById, subjectTopicById, subjectById, topicTitleById, progress]);
}
