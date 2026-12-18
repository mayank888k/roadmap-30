import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { MockResult, ProblemProgress, ProgressState, ShiftEntry, TaskProgress, ThemeSetting } from '@/data/schema';
import { isDateStr, localDateStr } from '@/lib/dates';

export const STORAGE_KEY = 'roadmap30.progress.v1';

export function emptyState(theme: ThemeSetting = 'dark'): ProgressState {
  return {
    version: 1,
    startDate: null,
    problems: {},
    theory: {},
    projectTasks: {},
    subjectTopics: {},
    subjectQuestions: {},
    mocks: {},
    notes: {},
    starred: [],
    activity: {},
    shifts: [],
    settings: { theme },
  };
}

function asRecord<T>(v: unknown): Record<string, T> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, T>) : {};
}

/** Accepts anything (localStorage, imported JSON) and returns a valid state. */
export function sanitizeState(input: unknown): ProgressState {
  const base = emptyState();
  if (!input || typeof input !== 'object') return base;
  const raw = input as Partial<ProgressState>;
  const activityRaw = asRecord<unknown>(raw.activity);
  const activity: Record<string, number> = {};
  for (const [k, v] of Object.entries(activityRaw)) {
    const n = Number(v);
    if (Number.isFinite(n) && n > 0) activity[k] = Math.floor(n);
  }
  const shifts: ShiftEntry[] = Array.isArray(raw.shifts)
    ? raw.shifts
        .filter((s): s is ShiftEntry => !!s && typeof s === 'object' && Number.isFinite(Number((s as ShiftEntry).days)))
        .map((s) => ({ at: typeof s.at === 'string' ? s.at : new Date().toISOString(), days: Math.max(1, Math.round(Number(s.days))), ...(s.reason ? { reason: String(s.reason) } : {}), ...(Number.isFinite(Number(s.behindAtShift)) ? { behindAtShift: Number(s.behindAtShift) } : {}) }))
    : [];
  const mocksRaw = asRecord<unknown>(raw.mocks);
  const mocks: Record<string, MockResult> = {};
  for (const [k, v] of Object.entries(mocksRaw)) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
    const m = v as Partial<MockResult>;
    const rec: MockResult = { done: !!m.done };
    if (typeof m.doneAt === 'string' && m.doneAt) rec.doneAt = m.doneAt;
    if (typeof m.score === 'string' && m.score.trim()) rec.score = m.score.slice(0, 60);
    if (typeof m.notes === 'string' && m.notes.trim()) rec.notes = m.notes.slice(0, 500);
    if (rec.done || rec.score || rec.notes) mocks[k] = rec;
  }
  return {
    version: 1,
    startDate: isDateStr(raw.startDate) ? raw.startDate : null,
    problems: asRecord<ProblemProgress>(raw.problems),
    theory: asRecord<TaskProgress>(raw.theory),
    projectTasks: asRecord<TaskProgress>(raw.projectTasks),
    subjectTopics: asRecord<TaskProgress>(raw.subjectTopics),
    subjectQuestions: asRecord<boolean>(raw.subjectQuestions),
    mocks,
    notes: asRecord<string>(raw.notes),
    starred: Array.isArray(raw.starred) ? raw.starred.filter((x): x is string => typeof x === 'string') : [],
    activity,
    shifts,
    settings: { theme: raw.settings?.theme === 'light' ? 'light' : 'dark' },
  };
}

function loadInitial(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      const inner = parsed && typeof parsed === 'object' && 'data' in (parsed as Record<string, unknown>) ? (parsed as { data: unknown }).data : parsed;
      return sanitizeState(inner);
    }
  } catch {
    /* corrupted or unavailable storage → start clean */
  }
  return emptyState('dark');
}

function applyTheme(theme: ThemeSetting) {
  const root = document.documentElement;
  root.classList.toggle('dark', theme !== 'light');
  root.classList.toggle('light', theme === 'light');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'light' ? '#f1e3c4' : '#170c17');
}

function bumpActivity(activity: Record<string, number>, delta: number, today: string): Record<string, number> {
  const next = { ...activity };
  const cur = Number(next[today] || 0) + delta;
  if (cur > 0) next[today] = cur;
  else delete next[today];
  return next;
}

function toggleTaskRecord(rec: Record<string, TaskProgress>, id: string): { rec: Record<string, TaskProgress>; delta: number } {
  const was = rec[id]?.done ?? false;
  const next = { ...rec };
  if (was) delete next[id];
  else next[id] = { done: true, doneAt: new Date().toISOString() };
  return { rec: next, delta: was ? -1 : 1 };
}

interface ProgressContextValue {
  state: ProgressState;
  setStartDate: (date: string | null) => void;
  setTheme: (theme: ThemeSetting) => void;
  toggleTheme: () => void;
  toggleProblem: (id: string) => void;
  toggleTheory: (id: string) => void;
  toggleProjectTask: (id: string) => void;
  toggleSubjectTopic: (id: string) => void;
  toggleQuestion: (id: string) => void;
  toggleMock: (id: string) => void;
  setMockResult: (id: string, patch: { score?: string; notes?: string }) => void;
  toggleStar: (id: string) => void;
  setNote: (id: string, text: string) => void;
  addShift: (days: number, behindAtShift?: number, reason?: string) => void;
  exportJson: () => string;
  importJson: (text: string) => { ok: boolean; error?: string };
  resetAll: () => void;
}

const ProgressCtx = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ProgressState>(loadInitial);

  useEffect(() => {
    applyTheme(state.settings.theme);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage full / blocked — progress still works for this session */
    }
  }, [state]);

  const setStartDate = useCallback((date: string | null) => {
    setState((p) => ({ ...p, startDate: isDateStr(date) ? date : null, shifts: [] }));
  }, []);

  const setTheme = useCallback((theme: ThemeSetting) => {
    setState((p) => ({ ...p, settings: { theme } }));
  }, []);

  const toggleTheme = useCallback(() => {
    setState((p) => ({ ...p, settings: { theme: p.settings.theme === 'dark' ? 'light' : 'dark' } }));
  }, []);

  const toggleProblem = useCallback((id: string) => {
    const today = localDateStr();
    setState((p) => {
      const was = p.problems[id]?.done ?? false;
      const problems = { ...p.problems };
      if (was) delete problems[id];
      else problems[id] = { done: true, doneAt: new Date().toISOString(), attempts: (p.problems[id]?.attempts ?? 0) + 1 };
      return { ...p, problems, activity: bumpActivity(p.activity, was ? -1 : 1, today) };
    });
  }, []);

  const toggleTheory = useCallback((id: string) => {
    const today = localDateStr();
    setState((p) => {
      const { rec, delta } = toggleTaskRecord(p.theory, id);
      return { ...p, theory: rec, activity: bumpActivity(p.activity, delta, today) };
    });
  }, []);

  const toggleProjectTask = useCallback((id: string) => {
    const today = localDateStr();
    setState((p) => {
      const { rec, delta } = toggleTaskRecord(p.projectTasks, id);
      return { ...p, projectTasks: rec, activity: bumpActivity(p.activity, delta, today) };
    });
  }, []);

  const toggleSubjectTopic = useCallback((id: string) => {
    const today = localDateStr();
    setState((p) => {
      const { rec, delta } = toggleTaskRecord(p.subjectTopics, id);
      return { ...p, subjectTopics: rec, activity: bumpActivity(p.activity, delta, today) };
    });
  }, []);

  const toggleQuestion = useCallback((id: string) => {
    setState((p) => {
      const subjectQuestions = { ...p.subjectQuestions };
      if (subjectQuestions[id]) delete subjectQuestions[id];
      else subjectQuestions[id] = true;
      return { ...p, subjectQuestions };
    });
  }, []);

  const toggleMock = useCallback((id: string) => {
    const today = localDateStr();
    setState((p) => {
      const was = p.mocks[id]?.done ?? false;
      const mocks = { ...p.mocks };
      if (was) {
        // keep any score and notes; only the done flag toggles off
        const prev = { ...(mocks[id] ?? { done: false }) };
        delete prev.doneAt;
        mocks[id] = { ...prev, done: false };
      } else {
        mocks[id] = { ...(mocks[id] ?? {}), done: true, doneAt: new Date().toISOString() };
      }
      return { ...p, mocks, activity: bumpActivity(p.activity, was ? -1 : 1, today) };
    });
  }, []);

  const setMockResult = useCallback((id: string, patch: { score?: string; notes?: string }) => {
    setState((p) => {
      const next: MockResult = { ...(p.mocks[id] ?? { done: false }) };
      if (patch.score !== undefined) {
        const s = patch.score.slice(0, 60);
        if (s.trim()) next.score = s;
        else delete next.score;
      }
      if (patch.notes !== undefined) {
        const n = patch.notes.slice(0, 500);
        if (n.trim()) next.notes = n;
        else delete next.notes;
      }
      const mocks = { ...p.mocks };
      if (next.done || next.score || next.notes) mocks[id] = next;
      else delete mocks[id];
      return { ...p, mocks };
    });
  }, []);

  const toggleStar = useCallback((id: string) => {
    setState((p) => ({
      ...p,
      starred: p.starred.includes(id) ? p.starred.filter((x) => x !== id) : [...p.starred, id],
    }));
  }, []);

  const setNote = useCallback((id: string, text: string) => {
    setState((p) => {
      const notes = { ...p.notes };
      if (text.trim() === '') delete notes[id];
      else notes[id] = text;
      return { ...p, notes };
    });
  }, []);

  const addShift = useCallback((days: number, behindAtShift?: number, reason?: string) => {
    const n = Math.max(1, Math.round(Number(days) || 0));
    setState((p) => ({
      ...p,
      shifts: [...p.shifts, { at: new Date().toISOString(), days: n, ...(reason ? { reason } : {}), ...(behindAtShift !== undefined ? { behindAtShift } : {}) }],
    }));
  }, []);

  const exportJson = useCallback(() => {
    return JSON.stringify({ app: 'roadmap30', exportedAt: new Date().toISOString(), data: state }, null, 2);
  }, [state]);

  const importJson = useCallback((text: string): { ok: boolean; error?: string } => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      return { ok: false, error: 'That file is not valid JSON.' };
    }
    if (!parsed || typeof parsed !== 'object') return { ok: false, error: 'That file does not contain roadmap progress.' };
    const obj = parsed as Record<string, unknown>;
    let payload: unknown;
    if (obj.app === 'roadmap30' && obj.data && typeof obj.data === 'object') payload = obj.data;
    else if (obj.version === 1 && typeof obj.problems === 'object') payload = obj;
    else return { ok: false, error: 'That file is not a Roadmap 30+ progress export.' };
    setState(sanitizeState(payload));
    return { ok: true };
  }, []);

  const resetAll = useCallback(() => {
    setState((p) => emptyState(p.settings.theme));
  }, []);

  const value = useMemo<ProgressContextValue>(
    () => ({
      state,
      setStartDate,
      setTheme,
      toggleTheme,
      toggleProblem,
      toggleTheory,
      toggleProjectTask,
      toggleSubjectTopic,
      toggleQuestion,
      toggleMock,
      setMockResult,
      toggleStar,
      setNote,
      addShift,
      exportJson,
      importJson,
      resetAll,
    }),
    [state, setStartDate, setTheme, toggleTheme, toggleProblem, toggleTheory, toggleProjectTask, toggleSubjectTopic, toggleQuestion, toggleMock, setMockResult, toggleStar, setNote, addShift, exportJson, importJson, resetAll],
  );

  return <ProgressCtx.Provider value={value}>{children}</ProgressCtx.Provider>;
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressCtx);
  if (!ctx) throw new Error('useProgress must be used inside ProgressProvider');
  return ctx;
}
