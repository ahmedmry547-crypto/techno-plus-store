import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Sparkles, MessageCircle, Clock } from 'lucide-react';
import { categories, upcoming, STORE_WA } from '../data/mockApps';
import { wa } from '../lib/store';
import { useStoreData } from '../lib/stats';
import { AppGrid, Icon, Pills, Status } from '../components/ui';

function getOrder(a) {
  const val = a.sort_order ?? a.sortOrder;
  return typeof val === 'number' && !Number.isNaN(val) ? val : 100;
}

function isFeaturedApp(a) {
  return Boolean(a.is_featured ?? a.isFeatured);
}

function sortLiveApps(apps) {
  return [...apps]
    .filter((a) => a.type !== 'upcoming')
    .sort((a, b) => getOrder(a) - getOrder(b));
}

export function Apps() {
  const { allApps } = useStoreData();
  const [p, setP] = useSearchParams();
  const cat = p.get('cat') || 'الكل';
  const q = (p.get('q') || '').trim().toLowerCase();
  const liveApps = sortLiveApps(allApps);
  const list = liveApps.filter(
    (a) =>
      (cat === 'الكل' || a.category === cat) &&
      `${a.name} ${a.summary} ${a.category}`.toLowerCase().includes(q)
  );
  return (
    <>
      <h1 className="h2">التطبيقات</h1>
      <Pills
        items={['الكل', ...categories]}
        value={cat}
        onChange={(c) => setP(c === 'الكل' ? (q ? { q } : {}) : { ...(q ? { q } : {}), cat: c }, { replace: true })}
      />
      <AppGrid list={list} />
    </>
  );
}

export default function Home() {
  const { allApps } = useStoreData();
  const [cat, setCat] = useState('الكل');
  const liveApps = sortLiveApps(allApps);
  const dynamicUpcoming = allApps
    .filter((a) => a.type === 'upcoming')
    .map((a) => ({ name: a.name, note: a.summary || a.description, color: a.color }));
  const allUpcoming = [...dynamicUpcoming, ...upcoming];

  const f = liveApps.find(isFeaturedApp) || liveApps[0];
  const previewShots = f ? (f.screenshots || []).filter((s) => s.src).slice(0, 3) : [];

  return (
    <div className="space-y-8">
      {f && (
        <section className="box grid overflow-hidden md:grid-cols-[1.45fr_1fr]">
          <div className="flex flex-col justify-between gap-5 p-5 md:p-7">
            <Link to={`/app/${f.slug}`} className="flex items-start gap-4 transition hover:opacity-90">
              <Icon app={f} size="h-20 w-20 text-4xl" />
              <div className="min-w-0">
                <span className="mb-1 inline-flex items-center gap-1 text-xs text-em">
                  <Sparkles size={13} />
                  تطبيق مميّز
                </span>
                <h1 className="font-num text-2xl font-bold md:text-3xl">
                  <bdi>{f.name}</bdi>
                </h1>
                <p className="mt-1.5 text-sm leading-6 text-mute">{f.summary}</p>
              </div>
            </Link>
            <div className="flex flex-wrap items-center gap-3">
              <Link to={`/app/${f.slug}`} className="btn !py-2.5">
                عرض التطبيق
              </Link>
              <Status app={f} />
              <span className="text-xs text-mute">
                الإصدار <bdi className="font-num">{f.version}</bdi>
              </span>
            </div>
          </div>

          <div className="hidden items-center justify-center gap-2.5 border-s border-line bg-panel/70 p-4 md:flex">
            {previewShots.map((s) => (
              <Link
                key={s.title}
                to={`/app/${f.slug}`}
                className="aspect-[9/16] w-24 overflow-hidden rounded-xl border border-line transition hover:-translate-y-1 hover:border-em/40"
              >
                <img src={s.src} alt={s.title} className="h-full w-full object-cover" />
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="h2">تصفّح التطبيقات</h2>
        <Pills items={['الكل', ...categories]} value={cat} onChange={setCat} />
        <AppGrid list={liveApps.filter((a) => cat === 'الكل' || a.category === cat)} />
      </section>

      {allUpcoming.length > 0 && (
        <section>
          <h2 className="h2 flex items-center gap-2">
            <Clock size={19} className="text-cy" />
            قريباً على المتجر
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {allUpcoming.map((u) => (
              <div key={u.name} className="box flex items-center gap-4 p-4">
                <span
                  aria-hidden
                  className="grid h-14 w-14 shrink-0 place-items-center rounded-[22%] font-num text-xl font-bold text-white"
                  style={{ background: u.color }}
                >
                  {u.name[0]}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold font-num"><bdi>{u.name}</bdi></h3>
                    <span className="rounded-md bg-cy/10 px-2 py-0.5 text-[11px] text-cy">قريباً</span>
                  </div>
                  <p className="truncate text-sm text-mute">{u.note}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="grid gap-3 md:grid-cols-2">
        <div className="box flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <h2 className="font-bold">هل طوّرت تطبيقًا؟</h2>
            <p className="text-sm text-mute">أرسله لنا لنجرّبه ونراجعه قبل نشره.</p>
          </div>
          <Link to="/submit" className="chip chip-on">
            أضف تطبيقك
          </Link>
        </div>
        <div className="box flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <h2 className="font-bold">محتاج تطبيق خاص بيك؟</h2>
            <p className="text-sm text-mute">تواصل مباشرة مع تكنو بلس لتنفيذ فكرتك.</p>
          </div>
          <a
            href={wa(STORE_WA, 'مرحبًا، أريد الاستفسار عن تصميم تطبيق خاص.')}
            target="_blank"
            rel="noreferrer"
            className="chip inline-flex items-center gap-1.5 border-cy/40 bg-cy/10 text-cy"
          >
            <MessageCircle size={15} />
            تواصل الآن
          </a>
        </div>
      </section>
    </div>
  );
}