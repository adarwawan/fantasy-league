import { useEffect, useRef } from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import { GameSwitcher } from './GameSwitcher';
import { GWContextBar } from './GWContextBar';

// Ordered by workflow: research (Players/Teams) → specialist read-outs
// (Set Pieces/Stats) → act on it (Planner). The scatter plot now lives inside
// Players as its "Plot" view, so it is no longer a top-level item.
const NAV_LINKS = [
  { to: 'players', label: 'Players' },
  { to: 'teams',   label: 'Teams'   },
  // Set pieces is PL-wide and FPL-relevant.
  { to: 'set-pieces', label: 'Set Pieces', games: ['fpl'] },
  // Shot zones is PL-wide and FPL-relevant (open-play).
  { to: 'shot-zones', label: 'Shot Zones', games: ['fpl'] },
  // Stats is FPL-specific (built around the FPL scoring rules).
  { to: 'stats',   label: 'Stats', games: ['fpl'] },
  { to: 'planner', label: 'Planner' },
];

// One link anatomy for both navs. The current page is a tinted fill with an accent edge, the same
// idiom as the segmented control's selected option; the rest are quiet text until hovered.
const LINK = 'inline-flex shrink-0 items-center whitespace-nowrap rounded-md text-sm font-medium transition-colors ' +
  'focus:outline-none foc:outline foc:outline-2 foc:-outline-offset-2 foc:outline-accent-ring';
const LINK_ACTIVE = 'bg-accent/20 text-white ring-1 ring-inset ring-accent/70';
const LINK_IDLE = 'text-slate-300 hov:bg-surface-raised hov:text-white act:bg-slate-700/60';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { game = 'fpl' } = useParams<{ game: string }>();
  const { pathname } = useLocation();
  const mobileNav = useRef<HTMLElement>(null);

  // The mobile row scrolls; keep the current page in view so it never opens on a hidden tab.
  useEffect(() => {
    mobileNav.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [pathname]);

  const navLinks = NAV_LINKS
    .filter(({ games }) => !games || games.includes(game))
    .map(({ to, label }) => {
      const href = `/${game}/${to}`;
      const active = pathname === href;
      return { to, label, href, active };
    });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <a
        href="#main"
        className="sr-only rounded-md bg-accent px-3 py-2 text-sm font-medium text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:outline-none foc:outline foc:outline-2 foc:outline-offset-2 foc:outline-accent-ring"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        {/* Top bar: logo + game switcher (+ nav on desktop) */}
        <div className="flex items-center gap-4 px-4 py-2.5">
          <span className="select-none text-base font-semibold tracking-tight text-white">Fantasy</span>
          <GameSwitcher />
          <nav aria-label="Pages" className="ml-2 hidden gap-1 md:flex">
            {navLinks.map(({ to, label, href, active }) => (
              <Link
                key={to}
                to={href}
                aria-current={active ? 'page' : undefined}
                className={`h-9 px-3 ${LINK} ${active ? LINK_ACTIVE : LINK_IDLE}`}
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Mobile: one scrolling row, so no label wraps onto two lines and each target is 44px tall */}
        <nav
          ref={mobileNav}
          aria-label="Pages"
          className="flex gap-1 overflow-x-auto border-t border-line px-3 py-1.5 fade-x-end md:hidden"
        >
          {navLinks.map(({ to, label, href, active }) => (
            <Link
              key={to}
              to={href}
              aria-current={active ? 'page' : undefined}
              className={`h-9 px-3.5 ${LINK} ${active ? LINK_ACTIVE : LINK_IDLE}`}
            >
              {label}
            </Link>
          ))}
        </nav>
      </header>

      <GWContextBar game={game} />

      <main id="main" className="px-4 py-6 md:p-6">{children}</main>
    </div>
  );
}
