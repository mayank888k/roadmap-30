import { CheckCircle2, Timer } from 'lucide-react';
import type { DayMock } from '@/data/schema';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { formatTimestamp } from '@/lib/dates';
import { useProgress } from '@/lib/progress';
import { cn, formatMinutes } from '@/lib/utils';

const MOCK_TYPE: Record<DayMock['type'], { label: string; hint: string }> = {
  dsa: {
    label: 'Timed DSA',
    hint: 'Set a timer and treat it like the real round: two unseen problems, narrate your approach, state time and space complexity before coding, then dry-run an example.',
  },
  design: {
    label: 'Design round',
    hint: 'Set a timer and play both interviewer and candidate: clarify requirements first, sketch the classes and patterns, then defend one trade-off out loud.',
  },
  project: {
    label: 'Project deep-dive',
    hint: 'Set a timer: pitch the problem and architecture in five minutes, then defend the grounding, idempotency, injection defenses and evaluation numbers like an interviewer would.',
  },
  full: {
    label: 'Full loop',
    hint: 'Full interview simulation: timed DSA, design and a project deep-dive in one sitting, then review every mistake.',
  },
};

/** A timed mock interview scheduled on a revision day: tick it off and log score + notes. */
export function MockCard({ mock }: { mock: DayMock }) {
  const { state, toggleMock, setMockResult } = useProgress();
  const rec = state.mocks[mock.id];
  const done = !!rec?.done;
  const meta = MOCK_TYPE[mock.type];
  const scoreId = `mock-score-${mock.id}`;
  const notesId = `mock-notes-${mock.id}`;

  return (
    <section
      aria-label={`Mock interview: ${mock.title}`}
      className={cn('rounded-xl border p-4 transition-colors', done ? 'border-primary/30 bg-primary/[0.05]' : 'border-primary/20 bg-background/60')}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <Checkbox
            checked={done}
            onCheckedChange={() => toggleMock(mock.id)}
            aria-label={`Mark ${mock.title} as ${done ? 'not done' : 'done'}`}
            className="mt-0.5"
          />
          <div className="min-w-0 space-y-1">
            <h3 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold leading-snug">
              <Timer className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span className={cn(done && 'text-muted-foreground line-through decoration-muted-foreground/40')}>{mock.title}</span>
              <Badge variant="secondary">{meta.label}</Badge>
            </h3>
            <p className="text-xs leading-relaxed text-muted-foreground">{meta.hint}</p>
          </div>
        </div>
        <span className="shrink-0 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
          {formatMinutes(mock.minutes)} · timed
        </span>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-[9rem_minmax(0,1fr)]">
        <div className="space-y-1">
          <label htmlFor={scoreId} className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Score
          </label>
          <Input
            id={scoreId}
            value={rec?.score ?? ''}
            onChange={(e) => setMockResult(mock.id, { score: e.target.value })}
            placeholder="e.g. 7/10"
            maxLength={60}
            autoComplete="off"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor={notesId} className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Notes &amp; next drill
          </label>
          <Textarea
            id={notesId}
            value={rec?.notes ?? ''}
            onChange={(e) => setMockResult(mock.id, { notes: e.target.value })}
            placeholder="What went well, the biggest gap and next steps"
            maxLength={500}
            rows={2}
            className="min-h-[64px]"
          />
        </div>
      </div>

      {done ? (
        <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-primary">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Mock done
          {rec?.doneAt ? <span className="font-normal text-muted-foreground">· {formatTimestamp(rec.doneAt)}</span> : null}
        </p>
      ) : null}
    </section>
  );
}
