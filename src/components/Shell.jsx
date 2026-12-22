import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams, ScrollRestoration } from 'react-router-dom';
import { Home, LayoutGrid, Heart, PlusSquare, Search, Sun, Moon } from 'lucide-react';
import { CHANNEL } from '../data/mockApps';
import { useLocal } from '../lib/store';

const nav = [
  ['/', 'الرئيسية', Home],
  ['/apps', 'التطبيقات', LayoutGrid],
  ['/favorites', 'المفضلة', Heart],
  ['/submit', 'أضف تطبيقك', PlusSquare],
];

export default function Shell() {
  const go = useNavigate();
  const { pathname } = useLocation();
  const [p] = useSearchParams();
  const [theme, setTheme] = useLocal('theme', 'dark');
  const onApps = pathname === '/apps';

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark');

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-line bg-base/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3 md:flex-nowrap">
          <Link to="/" className="flex items-center gap-2 font-bold">
            <img src="/brand/store-logo.png" alt="" className="h-9 w-9 rounded-lg object-cover" />
            <span>متجر تكنو بلس</span>
          </Link>
          <nav className="hidden gap-1 lg:flex">
            {nav.map(([to, l]) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm transition ${isActive ? 'font-medium text-em' : 'text-mute hover:text-ink'}`
                }
              >
                {l}
              </NavLink>
            ))}
          </nav>
          <label className="relative order-last w-full md:order-none md:ms-auto md:max-w-xs">
            <Search size={16} className="absolute start-3 top-3 text-mute" />
            <input
              type="search"
              aria-label="ابحث في التطبيقات"
              placeholder="ابحث عن تطبيق أو لعبة"
              className="field !py-2 !ps-9"
              value={onApps ? p.get('q') || '' : ''}
              onChange={(e) => go(`/apps?q=${encodeURIComponent(e.target.value)}`, { replace: onApps })}
            />
          </label>
          <div className="ms-auto flex shrink-0 items-center gap-2 md:ms-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'تفعيل الوضع النهاري' : 'تفعيل الوضع الليلي'}
              className="grid h-9 w-9 place-items-center rounded-xl border border-line bg-panel text-ink transition hover:border-em/40"
            >
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <a
              href={CHANNEL}
              target="_blank"
              rel="noreferrer"
              aria-label="قناة الواتساب T+"
              className="flex shrink-0 items-center gap-2 rounded-xl border border-line px-2.5 py-1.5 text-sm transition hover:bg-panel"
            >
              <img src="/brand/channel-logo.png" alt="" className="h-6 w-6 rounded-md object-cover" />
              <span>قناة <span className="font-num">T+</span></span>
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 lg:pb-12">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {nav.map(([to, l, I]) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 py-2 text-[11px] transition ${isActive ? 'text-em' : 'text-mute'}`
            }
          >
            <I size={20} />
            {l}
          </NavLink>
        ))}
      </nav>
      <ScrollRestoration />
    </>
  );
}