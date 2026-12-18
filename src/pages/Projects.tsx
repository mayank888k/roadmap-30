import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { BookOpen, Check, CheckCircle2, ChevronDown, Clock, Copy, Lock, RotateCcw, ShieldCheck, Sparkles, Target, TriangleAlert, Users } from 'lucide-react';
import type { LinkRef, Project, ProjectTask } from '@/data/schema';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { buildProjectAiPrompt } from '@/lib/aiPrompt';
import { LinkChip, RevealQA } from '@/lib/links';
import { useData } from '@/lib/data';
import { formatDate } from '@/lib/dates';
import { useDerived } from '@/lib/derived';
import { useProgress } from '@/lib/progress';
import { cn, formatMinutes, pct } from '@/lib/utils';

/** Small tab labels for the project switcher (the full title still heads the project). */
const PROJECT_TABS: Record<string, { label: string; short: string }> = {
  foundations: { label: 'Foundations', short: 'Prep track' },
  'support-assistant': { label: 'Support Assistant', short: 'Project 1 · RAG' },
  'ci-triage': { label: 'CI Triage Agent', short: 'Project 2' },
  'pr-reviewer': { label: 'PR Reviewer', short: 'Project 3 · Multi-agent' },
};

function projectTabMeta(project: Project) {
  return PROJECT_TABS[project.id] ?? { label: project.title, short: project.accentLabel ?? 'Project' };
}

function SubHeading({ children }: { children: ReactNode }) {
  return <h3 className="text-sm font-semibold tracking-tight">{children}</h3>;
}

function ResourceList({ title, refs }: { title: string; refs: LinkRef[] }) {
  if (!refs.length) return null;
  return (
    <div>
      <h4 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{title}</h4>
      <ul className="mt-2 space-y-2">
        {refs.map((ref) => {
          const verifiedLabel = ref.kind === 'docs' ? 'Docs' : ref.kind === 'course' ? 'Course' : ref.kind === 'article' ? 'Article' : 'Video';
          return (
            <li key={ref.title} className="rounded-lg border border-border/70 bg-background/40 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <LinkChip link={ref.link} slot={ref.kind === 'docs' ? 'docs' : 'tutorial'} label={ref.link.type === 'verified' ? verifiedLabel : undefined} />
                <span className="text-sm font-medium leading-snug">{ref.title}</span>
              </div>
              {ref.note ? <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{ref.note}</p> : null}
              <p className="mt-1 text-[11px] text-muted-foreground/80">
                {ref.link.type === 'verified'
                  ? `${ref.link.channel ?? 'verified'} · checked ${ref.link.checkedOn}`
                  : 'No verified link in the source — the chip opens a search instead.'}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function DataTable({ headers, rows }: { headers: string[]; rows: ReactNode[][] }) {
  return (
    <div className="mt-2 overflow-x-auto rounded-lg border border-border/70">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead className="bg-secondary/60 text-[11px] uppercase tracking-wide text-muted-foreground">
          <tr>
            {headers.map((h) => (
              <th key={h} scope="col" className="px-3 py-2 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border/60">
          {rows.map((cells, i) => (
            <tr key={i} className="align-top">
              {cells.map((c, j) => (
                <td key={j} className={cn('px-3 py-2.5 leading-relaxed', j === 0 ? 'font-medium text-foreground' : 'text-muted-foreground')}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ResumeBulletBuilder({ project }: { project: Project }) {
  const rb = project.resumeBullet;
  const [values, setValues] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);
  if (!rb) return null;

  const parts = rb.template.split(/(\{\w+\})/g);
  const fill = (key: string) => (values[key] ?? '').trim();
  const text = parts.map((p) => (p.match(/^\{\w+\}$/) ? fill(p.slice(1, -1)) || p : p)).join('');

  if (!rb.slots.length) {
    return <div className="rounded-lg border border-border/70 bg-background/40 p-3.5 text-sm leading-relaxed text-muted-foreground">{rb.template}</div>;
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {rb.slots.map((s) => (
          <div key={s.key} className="space-y-1.5">
            <label htmlFor={`slot-${project.id}-${s.key}`} className="text-xs font-medium">
              {s.label}
            </label>
            <Input
              id={`slot-${project.id}-${s.key}`}
              value={values[s.key] ?? ''}
              onChange={(e) => setValues((v) => ({ ...v, [s.key]: e.target.value }))}
              placeholder="Only numbers you measured"
            />
          </div>
        ))}
      </div>
      <div>
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Preview</h4>
          <Button type="button" variant="outline" size="sm" onClick={() => void copy()}>
            {copied ? 'Copied' : 'Copy bullet'}
          </Button>
        </div>
        <p className="mt-2 rounded-lg border border-border/70 bg-background/50 p-3.5 text-sm leading-relaxed" aria-live="polite">
          {parts.map((p, i) => {
            const m = p.match(/^\{(\w+)\}$/);
            if (!m) return <span key={i}>{p}</span>;
            const v = fill(m[1]);
            return v ? (
              <span key={i} className="font-medium text-foreground">
                {v}
              </span>
            ) : (
              <span key={i} className="rounded bg-primary/10 px-1 font-mono text-xs text-primary">{`{${m[1]}}`}</span>
            );
          })}
        </p>
        <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
          Only put numbers there that you actually measured in your final evaluation. Leave the rest as placeholders rather than guessing.
        </p>
      </div>
    </div>
  );
}

function TaskRow({ task, done, date, onToggle }: { task: ProjectTask; done: boolean; date: string | null; onToggle: () => void }) {
  return (
    <div id={`task-${task.id}`} className={cn('scroll-mt-32 rounded-xl border p-3.5 transition-colors sm:p-4', done ? 'border-primary/25 bg-primary/[0.04]' : 'border-border/70 bg-background/40')}>
      <div className="flex items-start gap-3">
        <Checkbox checked={done} onCheckedChange={onToggle} aria-label={`Mark task ${task.title} as ${done ? 'not done' : 'done'}`} className="mt-0.5" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h4 className={cn('text-sm font-semibold leading-snug', done && 'text-muted-foreground line-through decoration-muted-foreground/40')}>{task.title}</h4>
            <Badge variant="outline">
              Day {task.day}
              {date ? ` · ${formatDate(date, 'short')}` : ''}
            </Badge>
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
              <Clock className="h-3 w-3" aria-hidden="true" /> {formatMinutes(task.minutes)}
            </span>
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground">{task.detail}</p>
          <p className="text-xs leading-relaxed">
            <span className="font-medium text-foreground/90">Deliverable:</span> <span className="text-muted-foreground">{task.deliverable}</span>
          </p>
        </div>
      </div>
    </div>
  );
}

function pickDefaultPhase(
  infos: { phase: NonNullable<Project['phases']>[number]; phaseTasks: ProjectTask[]; phaseDone: number }[],
  planDay: number | null,
): string {
  if (!infos.length) return '';
  if (planDay !== null) {
    const scheduled = infos.find((i) => planDay >= i.phase.startDay && planDay <= i.phase.endDay);
    if (scheduled) return scheduled.phase.id;
  }
  const firstOpen = infos.find((i) => i.phaseDone < i.phaseTasks.length);
  return (firstOpen ?? infos[0]).phase.id;
}

/** Copy text with the async Clipboard API, falling back to a hidden textarea. */
async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Permission denied or insecure context — try the legacy fallback below.
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '0';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function ProjectPanel({ project }: { project: Project }) {
  const { state, toggleProjectTask, toggleQuestion } = useProgress();
  const d = useDerived();
  const location = useLocation();

  // "Build Using AI": a warning is shown first; only after acknowledging it do
  // we reveal the copyable prompt built from this project's own content.
  const [aiOpen, setAiOpen] = useState(false);
  const [aiStep, setAiStep] = useState<'warn' | 'prompt'>('warn');
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const aiPrompt = useMemo(() => buildProjectAiPrompt(project), [project]);

  const handleAiOpenChange = (open: boolean) => {
    setAiOpen(open);
    setAiStep('warn');
    setCopyStatus('idle');
  };

  const handleCopyPrompt = async () => {
    const ok = await copyTextToClipboard(aiPrompt);
    setCopyStatus(ok ? 'copied' : 'failed');
  };

  const tasks = useMemo(() => project.tasks ?? [], [project]);
  const phases = useMemo(() => project.phases ?? [], [project]);
  const doneCount = tasks.filter((t) => state.projectTasks[t.id]?.done).length;

  const phaseInfos = useMemo(
    () =>
      phases
        .map((phase) => {
          const phaseTasks = tasks.filter((t) => t.phaseId === phase.id);
          const phaseDone = phaseTasks.filter((t) => state.projectTasks[t.id]?.done).length;
          return { phase, phaseTasks, phaseDone };
        })
        .filter((x) => x.phaseTasks.length > 0),
    [phases, tasks, state.projectTasks],
  );

  const hash = location.hash.slice(1);
  const findHashTask = (h: string) => tasks.find((t) => `task-${t.id}` === h) ?? null;
  const findHashPhase = (h: string) => phases.find((ph) => `phase-${ph.id}` === h) ?? null;

  const [tab, setTab] = useState(() => (findHashTask(hash) || findHashPhase(hash) ? 'plan' : 'overview'));
  const [phaseId, setPhaseId] = useState(() => {
    const ht = findHashTask(hash);
    const hp = findHashPhase(hash);
    return ht?.phaseId ?? hp?.id ?? pickDefaultPhase(phaseInfos, d.planDay);
  });

  // /projects#task-p2-24 or /projects#phase-p3-eval → Build plan tab, matching
  // phase shown, then scroll the target into view. /projects#project-<id>
  // scrolls to the project card.
  useEffect(() => {
    const h = location.hash.slice(1);
    if (!h) return;
    const task = findHashTask(h);
    const phase = findHashPhase(h);
    let targetId: string | null = null;
    if (task) {
      setTab('plan');
      setPhaseId(task.phaseId);
      targetId = `task-${task.id}`;
    } else if (phase) {
      setTab('plan');
      setPhaseId(phase.id);
      targetId = `phase-panel-${phase.id}`;
    } else if (h === `project-${project.id}`) {
      targetId = `project-${project.id}`;
    } else {
      return;
    }
    const id = targetId;
    const timer = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 220);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.hash, location.key, project.id, tasks, phases]);

  const hardening = project.hardening;
  const hardeningBlocks: { key: keyof NonNullable<Project['hardening']>; title: string }[] = [
    { key: 'promptInjection', title: 'Prompt injection & untrusted content' },
    { key: 'rateLimits', title: 'Rate limits, retries & batching' },
    { key: 'auth', title: 'Auth, secrets & abuse controls' },
    { key: 'failures', title: 'Failures, timeouts & graceful degradation' },
  ];

  const architecture = project.architecture;
  const tutorials = project.tutorials ?? [];
  const docs = project.docs ?? [];

  return (
    <Card id={`project-${project.id}`} className="scroll-mt-24 p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 max-w-2xl">
          {project.accentLabel ? <Badge>{project.accentLabel}</Badge> : null}
          <h2 className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">{project.title}</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{project.tagline}</p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-64">
          <Button
            type="button"
            id={`ai-build-${project.id}`}
            onClick={() => handleAiOpenChange(true)}
            className="w-full font-semibold shadow-sm shadow-primary/25"
            aria-haspopup="dialog"
            aria-label={`Build Using AI: get a prompt to build ${project.title}`}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Build Using AI
          </Button>
          {tasks.length ? (
            <div className="rounded-xl border border-border/70 bg-secondary/40 p-3">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="font-medium">Tasks done</span>
                <span className="text-muted-foreground">
                  {doneCount}/{tasks.length} · {pct(doneCount, tasks.length)}%
                </span>
              </div>
              <Progress className="mt-2" value={pct(doneCount, tasks.length)} aria-label={`${project.title} tasks completed`} />
              <p className="mt-2 text-[11px] text-muted-foreground">
                Days {project.startDay}–{project.endDay}
                {d.effectiveStart
                  ? ` · ${formatDate(d.dateForDay(project.startDay), 'short')} – ${formatDate(d.dateForDay(project.endDay), 'short')}`
                  : ' · dates appear once you set a start date'}
              </p>
            </div>
          ) : null}
        </div>
      </div>

      <Dialog open={aiOpen} onOpenChange={handleAiOpenChange}>
        <DialogContent className="max-w-2xl" id={`ai-dialog-${project.id}`}>
          {aiStep === 'warn' ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <TriangleAlert className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                  Before you build with AI
                </DialogTitle>
                <DialogDescription>Read this first — it decides whether this shortcut actually helps you.</DialogDescription>
              </DialogHeader>
              <div id={`ai-warning-${project.id}`} className="space-y-3 text-sm">
                <ul className="space-y-2.5">
                  <li className="flex gap-2.5 rounded-lg border border-border/70 bg-background/40 p-3">
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">1</span>
                    <p className="leading-relaxed text-muted-foreground">
                      <strong className="font-semibold text-foreground">Learn the fundamentals first.</strong> Build projects yourself from the day-by-day plan.
                      A project built on concepts you have not learned falls apart the moment an interviewer asks “why”.
                    </p>
                  </li>
                  <li className="flex gap-2.5 rounded-lg border border-border/70 bg-background/40 p-3">
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">2</span>
                    <p className="leading-relaxed text-muted-foreground">
                      <strong className="font-semibold text-foreground">Use AI only if you genuinely have less time.</strong> This prompt is a shortcut for a tight
                      deadline — not a replacement for learning the stack, the architecture or the code.
                    </p>
                  </li>
                  <li className="flex gap-2.5 rounded-lg border border-border/70 bg-background/40 p-3">
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">3</span>
                    <p className="leading-relaxed text-muted-foreground">
                      <strong className="font-semibold text-foreground">Even when building with AI, understand what it does.</strong> Read every file, run every
                      test, and trace each request yourself. If you cannot explain a line in your own words, do not ship it.
                    </p>
                  </li>
                </ul>
                <p className="rounded-lg border border-primary/25 bg-primary/10 p-3 text-xs leading-relaxed text-foreground/90">
                  AI can generate the code in minutes, but it cannot sit in the interview for you. Use the prompt to build and verify each step — not to skip
                  understanding it.
                </p>
              </div>
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <DialogClose asChild>
                  <Button type="button" variant="outline">
                    Cancel
                  </Button>
                </DialogClose>
                <Button type="button" id={`ai-ack-${project.id}`} onClick={() => setAiStep('prompt')}>
                  I understand — show the prompt
                </Button>
              </div>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Build {project.title} with AI</DialogTitle>
                <DialogDescription>
                  Copy this prompt into your AI coding assistant (ChatGPT, Claude, Cursor, Copilot…). It makes the assistant work one task at a time, explain each
                  step using the real project content, and stop for your confirmation.
                </DialogDescription>
              </DialogHeader>
              <pre
                tabIndex={0}
                data-ai-prompt
                aria-label={`AI build prompt for ${project.title}`}
                className="max-h-[42vh] overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-background/60 p-3 font-mono text-[11px] leading-relaxed text-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {aiPrompt}
              </pre>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p
                  id={`ai-copy-status-${project.id}`}
                  role="status"
                  aria-live="polite"
                  className={cn('text-xs', copyStatus === 'failed' ? 'text-destructive' : copyStatus === 'copied' ? 'font-medium text-primary' : 'text-muted-foreground')}
                >
                  {copyStatus === 'copied'
                    ? 'Copied to clipboard.'
                    : copyStatus === 'failed'
                      ? 'Could not copy automatically — select the text above and copy it manually.'
                      : `${aiPrompt.length.toLocaleString()} characters · every task, metric and definition-of-done item included.`}
                </p>
                <div className="flex shrink-0 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setAiStep('warn');
                      setCopyStatus('idle');
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Back
                  </Button>
                  <Button type="button" id={`ai-copy-${project.id}`} onClick={handleCopyPrompt}>
                    {copyStatus === 'copied' ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                    {copyStatus === 'copied' ? 'Copied' : 'Copy prompt'}
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Tabs value={tab} onValueChange={setTab} className="mt-4">
        <TabsList aria-label={`${project.title} sections`} className="flex w-full flex-nowrap justify-start overflow-x-auto sm:w-auto">
          <TabsTrigger value="overview" className="shrink-0">
            Overview
          </TabsTrigger>
          <TabsTrigger value="plan" className="shrink-0">
            Build plan
          </TabsTrigger>
          <TabsTrigger value="eval" className="shrink-0">
            Evaluation &amp; hardening
          </TabsTrigger>
          <TabsTrigger value="career" className="shrink-0">
            Interview &amp; resume
          </TabsTrigger>
        </TabsList>

        {/* ------------------------------ Overview ------------------------------ */}
        <TabsContent value="overview" className="space-y-6">
          {project.problemStatement ? (
            <section>
              <SubHeading>The problem</SubHeading>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{project.problemStatement}</p>
            </section>
          ) : null}

          {architecture ? (
            <section className="space-y-3">
              <SubHeading>Architecture</SubHeading>
              <p className="text-sm leading-relaxed text-muted-foreground">{architecture.summary}</p>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {architecture.components.map((c) => (
                  <div key={c.name} className="rounded-lg border border-border/70 bg-background/40 p-3">
                    <p className="text-sm font-medium leading-snug">{c.name}</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{c.role}</p>
                  </div>
                ))}
              </div>
              <div>
                <h4 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Data flow</h4>
                <ol className="mt-2 space-y-1.5">
                  {architecture.dataFlow.map((step, i) => (
                    <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
                      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">{i + 1}</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </section>
          ) : null}

          {project.stack?.length ? (
            <section>
              <SubHeading>Stack</SubHeading>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {project.stack.map((s) => (
                  <Badge key={s} variant="secondary">
                    {s}
                  </Badge>
                ))}
              </div>
            </section>
          ) : null}

          {project.realData ? (
            <section>
              <SubHeading>Real data</SubHeading>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{project.realData}</p>
            </section>
          ) : null}

          {project.doneCriteria?.length ? (
            <section>
              <SubHeading>Definition of done</SubHeading>
              <ul className="mt-2 space-y-2">
                {project.doneCriteria.map((c) => (
                  <li key={c} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {tutorials.length || docs.length ? (
            <details id={`resources-${project.id}`} className="group rounded-xl border border-border/70 bg-background/30">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-3.5 py-3 transition-colors hover:bg-secondary/40 [&::-webkit-details-marker]:hidden">
                <span className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight">
                  <BookOpen className="h-4 w-4 text-primary" aria-hidden="true" /> Start here — tutorials &amp; documentation
                </span>
                <span className="inline-flex shrink-0 items-center gap-2 text-[11px] text-muted-foreground">
                  {tutorials.length} videos · {docs.length} docs
                  <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
                </span>
              </summary>
              <div className="grid gap-4 border-t border-border/60 p-3.5 lg:grid-cols-2">
                <ResourceList title="Tutorials & videos" refs={tutorials} />
                <ResourceList title="Documentation" refs={docs} />
              </div>
            </details>
          ) : null}

          {project.costs?.length ? (
            <section>
              <SubHeading>Free tiers &amp; costs</SubHeading>
              <DataTable headers={['Item', 'Free tier', 'Paid / notes']} rows={project.costs.map((c) => [c.item, c.freeTier, c.paidNote])} />
            </section>
          ) : null}
        </TabsContent>

        {/* ------------------------------ Build plan ---------------------------- */}
        <TabsContent value="plan" className="space-y-5">
          <p className="text-xs leading-relaxed text-muted-foreground">
            One task per study day ({tasks.length} tasks). Tick a task when its deliverable exists in your repo — the same task is shown on its day in{' '}
            <span className="font-medium text-foreground/80">Today&apos;s plan</span>. Revision days are buffer days for finishing anything left over.
          </p>

          {phaseInfos.length > 1 ? (
            <div role="group" aria-label="Build phases" className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {phaseInfos.map(({ phase, phaseTasks, phaseDone }) => {
                const active = phase.id === phaseId;
                const [tag, ...rest] = phase.title.split(' · ');
                return (
                  <button
                    key={phase.id}
                    type="button"
                    id={`phase-tab-${phase.id}`}
                    aria-pressed={active}
                    onClick={() => setPhaseId(phase.id)}
                    className={cn(
                      'rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      active ? 'border-primary/50 bg-primary/[0.06]' : 'border-border/70 bg-background/40 hover:border-primary/30 hover:bg-secondary/40',
                    )}
                  >
                    <span className="flex items-start justify-between gap-2">
                      <span className="min-w-0">
                        <span className="block text-[11px] font-semibold uppercase tracking-wide text-primary">{tag}</span>
                        <span className="mt-0.5 block text-xs font-medium leading-snug">{rest.join(' · ') || phase.title}</span>
                      </span>
                      <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                        {phaseDone}/{phaseTasks.length}
                      </span>
                    </span>
                    <span className="mt-1.5 block text-[11px] text-muted-foreground">Days {phase.startDay}–{phase.endDay}</span>
                    <Progress className="mt-2 h-1.5" value={pct(phaseDone, phaseTasks.length)} aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          ) : null}

          {phaseInfos.map(({ phase, phaseTasks, phaseDone }) => {
            const active = phase.id === phaseId;
            return (
              <section key={phase.id} id={`phase-panel-${phase.id}`} aria-labelledby={`phase-${phase.id}`} hidden={!active} className="scroll-mt-28 space-y-2.5">
                <div className="rounded-xl border border-border/70 bg-secondary/30 p-3.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <h3 id={`phase-${phase.id}`} className="text-sm font-semibold tracking-tight">
                      {phase.title}
                    </h3>
                    <Badge variant="outline">
                      Days {phase.startDay}–{phase.endDay}
                    </Badge>
                    <span className="ml-auto text-[11px] text-muted-foreground">
                      {phaseDone}/{phaseTasks.length} done
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{phase.goal}</p>
                  <Progress className="mt-2.5 h-1.5" value={pct(phaseDone, phaseTasks.length)} aria-label={`${phase.title} progress`} />
                </div>
                <div className="space-y-2.5">
                  {phaseTasks.map((t) => (
                    <TaskRow
                      key={t.id}
                      task={t}
                      done={!!state.projectTasks[t.id]?.done}
                      date={d.dateForDay(t.day)}
                      onToggle={() => toggleProjectTask(t.id)}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </TabsContent>

        {/* ---------------------- Evaluation & hardening ------------------------ */}
        <TabsContent value="eval" className="space-y-6">
          {project.evaluation ? (
            <section>
              <SubHeading>Evaluation</SubHeading>
              <p className="mt-2 flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
                <Target className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>{project.evaluation.evalSet}</span>
              </p>
              <DataTable headers={['Metric', 'Target', 'How it is measured']} rows={project.evaluation.metrics.map((m) => [m.name, m.target, m.how])} />
            </section>
          ) : null}

          {hardening ? (
            <section>
              <SubHeading>Production hardening</SubHeading>
              <div className="mt-2 grid gap-3 md:grid-cols-2">
                {hardeningBlocks.map(({ key, title }) => {
                  const list = hardening[key];
                  if (!list?.length) return null;
                  return (
                    <div key={key} className="rounded-xl border border-border/70 bg-background/40 p-3.5">
                      <h4 className="flex items-center gap-2 text-sm font-medium">
                        <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" /> {title}
                      </h4>
                      <ul className="mt-2 space-y-2">
                        {list.map((item) => (
                          <li key={item} className="flex gap-2 text-xs leading-relaxed text-muted-foreground">
                            <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}

          {project.feedback ? (
            <section>
              <SubHeading>Real user feedback</SubHeading>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-border/70 bg-background/40 p-3.5">
                  <p className="flex items-center gap-2 text-sm font-medium">
                    <Users className="h-4 w-4 text-primary" aria-hidden="true" /> Who to test with
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{project.feedback.target}</p>
                </div>
                <div className="rounded-xl border border-border/70 bg-background/40 p-3.5">
                  <p className="text-sm font-medium">How to run it</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{project.feedback.how}</p>
                </div>
              </div>
            </section>
          ) : null}
        </TabsContent>

        {/* ------------------------ Interview & resume ------------------------- */}
        <TabsContent value="career" className="space-y-6">
          {project.interviewQuestions?.length ? (
            <section>
              <SubHeading>Interview questions — answer first, then reveal</SubHeading>
              <div className="mt-2 space-y-2">
                {project.interviewQuestions.map((qa, i) => {
                  const key = `interview:${project.id}:${i}`;
                  return (
                    <RevealQA
                      key={key}
                      id={key}
                      index={i + 1}
                      q={qa.q}
                      a={qa.a}
                      revealed={!!state.subjectQuestions[key]}
                      onToggle={() => toggleQuestion(key)}
                    />
                  );
                })}
              </div>
            </section>
          ) : null}

          {project.resumeBullet ? (
            <section>
              <SubHeading>Resume bullet — built from measured numbers only</SubHeading>
              <div className="mt-2">
                <ResumeBulletBuilder project={project} />
              </div>
            </section>
          ) : null}
        </TabsContent>
      </Tabs>
    </Card>
  );
}

/** The project whose tab should be selected for a `#project-…`, `#task-…` or `#phase-…` hash. */
function projectIdFromHash(projects: Project[], hash: string): string | null {
  if (!hash) return null;
  if (hash.startsWith('project-')) {
    const id = hash.slice('project-'.length);
    return projects.some((p) => p.id === id) ? id : null;
  }
  if (hash.startsWith('task-')) {
    const id = hash.slice('task-'.length);
    return projects.find((p) => (p.tasks ?? []).some((t) => t.id === id))?.id ?? null;
  }
  if (hash.startsWith('phase-')) {
    const id = hash.slice('phase-'.length);
    return projects.find((p) => (p.phases ?? []).some((ph) => ph.id === id))?.id ?? null;
  }
  return null;
}

/** The project running on a plan day (clamped to the first / last project outside all ranges). */
function projectForDay(projects: Project[], day: number | null): string | null {
  if (!projects.length) return null;
  if (day === null) return projects[0].id;
  const running = projects.find((p) => day >= p.startDay && day <= p.endDay);
  if (running) return running.id;
  const before = [...projects].reverse().find((p) => p.startDay <= day);
  return (before ?? projects[0]).id;
}

export default function Projects() {
  const { projects } = useData();
  const { state } = useProgress();
  const d = useDerived();
  const location = useLocation();

  const active = useMemo(() => projects.filter((p) => p.available).sort((a, b) => a.order - b.order), [projects]);
  const locked = useMemo(() => projects.filter((p) => !p.available).sort((a, b) => a.order - b.order), [projects]);

  // The switcher opens on the project running today (Foundations before a start date).
  const defaultId = useMemo(() => projectForDay(active, d.planDay) ?? active[0]?.id ?? '', [active, d.planDay]);
  const [activeId, setActiveId] = useState(() => projectIdFromHash(active, location.hash.slice(1)) ?? defaultId);
  const ensureActive = active.some((p) => p.id === activeId) ? activeId : defaultId;

  // Deep links (/projects#task-p2-24, /projects#phase-p3-eval, /projects#project-ci-triage)
  // select the owning project before the panel opens the tab, phase and target.
  useEffect(() => {
    const fromHash = projectIdFromHash(active, location.hash.slice(1));
    if (fromHash) setActiveId(fromHash);
  }, [location.hash, location.key, active]);

  const doneByProject = (p: Project) => (p.tasks ?? []).filter((t) => state.projectTasks[t.id]?.done).length;

  return (
    <div className="space-y-5">
      <div className="max-w-3xl">
        <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          A 10-day Foundations track plus three production-grade AI projects. Pick a project, then move between its overview, day-by-day build plan, evaluation and
          hardening, and interview prep. Each project ends with a resume bullet filled only with numbers you actually measured.
        </p>
      </div>

      {active.length ? (
        <Tabs value={ensureActive} onValueChange={setActiveId}>
          <TabsList aria-label="Choose a project" className="flex w-full flex-nowrap justify-start gap-1 overflow-x-auto p-1 sm:w-auto">
            {active.map((p) => {
              const meta = projectTabMeta(p);
              const total = (p.tasks ?? []).length;
              const done = doneByProject(p);
              return (
                <TabsTrigger key={p.id} value={p.id} id={`project-tab-${p.id}`} title={p.title} className="shrink-0 flex-col items-start gap-0 px-3 py-1.5 text-left">
                  <span className="text-xs font-semibold leading-tight">{meta.label}</span>
                  <span className="text-[10px] font-normal leading-tight text-muted-foreground">
                    {meta.short} · {done}/{total}
                  </span>
                </TabsTrigger>
              );
            })}
          </TabsList>

          {active.map((p) => (
            <TabsContent key={p.id} value={p.id} className="mt-4 focus-visible:outline-none">
              <ProjectPanel project={p} />
            </TabsContent>
          ))}
        </Tabs>
      ) : null}

      {locked.length ? (
        <section aria-labelledby="locked-projects">
          <h2 id="locked-projects" className="text-lg font-semibold tracking-tight">
            Later projects
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">These unlock with their months, after the earlier months are approved.</p>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {locked.map((p) => (
              <Card key={p.id} className="flex flex-col border-dashed bg-card/60 p-5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline">{projectTabMeta(p).short}</Badge>
                  <Lock className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                </div>
                <h3 className="mt-3 text-lg font-semibold tracking-tight">{p.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{p.tagline}</p>
                {p.problemStatement ? <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{p.problemStatement}</p> : null}
                <p className="mt-3 text-xs text-muted-foreground/80">{p.lockedNote}</p>
              </Card>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
