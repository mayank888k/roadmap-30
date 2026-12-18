import { useState, type FormEvent } from 'react';
import { CalendarDays } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { localDateStr } from '@/lib/dates';
import { useProgress } from '@/lib/progress';
import { cn } from '@/lib/utils';

/** Date picker with a "Start today" shortcut. Used on the dashboard and the missed-days page. */
export function StartDateForm({ className, inputId = 'start-date' }: { className?: string; inputId?: string }) {
  const { state, setStartDate } = useProgress();
  const today = localDateStr();
  const [value, setValue] = useState(state.startDate ?? today);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (value) setStartDate(value);
  };

  return (
    <form onSubmit={submit} className={cn('flex flex-col gap-2 sm:flex-row sm:items-center', className)}>
      <label htmlFor={inputId} className="sr-only">
        Plan start date
      </label>
      <Input id={inputId} type="date" value={value} onChange={(e) => setValue(e.target.value)} className="sm:w-44" required />
      <div className="flex gap-2">
        <Button type="submit">
          <CalendarDays aria-hidden="true" /> Set start date
        </Button>
        <Button type="button" variant="outline" onClick={() => setStartDate(today)}>
          Start today
        </Button>
      </div>
    </form>
  );
}
