// Single source of truth for every data file in src/data.
// Content lives in typed JSON; UI never hard-codes curriculum facts.

export type A2ZLevel = 'basic' | 'core' | 'pro';
export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type DayKind = 'study' | 'revision' | 'final';

/**
 * Every outbound link is either verified (actually opened, title checked)
 * or a generated search fallback for a link that is absent / failed.
 */
export type ResolvedLink =
  | {
      type: 'verified';
      url: string;
      source: 'leetcode' | 'geeksforgeeks' | 'takeuforward' | 'youtube' | 'docs' | 'article';
      title?: string;
      channel?: string;
      premium?: boolean;
      checkedOn: string;
      /** used only if a later re-check fails */
      fallback?: { engine: 'google' | 'youtube'; query: string };
    }
  | {
      type: 'search';
      engine: 'google' | 'youtube';
      query: string;
      url: string;
    };

export interface SiteMeta {
  title: string;
  shortTitle: string;
  tagline: string;
  description: string;
  instagram: { handle: string; url: string };
  coffee: { label: string; url: string };
  author: string;
  defaultTheme: 'dark' | 'light';
}

export interface PlanMonthMeta {
  month: number;
  title: string;
  subtitle: string;
  theme: string;
  dayStart: number;
  dayEnd: number;
  hoursPerDay: string;
  available: boolean;
  /** short summary shown on locked month cards */
  summary: string;
}

export interface Milestone {
  day: number;
  title: string;
  description: string;
}

export interface PlanMeta {
  id: string;
  title: string;
  totalDays: number;
  weeks: number;
  revisionEvery: number;
  finalDay: number;
  hoursPerDayNote: string;
  rules: string[];
  months: PlanMonthMeta[];
  milestones: Milestone[];
}

/* ---------------------------------- DSA ---------------------------------- */

export interface DsaTopic {
  id: string;
  moduleId: string;
  module: string;
  title: string;
  path: string[];
  order: number;
  description?: string;
}

export interface DsaLinks {
  /** LeetCode (verified) or Google search fallback */
  solve?: ResolvedLink;
  /** takeuforward practice page (verified) */
  practice?: ResolvedLink;
  /** YouTube tutorial (verified) or YouTube search fallback */
  tutorial?: ResolvedLink;
  /** editorial / theory article (verified) or Google search fallback */
  article?: ResolvedLink;
}

export interface DsaProblem {
  id: string; // "dsa-0042" (practice) | "theory-007" (learning)
  kind: 'practice' | 'theory';
  order: number; // position in the sheet sequence
  name: string;
  level: A2ZLevel | null;
  difficulty: Difficulty | null;
  topicId: string;
  moduleId: string;
  links: DsaLinks;
  duplicateOf?: string; // first occurrence id — revisit, tracked once
  scheduledDay?: number;
  revisionDays?: number[];
  estimateMin?: number;
}

export interface DsaSheet {
  generatedAt: string;
  source: { name: string; url: string; countNote: string };
  modules: { id: string; name: string; order: number; description: string }[];
  topics: DsaTopic[];
  items: DsaProblem[];
}

/* -------------------------------- Schedule -------------------------------- */

export interface DayDsa {
  problemIds: string[];
  revisitIds: string[];
  theoryIds: string[];
  revisionProblemIds?: string[];
  revisionRule?: string;
  weight: number;
}

export interface DayProject {
  projectId: string;
  taskIds: string[];
  buffer?: boolean;
}

export interface DaySubject {
  subjectId: string;
  topicIds: string[];
  oneShotDay?: boolean;
}

export interface DayMock {
  id: string;
  type: 'dsa' | 'design' | 'project' | 'full';
  title: string;
  minutes: number;
}

export interface DayHours {
  dsa: number;
  project: number;
  subject: number;
  mock?: number;
  total: number;
}

export interface PlanDay {
  day: number;
  week: number;
  month: number;
  kind: DayKind;
  title: string;
  focus: string;
  dsa: DayDsa;
  project?: DayProject;
  subject?: DaySubject;
  mock?: DayMock;
  hours: DayHours;
}

export interface MonthData {
  month: number;
  title: string;
  subtitle: string;
  theme: string;
  dayStart: number;
  dayEnd: number;
  goals: string[];
  days: PlanDay[];
}

/* -------------------------------- Projects -------------------------------- */

export interface LinkRef {
  title: string;
  kind: 'video' | 'article' | 'docs' | 'course';
  link: ResolvedLink;
  note?: string;
}

export interface ProjectTask {
  id: string;
  day: number;
  phaseId: string;
  title: string;
  detail: string;
  deliverable: string;
  minutes: number;
}

export interface EvalMetric {
  id: string;
  name: string;
  target: string;
  how: string;
}

export interface Project {
  id: string;
  order: number;
  available: boolean;
  title: string;
  tagline: string;
  startDay: number;
  endDay: number;
  accentLabel?: string;
  problemStatement?: string;
  architecture?: {
    summary: string;
    components: { name: string; role: string }[];
    dataFlow: string[];
  };
  stack?: string[];
  realData?: string;
  phases?: {
    id: string;
    title: string;
    startDay: number;
    endDay: number;
    goal: string;
  }[];
  tasks?: ProjectTask[];
  tutorials?: LinkRef[];
  docs?: LinkRef[];
  doneCriteria?: string[];
  evaluation?: { evalSet: string; metrics: EvalMetric[] };
  hardening?: {
    promptInjection?: string[];
    rateLimits?: string[];
    auth?: string[];
    failures?: string[];
  };
  feedback?: { target: string; how: string };
  interviewQuestions?: { q: string; a: string }[];
  resumeBullet?: { template: string; slots: { key: string; label: string }[] };
  costs?: { item: string; freeTier: string; paidNote: string }[];
  lockedNote?: string;
}

/* -------------------------------- Subjects -------------------------------- */

export interface SubjectQuestion {
  id: string;
  q: string;
  a: string;
}

export interface SubjectTopic {
  id: string;
  order: number;
  title: string;
  summary: string;
  scheduledDays: number[];
  questions: SubjectQuestion[];
}

export interface Subject {
  id: string;
  order: number;
  available: boolean;
  name: string;
  short: string;
  startDay: number;
  endDay: number;
  tagline?: string;
  oneShot?: LinkRef;
  topics?: SubjectTopic[];
  lockedNote?: string;
}

/* -------------------------------- Progress -------------------------------- */

export interface ProblemProgress {
  done: boolean;
  doneAt?: string;
  attempts?: number;
}

export interface TaskProgress {
  done: boolean;
  doneAt?: string;
}

export interface MockResult {
  done: boolean;
  doneAt?: string;
  score?: string;
  notes?: string;
}

export interface ShiftEntry {
  at: string;
  days: number;
  reason?: string;
  behindAtShift?: number;
}

export type ThemeSetting = 'dark' | 'light';

export interface ProgressState {
  version: 1;
  startDate: string | null;
  problems: Record<string, ProblemProgress>;
  theory: Record<string, TaskProgress>;
  projectTasks: Record<string, TaskProgress>;
  subjectTopics: Record<string, TaskProgress>;
  subjectQuestions: Record<string, boolean>;
  mocks: Record<string, MockResult>;
  notes: Record<string, string>;
  starred: string[];
  activity: Record<string, number>;
  shifts: ShiftEntry[];
  settings: { theme: ThemeSetting };
}

export interface ProgressExport {
  app: 'roadmap30';
  exportedAt: string;
  data: ProgressState;
}
