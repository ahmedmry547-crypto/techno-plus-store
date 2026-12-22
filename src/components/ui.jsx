import { Link } from 'react-router-dom';
import { Star, Heart } from 'lucide-react';
import { rating, num, useLocal } from '../lib/store';
import { useStoreData } from '../lib/stats';

export const N = ({ children }) => <bdi dir="ltr" className="font-num">{children}</bdi>;

export const Icon = ({ app, size = 'h-16 w-16 text-2xl' }) =>
  app.icon ? (
    <img src={app.icon} alt="" className={`${size} shrink-0 rounded-[22%] object-cover border border-line`} />
  ) : (
    <span
      aria-hidden
      className={`${size} grid shrink-0 place-items-center rounded-[22%] font-num font-bold text-base`}
      style={{ background: app.color }}
    >
      {[...app.name.replace('تطبيق ', '')].slice(0, app.slug === 'quran' ? 7 : 1).join('')}
    </span>
  );

export const Status = ({ app }) => {
  const cls =
    app.type === 'free'
      ? 'bg-em/10 text-em'
      : app.type === 'web'
        ? 'bg-cy/15 text-cy'
        : 'bg-vi/15 text-violet-300';
  const label =
    app.type === 'free' ? 'مجاني' : app.type === 'web' ? 'أونلاين' : 'بكود تفعيل';
  return <span className={`rounded-md px-2 py-0.5 text-xs ${cls}`}>{label}</span>;
};

export function FavButton({ slug, className = '' }) {
  const [favs, setFavs] = useLocal('favorites', []);
  const active = favs.includes(slug);
  const toggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setFavs(active ? favs.filter((s) => s !== slug) : [slug, ...favs]);
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={active ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
      aria-pressed={active}
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-line bg-panel transition hover:border-em/40 ${active ? 'text-rose-400' : 'text-mute'
        } ${className}`}
    >
      <Heart size={18} className={active ? 'fill-current' : ''} />
    </button>
  );
}

export function AppRow({ app }) {
  const { stats, reviewsByApp } = useStoreData();
  const extra = reviewsByApp[app.slug] || [];
  const dl = stats[app.slug] || 0;
  const r = rating(app, extra);
  return (
    <Link to={`/app/${app.slug}`} className="box flex min-w-0 items-center gap-4 p-4 transition hover:bg-panel">
      <Icon app={app} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h3 className="truncate font-bold">
            <bdi>{app.name}</bdi>
          </h3>
          {app.updated && <span className="shrink-0 text-xs text-cy">محدّث</span>}
        </div>
        <p className="truncate text-sm text-mute">{app.summary}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-mute">
          <span className="flex items-center gap-1">
            <N>{r.total ? r.avg : 'جديد'}</N>
            <Star size={12} className={r.total ? 'fill-em text-em' : 'text-mute'} />
          </span>
          <span>
            <N>{num(app.downloads + dl)}</N> تنزيل
          </span>
          <N>{app.size}</N>
          <Status app={app} />
        </div>
      </div>
      <FavButton slug={app.slug} />
    </Link>
  );
}

export const AppGrid = ({ list }) =>
  list.length ? (
    <div className="grid gap-3 md:grid-cols-2">
      {list.map((a) => (
        <AppRow key={a.slug} app={a} />
      ))}
    </div>
  ) : (
    <p className="box p-8 text-center text-mute">لا توجد تطبيقات بعد — أضف أول تطبيق من لوحة الأدمن.</p>
  );

export const Pills = ({ items, value, onChange }) => (
  <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
    {items.map((c) => (
      <button
        key={c}
        aria-pressed={c === value}
        onClick={() => onChange(c)}
        className={`chip ${c === value ? 'chip-on' : ''}`}
      >
        {c}
      </button>
    ))}
  </div>
);