import { useRef, useState } from 'react';
import { CalendarDays, Download, Moon, RotateCcw, Sun, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { addDays, formatDate, localDateStr } from '@/lib/dates';
import { useProgress } from '@/lib/progress';
import { cn } from '@/lib/utils';

export function ProgressDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { state, setStartDate, setTheme, exportJson, importJson, resetAll } = useProgress();
  // computed from stored state only — this dialog also renders while curriculum data is still loading
  const totalShiftDays = state.shifts.reduce((s, x) => s + (Number(x.days) || 0), 0);
  const effectiveStart = state.startDate ? addDays(state.startDate, totalShiftDays) : null;
  const endDate = effectiveStart ? addDays(effectiveStart, 179) : null;
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const today = localDateStr();

  const handleExport = () => {
    const blob = new Blob([exportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `roadmap30-progress-${today}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setMessage({ kind: 'ok', text: 'Progress exported. Keep the JSON file somewhere safe.' });
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      if (!window.confirm('Replace your current progress with the imported file? Your existing progress in this browser will be overwritten.')) return;
      const res = importJson(text);
      if (res.ok) setMessage({ kind: 'ok', text: 'Progress imported.' });
      else setMessage({ kind: 'error', text: res.error ?? 'Could not import that file.' });
    } catch {
      setMessage({ kind: 'error', text: 'Could not read that file.' });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) {
          setMessage(null);
          setConfirmReset(false);
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Your progress &amp; settings</DialogTitle>
          <DialogDescription>Everything is saved automatically in this browser. No account, no server.</DialogDescription>
        </DialogHeader>

        <section className="space-y-2.5" aria-labelledby="dlg-start">
          <h3 id="dlg-start" className="flex items-center gap-1.5 text-sm font-medium">
            <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" /> Start date
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="dlg-start-date" className="sr-only">
              Plan start date
            </label>
            <Input
              id="dlg-start-date"
              type="date"
              value={state.startDate ?? ''}
              onChange={(e) => setStartDate(e.target.value || null)}
              className="w-44"
            />
            <Button type="button" variant="outline" size="sm" onClick={() => setStartDate(today)}>
              Start today
            </Button>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {state.startDate ? (
              <>
                Day 1 is {formatDate(state.startDate, 'medium')}.
                {totalShiftDays > 0 ? ` After ${totalShiftDays} shift ${totalShiftDays === 1 ? 'day' : 'days'}, you are effectively on ${formatDate(effectiveStart, 'medium')}.` : ''} Target end date:{' '}
                <span className="text-foreground">{formatDate(endDate, 'medium')}</span>. Changing the start date clears the shift history but keeps your completed work.
              </>
            ) : (
              'Pick the day you want Day 1 to be. Changing it later resets your shift history but keeps completed work.'
            )}
          </p>
        </section>

        <section className="space-y-2.5" aria-labelledby="dlg-theme">
          <h3 id="dlg-theme" className="text-sm font-medium">
            Appearance
          </h3>
          <div className="inline-flex rounded-lg bg-secondary p-1" role="group" aria-label="Theme">
            {(['dark', 'light'] as const).map((t) => {
              const active = state.settings.theme === t;
              return (
                <button
                  key={t}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTheme(t)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {t === 'dark' ? <Moon className="h-3.5 w-3.5" aria-hidden="true" /> : <Sun className="h-3.5 w-3.5" aria-hidden="true" />}
                  {t}
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-2.5" aria-labelledby="dlg-backup">
          <h3 id="dlg-backup" className="text-sm font-medium">
            Backup
          </h3>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleExport}>
              <Download aria-hidden="true" /> Export JSON
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
              <Upload aria-hidden="true" /> Import JSON
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              tabIndex={-1}
              aria-label="Choose a progress export file to import"
              onChange={(e) => void handleImportFile(e.target.files?.[0])}
            />
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">Importing replaces everything currently stored in this browser.</p>
          {message ? (
            <p role="status" className={cn('text-xs', message.kind === 'ok' ? 'text-primary' : 'text-destructive')}>
              {message.text}
            </p>
          ) : null}
        </section>

        <section className="space-y-2.5 rounded-lg border border-destructive/30 bg-destructive/5 p-3" aria-labelledby="dlg-reset">
          <h3 id="dlg-reset" className="text-sm font-medium text-destructive">
            Reset
          </h3>
          {confirmReset ? (
            <div className="space-y-2">
              <p className="text-xs leading-relaxed text-muted-foreground">This deletes all completed tasks, notes, stars and shift history. It cannot be undone.</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    resetAll();
                    setConfirmReset(false);
                    setMessage({ kind: 'ok', text: 'Everything has been reset.' });
                  }}
                >
                  Yes, reset everything
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => setConfirmReset(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <Button type="button" variant="outline" size="sm" className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setConfirmReset(true)}>
              <RotateCcw aria-hidden="true" /> Reset all progress
            </Button>
          )}
        </section>
      </DialogContent>
    </Dialog>
  );
}
