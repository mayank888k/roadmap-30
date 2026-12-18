import { useMemo } from 'react';
import { addDays, formatDate, localDateStr } from '@/lib/dates';
import { cn } from '@/lib/utils';

/** GitHub-style activity grid: one cell per day, last `weeks` weeks ending today. */
export function Heatmap({ activity, weeks = 18, className }: { activity: Record<string, number>; weeks?: number; className?: string }) {
  const today = localDateStr();
  const { cells, activeDays, totalCompletions } = useMemo(() => {
    const parts = today.split('-').map(Number);
    const dow = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2])).getUTCDay(); // 0 = Sunday
    const start = addDays(today, -dow - (weeks - 1) * 7);
    const out: { date: string; count: number; future: boolean }[] = [];
    let active = 0;
    let total = 0;
    for (let i = 0; i < weeks * 7; i++) {
      const date = addDays(start, i);
      const future = date > today;
      const count = future ? 0 : Number(activity[date] || 0);
      if (count > 0) {
        active++;
        total += count;
      }
      out.push({ date, count, future });
    }
    return { cells: out, activeDays: active, totalCompletions: total };
  }, [activity, today, weeks]);

  return (
    <div className={className}>
      <div
        role="img"
        aria-label={`Activity heatmap for the last ${weeks} weeks: ${activeDays} active ${activeDays === 1 ? 'day' : 'days'} and ${totalCompletions} completed ${totalCompletions === 1 ? 'task' : 'tasks'}.`}
        className="scrollbar-thin overflow-x-auto pb-1"
      >
        <div className="grid w-max grid-flow-col grid-rows-7 gap-[3px]" aria-hidden="true">
          {cells.map((c) => (
            <div
              key={c.date}
              title={c.future ? '' : `${formatDate(c.date, 'medium')}: ${c.count} ${c.count === 1 ? 'task' : 'tasks'} completed`}
              className={cn(
                'h-3 w-3 rounded-[3px]',
                c.future && 'bg-transparent',
                !c.future && c.count === 0 && 'bg-secondary',
                c.count === 1 && 'bg-primary/35 dark:bg-[#8FE9D6]/35',
                c.count === 2 && 'bg-primary/60 dark:bg-[#8FE9D6]/65',
                c.count >= 3 && 'bg-primary dark:bg-[#8FE9D6]',
              )}
            />
          ))}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 text-[11px] text-muted-foreground">
        <span>
          {activeDays} active {activeDays === 1 ? 'day' : 'days'} in the last {weeks} weeks
        </span>
        <span className="inline-flex items-center gap-1.5" aria-hidden="true">
          Less
          <span className="h-2.5 w-2.5 rounded-[3px] bg-secondary" />
          <span className="h-2.5 w-2.5 rounded-[3px] bg-primary/35 dark:bg-[#8FE9D6]/35" />
          <span className="h-2.5 w-2.5 rounded-[3px] bg-primary/60 dark:bg-[#8FE9D6]/65" />
          <span className="h-2.5 w-2.5 rounded-[3px] bg-primary dark:bg-[#8FE9D6]" />
          More
        </span>
      </div>
    </div>
  );
}
