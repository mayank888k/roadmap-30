// Calendar-date helpers that treat a plan date ('YYYY-MM-DD') as a local
// calendar day (no timezone drift). Internal math is done in UTC.

export function localDateStr(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isDateStr(s: unknown): s is string {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
}

function utcMs(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function addDays(dateStr: string, days: number): string {
  return new Date(utcMs(dateStr) + days * 86_400_000).toISOString().slice(0, 10);
}

/** whole days from `from` to `to` (positive when `to` is later) */
export function diffDays(from: string, to: string): number {
  return Math.round((utcMs(to) - utcMs(from)) / 86_400_000);
}

type DateFmt = 'long' | 'medium' | 'short' | 'weekday' | 'weekdayLong' | 'monthYear';

const DATE_OPTS: Record<DateFmt, Intl.DateTimeFormatOptions> = {
  long: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
  medium: { day: 'numeric', month: 'short', year: 'numeric' },
  short: { day: 'numeric', month: 'short' },
  weekday: { weekday: 'short' },
  weekdayLong: { weekday: 'long' },
  monthYear: { month: 'long', year: 'numeric' },
};

// Building an Intl.DateTimeFormat is expensive; cache one formatter per style.
// (The activity heatmap alone formats ~120 dates per render.)
const DATE_FORMATTERS: Partial<Record<DateFmt, Intl.DateTimeFormat>> = {};

function dateFormatter(fmt: DateFmt): Intl.DateTimeFormat {
  let f = DATE_FORMATTERS[fmt];
  if (!f) {
    f = new Intl.DateTimeFormat('en-IN', { ...DATE_OPTS[fmt], timeZone: 'UTC' });
    DATE_FORMATTERS[fmt] = f;
  }
  return f;
}

let timeFormatter: Intl.DateTimeFormat | null = null;

export function formatDate(dateStr: string | null | undefined, fmt: DateFmt = 'medium'): string {
  if (!dateStr) return '—';
  return dateFormatter(fmt).format(new Date(utcMs(dateStr)));
}

export function formatTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  timeFormatter ??= new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  return timeFormatter.format(d);
}
