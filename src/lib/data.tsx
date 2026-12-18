import { createContext, startTransition, useContext, useEffect, useState, type ReactNode } from 'react';
import siteJson from '@/data/site.json';
import planJson from '@/data/plan.json';
import type { DsaProblem, DsaSheet, MonthData, PlanMeta, Project, ProjectTask, SiteMeta, Subject, SubjectTopic } from '@/data/schema';

/** small, always-needed metadata is bundled eagerly */
export const site = siteJson as unknown as SiteMeta;
export const plan = planJson as unknown as PlanMeta;

export interface DataBundle {
  sheet: DsaSheet;
  /** every authored + available month, in order (Month 1 … Month N) */
  months: MonthData[];
  projects: Project[];
  subjects: Subject[];
  problemById: Map<string, DsaProblem>;
  topicTitleById: Map<string, string>;
  taskById: Map<string, { task: ProjectTask; project: Project }>;
  projectById: Map<string, Project>;
  subjectById: Map<string, Subject>;
  subjectTopicById: Map<string, SubjectTopic>;
}

function buildBundle(sheet: DsaSheet, months: MonthData[], projects: Project[], subjects: Subject[]): DataBundle {
  const taskById = new Map<string, { task: ProjectTask; project: Project }>();
  for (const p of projects) for (const t of p.tasks ?? []) taskById.set(t.id, { task: t, project: p });
  const subjectTopicById = new Map<string, SubjectTopic>();
  for (const s of subjects) for (const t of s.topics ?? []) subjectTopicById.set(t.id, t);
  return {
    sheet,
    months,
    projects,
    subjects,
    problemById: new Map(sheet.items.map((i) => [i.id, i])),
    topicTitleById: new Map(sheet.topics.map((t) => [t.id, t.title])),
    taskById,
    projectById: new Map(projects.map((p) => [p.id, p])),
    subjectById: new Map(subjects.map((s) => [s.id, s])),
    subjectTopicById,
  };
}

/**
 * Curriculum content is loaded on demand, month by month. Only months that
 * have been authored are listed here; later months are added in their step.
 */
export async function loadMonth(month: number): Promise<MonthData | null> {
  switch (month) {
    case 1:
      return (await import('@/data/months/month-1.json')).default as unknown as MonthData;
    case 2:
      return (await import('@/data/months/month-2.json')).default as unknown as MonthData;
    case 3:
      return (await import('@/data/months/month-3.json')).default as unknown as MonthData;
    case 4:
      return (await import('@/data/months/month-4.json')).default as unknown as MonthData;
    case 5:
      return (await import('@/data/months/month-5.json')).default as unknown as MonthData;
    case 6:
      return (await import('@/data/months/month-6.json')).default as unknown as MonthData;
    default:
      return null;
  }
}

/** Months whose content has been authored, link-verified and approved. */
export function availableMonthNumbers(): number[] {
  return plan.months.filter((m) => m.available).map((m) => m.month);
}

/**
 * Loads everything the first screen needs: every available month together
 * with the cumulative DSA catalog, projects and subjects. These chunks are
 * modulepreloaded from index.html, so the imports resolve together.
 */
export async function loadInitialBundle(): Promise<DataBundle> {
  const numbers = availableMonthNumbers();
  const [months, sheet, projects, subjects] = await Promise.all([
    Promise.all(numbers.map((n) => loadMonth(n))),
    import('@/data/dsa-sheet.json').then((m) => m.default as unknown as DsaSheet),
    import('@/data/projects.json').then((m) => m.default as unknown as Project[]),
    import('@/data/subjects.json').then((m) => m.default as unknown as Subject[]),
  ]);
  const loaded = months.filter((m): m is MonthData => !!m).sort((a, b) => a.month - b.month);
  if (!loaded.length) throw new Error('No authored month content is available yet.');
  return buildBundle(sheet, loaded, projects, subjects);
}

interface DataState {
  status: 'loading' | 'ready' | 'error';
  bundle: DataBundle | null;
  error?: string;
}

const DataCtx = createContext<DataState>({ status: 'loading', bundle: null });

export function DataProvider({
  children,
  initialBundle,
  initialError,
}: {
  children: ReactNode;
  initialBundle?: DataBundle;
  initialError?: string;
}) {
  const [state, setState] = useState<DataState>(() =>
    initialBundle
      ? { status: 'ready', bundle: initialBundle }
      : initialError
        ? { status: 'error', bundle: null, error: initialError }
        : { status: 'loading', bundle: null },
  );

  // Fallback loader for when the provider is mounted without preloaded data.
  useEffect(() => {
    if (initialBundle || initialError) return;
    let alive = true;
    loadInitialBundle().then(
      (bundle) => {
        if (alive) startTransition(() => setState({ status: 'ready', bundle }));
      },
      (e: unknown) => {
        if (alive) startTransition(() => setState({ status: 'error', bundle: null, error: e instanceof Error ? e.message : 'Could not load the roadmap content.' }));
      },
    );
    return () => {
      alive = false;
    };
  }, [initialBundle, initialError]);

  return <DataCtx.Provider value={state}>{children}</DataCtx.Provider>;
}

export function useDataState(): DataState {
  return useContext(DataCtx);
}

export function useData(): DataBundle {
  const s = useContext(DataCtx);
  if (!s.bundle) throw new Error('Roadmap data is not loaded yet');
  return s.bundle;
}
