import { Suspense, lazy, useState, type ReactNode } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { BookOpen, CalendarClock, CalendarRange, Code2, Coffee, FolderGit2, LayoutDashboard, Moon, Route, Settings2, Sun } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { site } from '@/lib/data';
import { useProgress } from '@/lib/progress';
import { cn } from '@/lib/utils';

// The settings dialog (and its Radix dialog bundle) loads on first open.
const ProgressDialog = lazy(() => import('@/components/ProgressDialog').then((m) => ({ default: m.ProgressDialog })));

/** Instagram glyph (lucide-style outline) — the installed lucide build ships no brand icons. */
function Instagram({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

const NAV: { to: string; label: string; short: string; icon: LucideIcon; end?: boolean }[] = [
  { to: '/', label: 'Dashboard', short: 'Home', icon: LayoutDashboard, end: true },
  { to: '/roadmap', label: 'Roadmap', short: 'Roadmap', icon: CalendarRange },
  { to: '/dsa', label: 'DSA', short: 'DSA', icon: Code2 },
  { to: '/projects', label: 'Projects', short: 'Projects', icon: FolderGit2 },
  { to: '/subjects', label: 'Subjects', short: 'Subjects', icon: BookOpen },
  { to: '/missed', label: 'Missed', short: 'Missed', icon: CalendarClock },
];

/**
 * Footer rendered at the end of the routed page (inside the route suspense
 * boundary) so it is never painted under a loading fallback and then pushed
 * down — that was the only layout shift on first load.
 */
export function SiteFooter() {
  return (
    <footer className="mt-12 space-y-2 border-t border-border/70 pt-6 text-xs leading-relaxed text-muted-foreground">
      <p>
        Follow{' '}
        <a href={site.instagram.url} target="_blank" rel="noopener noreferrer" className="font-medium text-foreground/80 transition-colors hover:text-primary dark:text-[#FFD9A0] dark:hover:text-[#FFF0CC]">
          {site.instagram.handle}
        </a>{' '}
        on Instagram. Progress is stored only in this browser — export a backup from Progress settings before switching devices.
      </p>
    </footer>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { state, toggleTheme } = useProgress();
  const [progressOpen, setProgressOpen] = useState(false);
  const dark = state.settings.theme !== 'light';

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[60]"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
        <div className="dark-topbar border-b border-border/60 bg-secondary/40">
          <div className="mx-auto flex h-8 max-w-6xl items-center justify-between gap-3 px-4 text-xs text-muted-foreground">
            <a
              href={site.instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-md font-medium text-foreground/90 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-[#FFD9A0] dark:hover:text-[#FFF0CC]"
              aria-label={`Follow ${site.instagram.handle} on Instagram (opens in a new tab)`}
            >
              <Instagram className="h-3.5 w-3.5 text-primary dark:text-[#FFD9A0]" aria-hidden="true" />
              <span>{site.instagram.handle}</span>
            </a>
            <span className="hidden sm:inline">180 days · 4–5 hours a day · progress saved in this browser</span>
          </div>
        </div>
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Roadmap 30+ — dashboard"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm dark:bg-[linear-gradient(135deg,#F3C0FA,#AF8EB1_55%,#8FE9D6)] dark:text-[#170C17] dark:shadow-[0_0_18px_rgba(233,166,242,0.45)]">
              <Route className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <span className="text-base font-semibold leading-none tracking-tight">
              Roadmap <span className="text-primary dark:text-[#FFD9A0]">30+</span>
            </span>
          </Link>

          <nav aria-label="Primary" className="ml-4 hidden items-center gap-1 lg:flex">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'rounded-full px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isActive
                      ? 'bg-primary/10 text-primary dark:bg-[linear-gradient(90deg,rgba(233,166,242,0.24),rgba(143,233,214,0.18))] dark:text-[#FFD9A0] dark:shadow-[inset_0_0_0_1px_rgba(233,166,242,0.4)]'
                      : 'text-muted-foreground hover:bg-secondary hover:text-foreground dark:text-[#D8C6DA] dark:hover:bg-[rgba(233,166,242,0.12)] dark:hover:text-[#FFF0CC]',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
              title={dark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="dark:text-[#FFD9A0] dark:hover:bg-[rgba(255,208,138,0.14)] dark:hover:text-[#FFF0CC]"
            >
              {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setProgressOpen(true)} aria-label="Progress, settings and backup">
              <Settings2 aria-hidden="true" />
              <span className="hidden sm:inline">Progress</span>
            </Button>
            <a
              href={site.coffee.url}
              target="_blank"
              rel="noopener noreferrer"
              title={`${site.coffee.label} — opens in a new tab`}
              aria-label={`${site.coffee.label} (opens in a new tab)`}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-primary px-2.5 text-xs font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background dark:bg-[linear-gradient(135deg,#FFD08A,#FFAD8A)] dark:text-[#2A1308] dark:shadow-[0_0_18px_rgba(255,190,130,0.38)] dark:hover:brightness-110"
            >
              <Coffee className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{site.coffee.label}</span>
            </a>
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 lg:pb-12 lg:pt-8">
        {children}
      </main>

      <nav
        aria-label="Primary mobile"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-6">
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center gap-0.5 px-1 py-2 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                    isActive ? 'text-primary dark:text-[#FFD9A0]' : 'text-muted-foreground hover:text-foreground dark:text-[#CBB8CE] dark:hover:text-[#FFF0CC]',
                  )
                }
              >
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                {item.short}
              </NavLink>
            );
          })}
        </div>
      </nav>

      {progressOpen ? (
        <Suspense fallback={null}>
          <ProgressDialog open={progressOpen} onOpenChange={setProgressOpen} />
        </Suspense>
      ) : null}
    </div>
  );
}
