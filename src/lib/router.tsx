import {
  Children,
  createContext,
  forwardRef,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react';

/**
 * Tiny history-API router exposing the small slice of the react-router API
 * this site uses. Keeping it in-house removes ~39 kB of router code from the
 * first-load bundle (which is the main-thread bottleneck on mobile).
 */

export interface Location {
  pathname: string;
  search: string;
  hash: string;
  key: string;
  state?: unknown;
}

interface NavigateOptions {
  replace?: boolean;
  state?: unknown;
}

interface RouterValue {
  location: Location;
  navigate: (to: string, opts?: NavigateOptions) => void;
}

const RouterCtx = createContext<RouterValue | null>(null);

function parseTo(to: string): { pathname: string; search: string; hash: string } {
  let rest = to || '/';
  let hash = '';
  const h = rest.indexOf('#');
  if (h >= 0) {
    hash = rest.slice(h);
    rest = rest.slice(0, h);
  }
  let search = '';
  const q = rest.indexOf('?');
  if (q >= 0) {
    search = rest.slice(q);
    rest = rest.slice(0, q);
  }
  if (!rest) rest = '/';
  if (rest[0] !== '/') rest = `/${rest}`;
  return { pathname: rest, search, hash };
}

let keySeq = 0;
function nextKey(): string {
  keySeq += 1;
  return `k${keySeq}`;
}

function readLocation(): Location {
  const state = window.history.state as { key?: string; usr?: unknown } | null;
  return {
    pathname: window.location.pathname || '/',
    search: window.location.search,
    hash: window.location.hash,
    key: state?.key ?? 'init',
    state: state?.usr,
  };
}

export function BrowserRouter({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState<Location>(readLocation);

  useEffect(() => {
    if (!(window.history.state as { key?: string } | null)?.key) {
      window.history.replaceState({ ...(window.history.state || {}), key: 'init' }, '');
    }
    const onPop = () => setLocation(readLocation());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((to: string, opts?: NavigateOptions) => {
    const next = parseTo(to);
    const url = `${next.pathname}${next.search}${next.hash}`;
    const cur = window.location;
    const same = `${cur.pathname}${cur.search}${cur.hash}` === url;
    if (same && opts?.state === undefined) return;
    const key = nextKey();
    if (same) {
      window.history.replaceState({ key, usr: opts?.state }, '');
    } else if (opts?.replace) {
      window.history.replaceState({ key, usr: opts?.state }, '', url);
    } else {
      window.history.pushState({ key, usr: opts?.state }, '', url);
    }
    setLocation({
      pathname: next.pathname,
      search: next.search,
      hash: next.hash,
      key,
      state: opts?.state,
    });
  }, []);

  const value = useMemo<RouterValue>(() => ({ location, navigate }), [location, navigate]);
  return <RouterCtx.Provider value={value}>{children}</RouterCtx.Provider>;
}

function useRouter(): RouterValue {
  const ctx = useContext(RouterCtx);
  if (!ctx) throw new Error('Router hooks must be used inside <BrowserRouter>');
  return ctx;
}

export function useLocation(): Location {
  return useRouter().location;
}

export function useNavigate(): RouterValue['navigate'] {
  return useRouter().navigate;
}

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  to: string;
  replace?: boolean;
  state?: unknown;
};

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link({ to, replace, state, onClick, target, children, ...rest }, ref) {
  const { navigate } = useRouter();
  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented) return;
    if (target && target !== '_self') return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to, { replace, state });
  };
  return (
    <a ref={ref} href={to} target={target} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
});

type NavLinkProps = Omit<LinkProps, 'className'> & {
  end?: boolean;
  className?: string | ((state: { isActive: boolean }) => string);
};

export function NavLink({ to, end, className, ...rest }: NavLinkProps) {
  const { location } = useRouter();
  const { pathname } = parseTo(to);
  const isActive =
    pathname === '/'
      ? location.pathname === '/'
      : location.pathname === pathname || (!end && location.pathname.startsWith(`${pathname}/`));
  const cls = typeof className === 'function' ? className({ isActive }) : className;
  return <Link to={to} className={cls} aria-current={isActive ? 'page' : undefined} {...rest} />;
}

export function useSearchParams(): [
  URLSearchParams,
  (next: Record<string, string> | URLSearchParams | ((prev: URLSearchParams) => Record<string, string> | URLSearchParams), opts?: { replace?: boolean }) => void,
] {
  const { location, navigate } = useRouter();
  const locationRef = useRef(location);
  locationRef.current = location;
  const params = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const setSearchParams = useCallback<ReturnType<typeof useSearchParams>[1]>(
    (next, opts) => {
      const loc = locationRef.current;
      const prev = new URLSearchParams(loc.search);
      const value = typeof next === 'function' ? next(prev) : next;
      const sp = value instanceof URLSearchParams ? value : new URLSearchParams(value);
      const qs = sp.toString();
      navigate(`${loc.pathname}${qs ? `?${qs}` : ''}${loc.hash}`, { replace: opts?.replace });
    },
    [navigate],
  );
  return [params, setSearchParams];
}

/* ------------------------------- Routes/Route ------------------------------ */

const OutletCtx = createContext<ReactNode>(null);

export function Outlet() {
  return <>{useContext(OutletCtx)}</>;
}

export interface RouteProps {
  path?: string;
  element?: ReactNode;
  children?: ReactNode;
}

/** Route config is read by <Routes>; it renders nothing itself. */
export function Route(_props: RouteProps): null {
  return null;
}

function matchPath(pattern: string | undefined, pathname: string): boolean {
  if (pattern === undefined) return true;
  if (pattern === '*') return true;
  if (pattern === '/') return pathname === '/';
  const p = pattern.endsWith('/*') ? pattern.slice(0, -2) : pattern;
  return pathname === p || pathname.startsWith(`${p}/`);
}

function resolveRoutes(children: ReactNode, pathname: string): ReactNode {
  const routes = Children.toArray(children).filter(
    (c): c is ReactElement<RouteProps> => isValidElement(c) && c.type === Route,
  );
  for (const route of routes) {
    if (!matchPath(route.props.path, pathname)) continue;
    const nested = route.props.children ? resolveRoutes(route.props.children, pathname) : null;
    if (route.props.children && nested == null) continue; // layout route with no matching child
    return (
      <OutletCtx.Provider value={nested}>
        <RouteOutletShell element={route.props.element} />
      </OutletCtx.Provider>
    );
  }
  return null;
}

/** Nothing to do for plain element routes; exists so layout routes can re-render through OutletCtx. */
function RouteOutletShell({ element }: { element: ReactNode }) {
  return <>{element}</>;
}

export function Routes({ children, location }: { children?: ReactNode; location?: Location }) {
  const ctx = useRouter();
  const loc = location ?? ctx.location;
  return <>{resolveRoutes(children, loc.pathname)}</>;
}
