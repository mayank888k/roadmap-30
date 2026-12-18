import { Suspense, lazy, useEffect, useRef, type ReactNode } from 'react';
import { BrowserRouter, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { Loader2, TriangleAlert } from 'lucide-react';
import { AppShell, SiteFooter } from '@/components/AppShell';
import { Button } from '@/components/ui/button';
// The landing page ships in the entry bundle so first paint never waits on a
// lazy import (and never paints a fallback that would shift the page).
import Dashboard from '@/pages/Dashboard';
import { DataProvider, useDataState, type DataBundle } from '@/lib/data';
import { ProgressProvider } from '@/lib/progress';

const Roadmap = lazy(() => import('@/pages/Roadmap'));
const Dsa = lazy(() => import('@/pages/Dsa'));
const Projects = lazy(() => import('@/pages/Projects'));
const Subjects = lazy(() => import('@/pages/Subjects'));
const Missed = lazy(() => import('@/pages/Missed'));
const NotFound = lazy(() => import('@/pages/NotFound'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    // jump, don't smooth-scroll, when switching pages
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

function LoadingState({ error, onRetry }: { error?: string; onRetry?: () => void }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-4 text-center" role="status" aria-live="polite">
      {error ? (
        <>
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <TriangleAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="text-sm font-medium">Could not load the roadmap content</p>
          <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">{error}</p>
          {onRetry ? (
            <Button type="button" variant="outline" size="sm" onClick={onRetry} className="mt-1">
              Reload the page
            </Button>
          ) : null}
        </>
      ) : (
        <>
          <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">Loading your roadmap…</p>
        </>
      )}
    </div>
  );
}

/** Every route renders its page plus the shared footer inside one suspense boundary. */
function PageFrame() {
  return (
    <>
      <Outlet />
      <SiteFooter />
    </>
  );
}

function AppRoutes() {
  const location = useLocation();
  const data = useDataState();
  // Skip the fade-in for the very first real page render; only client-side
  // route changes animate (an entrance animation delays LCP on first load).
  const entered = useRef(false);
  useEffect(() => {
    if (data.status === 'ready') entered.current = true;
  }, [data.status]);

  if (data.status !== 'ready') {
    return (
      <AppShell>
        <LoadingState error={data.status === 'error' ? data.error : undefined} onRetry={data.status === 'error' ? () => window.location.reload() : undefined} />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div key={location.pathname} className={entered.current ? 'page-enter' : undefined}>
        <Suspense fallback={<LoadingState />}>
          <Routes location={location}>
            <Route element={<PageFrame />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/roadmap" element={<Roadmap />} />
              <Route path="/dsa" element={<Dsa />} />
              <Route path="/projects" element={<Projects />} />
              <Route path="/subjects" element={<Subjects />} />
              <Route path="/missed" element={<Missed />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Suspense>
      </div>
    </AppShell>
  );
}

function Providers({ children, initialBundle, initialError }: { children: ReactNode; initialBundle?: DataBundle; initialError?: string }) {
  return (
    <ProgressProvider>
      <DataProvider initialBundle={initialBundle} initialError={initialError}>
        {children}
      </DataProvider>
    </ProgressProvider>
  );
}

export default function App({ initialBundle, initialError }: { initialBundle?: DataBundle; initialError?: string } = {}) {
  return (
    <BrowserRouter>
      <Providers initialBundle={initialBundle} initialError={initialError}>
        <ScrollToTop />
        <AppRoutes />
      </Providers>
    </BrowserRouter>
  );
}
