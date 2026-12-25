import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  ShieldCheck,
  Download,
  RefreshCw,
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  Star,
  X,
  Play,
  ChevronRight,
  ChevronLeft,
  Pencil,
  Trash2,
  Share2,
  Smartphone,
} from 'lucide-react';
import { STORE_WA } from '../data/mockApps';
import { useLocal, rating, num, wa, getYouTubeEmbed } from '../lib/store';
import {
  supabase,
  incDownload,
  createReview,
  editReview,
  removeReview,
  fetchStoreConfig,
} from '../lib/supabase';
import { useStoreData, mapReview } from '../lib/stats';
import { Icon, N, FavButton } from '../components/ui';
import NotFound from './NotFound';

const FALLBACK_STORE_APK =
  'https://github.com/ahmedmry547-crypto/techno-plus-apk/releases/download/store-v1.0/TechnoPlus.apk';

export default function Route() {
  const { slug } = useParams();
  const { allApps, loading } = useStoreData();
  const app = allApps.find((a) => a.slug === slug);
  if (app) return <Details key={slug} app={app} />;
  return loading ? <p className="p-8 text-center text-mute">جاري التحميل...</p> : <NotFound />;
}

const makeToken = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const Shot = ({ s, color, big }) => (
  <div
    className={`grid aspect-[9/16] place-items-center overflow-hidden rounded-xl border border-line bg-panel ${big ? 'h-[78vh] select-none' : 'w-40'
      }`}
  >
    {s.src ? (
      <img src={s.src} alt={s.title} draggable={false} className="h-full w-full object-cover" />
    ) : (
      <span className="border-b-2 pb-1 text-sm" style={{ borderColor: color }}>
        {s.title}
      </span>
    )}
  </div>
);

function VideoModal({ video, onClose }) {
  const yt = getYouTubeEmbed(video.url);
  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-50 grid place-items-center bg-black/90 p-4"
    >
      <button
        autoFocus
        onClick={onClose}
        aria-label="إغلاق"
        className="absolute end-4 top-6 grid h-10 w-10 place-items-center rounded-full bg-panel text-white"
      >
        <X />
      </button>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm overflow-hidden rounded-2xl border border-line bg-black sm:max-w-md"
      >
        {yt ? (
          <iframe
            src={yt}
            title={video.title || 'فيديو التطبيق'}
            className="aspect-[9/16] w-full max-h-[82vh]"
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <video
            src={video.url}
            poster={video.poster || undefined}
            controls
            autoPlay
            playsInline
            className="max-h-[82vh] w-full"
          />
        )}
      </div>
    </div>
  );
}

function Details({ app }) {
  const { stats, reviewsByApp, loading, setAppDownloads, setAppReviews } = useStoreData();
  const [tokens, setTokens] = useLocal('my_review_tokens', {});
  const [savedName, setSavedName] = useLocal('tp_user_name', '');
  const [dlVersions, setDlVersions] = useLocal('tp_downloaded_versions', {});

  const bridge = typeof window !== 'undefined' && window.TechnoStore ? window.TechnoStore : null;
  const [nativeVer, setNativeVer] = useState(null);
  const [storeApkUrl, setStoreApkUrl] = useState(FALLBACK_STORE_APK);
  const [showBrowserBanner, setShowBrowserBanner] = useState(!bridge);

  useEffect(() => {
    if (!bridge) {
      fetchStoreConfig().then((cfg) => {
        if (cfg?.apk_url) setStoreApkUrl(cfg.apk_url);
      });
    }
  }, [bridge]);

  useEffect(() => {
    const checkInstalled = () => {
      if (bridge && app.packageName && typeof bridge.getInstalledVersion === 'function') {
        try {
          const v = bridge.getInstalledVersion(app.packageName);
          setNativeVer(v ? String(v) : null);
        } catch {
          setNativeVer(null);
        }
      }
    };
    checkInstalled();
    addEventListener('focus', checkInstalled);
    document.addEventListener('visibilitychange', checkInstalled);
    return () => {
      removeEventListener('focus', checkInstalled);
      document.removeEventListener('visibilitychange', checkInstalled);
    };
  }, [app.packageName]);

  const remoteReviews = reviewsByApp[app.slug] || [];
  const dl = stats[app.slug] || 0;

  // تقييم المستخدم الحالي لهذا التطبيق (تعليق واحد لكل تطبيق)
  const myReview = remoteReviews.find((v) => v.id && tokens[v.id]) || null;

  const isInstalledNative = Boolean(nativeVer);
  const downloadedVer = nativeVer || dlVersions[app.slug] || null;
  const hasUpdate = Boolean(downloadedVer && downloadedVer !== app.version);
  const isCurrentDownloaded = Boolean(downloadedVer && downloadedVer === app.version);

  const [saving, setSaving] = useState(false);
  const [zoomIdx, setZoomIdx] = useState(null); // null | number | 'icon'
  const [videoOpen, setVideoOpen] = useState(false);
  const [touchStart, setTouchStart] = useState(null);
  const [note, setNote] = useState('');
  const [stars, setStars] = useState(0);
  const [name, setName] = useState(savedName || '');
  const [text, setText] = useState('');
  const [editingId, setEditingId] = useState(null);

  const r = rating(app, remoteReviews);
  const hasVideo = Boolean(app.video && app.video.url);
  const shots = app.screenshots || [];
  const videoThumb = app.video?.poster || shots[0]?.src || '';

  useEffect(() => {
    if (!editingId && !name && savedName) {
      setName(savedName);
    }
  }, [savedName, editingId]);

  const shareApp = async () => {
    const shareUrl = `${window.location.origin}/app/${app.slug}`;
    const shareTitle = `${app.name} — متجر تكنو بلس`;
    const shareText = `جرّب تطبيق «${app.name}» على متجر تكنو بلس:\n${shareUrl}`;

    if (bridge && typeof bridge.shareText === 'function') {
      bridge.shareText(shareTitle, shareText);
      return;
    }

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setNote('تم نسخ رابط التطبيق — شاركه مع أصحابك الآن!');
    } catch {
      setNote(`رابط التطبيق: ${shareUrl}`);
    }
  };

  const openInStoreApp = () => {
    const host = window.location.host;
    const fallback = encodeURIComponent(storeApkUrl);
    const intentUrl = `intent://${host}/app/${app.slug}#Intent;scheme=https;package=com.technoplus.store;S.browser_fallback_url=${fallback};end`;
    location.assign(intentUrl);
  };

  const openZoom = (idx) => {
    setZoomIdx(idx);
    history.pushState({ tpModal: 'shot' }, '');
  };
  const openVideo = () => {
    setVideoOpen(true);
    history.pushState({ tpModal: 'video' }, '');
  };
  const closeModal = () => {
    setZoomIdx(null);
    setVideoOpen(false);
    if (history.state?.tpModal) history.back();
  };
  const nextShot = () => {
    if (typeof zoomIdx === 'number' && shots.length > 0) setZoomIdx((zoomIdx + 1) % shots.length);
  };
  const prevShot = () => {
    if (typeof zoomIdx === 'number' && shots.length > 0) setZoomIdx((zoomIdx - 1 + shots.length) % shots.length);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') closeModal();
      if (e.key === 'ArrowLeft') nextShot();
      if (e.key === 'ArrowRight') prevShot();
    };
    const onPop = () => {
      setZoomIdx(null);
      setVideoOpen(false);
    };
    addEventListener('keydown', onKey);
    addEventListener('popstate', onPop);
    return () => {
      removeEventListener('keydown', onKey);
      removeEventListener('popstate', onPop);
    };
  }, [zoomIdx, shots.length]);

  const download = async () => {
    if (!app.apkUrl) {
      setNote('جاري تجهيز رابط الـ APK المباشر لهذا التطبيق.');
      return;
    }
    setDlVersions({ ...dlVersions, [app.slug]: app.version });
    setAppDownloads(app.slug, dl + 1);
    incDownload(app.slug).then((updated) => {
      if (typeof updated === 'number') setAppDownloads(app.slug, updated);
    });
    if (bridge && typeof bridge.downloadAndInstall === 'function') {
      setNote('جاري التحميل — ستفتح شاشة التثبيت تلقائياً فور الانتهاء.');
      bridge.downloadAndInstall(app.apkUrl, `${app.slug}-${app.version}.apk`, app.slug, app.version);
    } else {
      location.assign(app.apkUrl);
    }
  };

  const renderApkButton = () => {
    if (isInstalledNative && !hasUpdate) {
      return (
        <button
          onClick={() => bridge?.openApp?.(app.packageName)}
          className="btn w-full sm:w-auto"
        >
          <ExternalLink size={18} />
          فتح التطبيق
        </button>
      );
    }
    return (
      <button onClick={download} className="btn w-full sm:w-auto">
        {hasUpdate ? (
          <>
            <RefreshCw size={18} />
            تحديث متاح (إصدار {app.version})
          </>
        ) : isCurrentDownloaded ? (
          <>
            <CheckCircle2 size={18} />
            تم التحميل — إعادة التحميل
          </>
        ) : (
          <>
            <Download size={18} />
            {bridge ? 'تحميل وتثبيت APK' : 'تحميل مباشر APK'}
          </>
        )}
      </button>
    );
  };

  const resetForm = (keepName = true) => {
    setEditingId(null);
    setStars(0);
    setName(keepName ? savedName : '');
    setText('');
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!stars) return setNote('اختر عدد النجوم أولًا.');
    if (!supabase) return setNote('مفاتيح Supabase غير مفعّلة في هذا البناء — اعمل Redeploy على Vercel.');
    if (saving) return;

    const cleanName = name.trim();
    if (cleanName) setSavedName(cleanName);
    const user_name = cleanName || 'زائر';
    const comment = text.trim();

    setSaving(true);
    setNote('');

    try {
      const targetId = editingId || myReview?.id || null;
      if (targetId) {
        const edit_token = tokens[targetId];
        const { data, error } = await editReview({
          id: targetId,
          edit_token,
          user_name,
          stars,
          comment,
        });
        if (error || !data) {
          setNote('تعذر تعديل التقييم الآن، حاول مرة أخرى.');
          return;
        }
        setAppReviews(
          app.slug,
          remoteReviews.map((v) => (v.id === targetId ? { ...v, name: user_name, stars, text: comment } : v)),
        );
        resetForm(true);
        setNote('تم تعديل تقييمك بنجاح.');
      } else {
        const edit_token = makeToken();
        const { data, error } = await createReview({
          app_slug: app.slug,
          user_name,
          stars,
          comment,
          edit_token,
        });
        if (error || !data) {
          setNote(`تعذر نشر التقييم: ${error?.message || 'حاول مرة أخرى.'}`);
          return;
        }
        if (data.id) {
          setTokens({ ...tokens, [data.id]: edit_token });
        }
        setAppReviews(app.slug, [mapReview(data), ...remoteReviews]);
        resetForm(true);
        setNote('تم نشر تقييمك للجميع بنجاح!');
      }
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (v) => {
    setEditingId(v.id);
    setStars(v.stars);
    setName(v.name === 'زائر' ? '' : v.name);
    setText(v.text || '');
  };

  const handleDelete = async (v) => {
    const edit_token = tokens[v.id];
    if (!edit_token) return;
    const { data, error } = await removeReview({ id: v.id, edit_token });
    if (error || !data) {
      setNote('تعذر حذف التقييم الآن، حاول مرة أخرى.');
      return;
    }
    if (editingId === v.id) resetForm(true);
    setAppReviews(
      app.slug,
      remoteReviews.filter((item) => item.id !== v.id),
    );
    const nextTokens = { ...tokens };
    delete nextTokens[v.id];
    setTokens(nextTokens);
    setNote('تم حذف تقييمك.');
  };

  const allReviews = [...remoteReviews, ...(app.reviews || [])];
  const showForm = !myReview || editingId !== null;

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {showBrowserBanner && (
        <div className="box flex flex-wrap items-center justify-between gap-3 border-em/40 bg-em/10 p-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-em/20 text-em">
              <Smartphone size={20} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold">افتح في متجر تكنو بلس</p>
              <p className="text-xs text-mute">لتحديثات تلقائية وإشعارات بالتطبيقات الجديدة أول بأول.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openInStoreApp}
              className="btn !px-3.5 !py-2 text-xs"
            >
              فتح في المتجر
            </button>
            <a
              href={storeApkUrl}
              className="chip !py-2 text-xs"
            >
              تحميل المتجر
            </a>
            <button
              type="button"
              onClick={() => setShowBrowserBanner(false)}
              aria-label="إغلاق"
              className="grid h-8 w-8 place-items-center rounded-lg text-mute hover:bg-panel"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      <header className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-4">
          <button
            type="button"
            onClick={() => openZoom('icon')}
            aria-label="تكبير أيقونة التطبيق"
            className="shrink-0 transition hover:scale-105"
          >
            <Icon app={app} size="h-24 w-24 text-4xl" />
          </button>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold">
              <bdi>{app.name}</bdi>
            </h1>
            <p className="text-em">
              <bdi>{app.developer}</bdi>
            </p>
            <p className="mt-2 flex flex-wrap gap-3 text-sm text-mute">
              {app.verified && (
                <span className="flex items-center gap-1">
                  <ShieldCheck size={16} className="text-em" />
                  آمن ومراجَع
                </span>
              )}
              <span>
                الإصدار <N>{app.version}</N>
              </span>
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={shareApp}
            aria-label="مشاركة التطبيق"
            title="مشاركة التطبيق"
            className="grid h-11 w-11 place-items-center rounded-full border border-line bg-panel text-mute transition hover:border-em/40 hover:text-em"
          >
            <Share2 size={18} />
          </button>
          <FavButton slug={app.slug} className="h-11 w-11" />
        </div>
      </header>

      <dl className="box grid grid-cols-4 divide-x divide-x-reverse divide-line py-4 text-center">
        {[
          ['متوسط التقييم', r.total ? `${r.avg} ★` : 'جديد'],
          ['التنزيلات', num(app.downloads + dl)],
          ['الحجم', app.size],
          ['الحالة', app.type === 'free' ? 'مجاني' : app.type === 'web' ? 'أونلاين' : 'بكود تفعيل'],
        ].map(([k, v]) => (
          <div key={k} className="px-1">
            <dd className="text-sm font-bold sm:text-lg">
              <bdi className="font-num">{v}</bdi>
            </dd>
            <dt className="text-[11px] text-mute sm:text-xs">{k}</dt>
          </div>
        ))}
      </dl>

      <div>
        <div className="flex flex-wrap gap-3">
          {app.type === 'free' ? (
            renderApkButton()
          ) : app.type === 'web' ? (
            <a
              className="btn w-full sm:w-auto"
              target="_blank"
              rel="noreferrer"
              href={app.apkUrl || '#'}
            >
              <ExternalLink size={18} />
              افتح التطبيق الآن
            </a>
          ) : (
            <>
              {app.apkUrl && renderApkButton()}
              <a
                className={`${app.apkUrl
                  ? 'chip chip-on inline-flex items-center justify-center gap-2 !px-5 !py-3'
                  : 'btn'
                  } w-full sm:w-auto`}
                target="_blank"
                rel="noreferrer"
                href={wa(STORE_WA, `مرحبًا، أريد كود تفعيل تطبيق ${app.name}`)}
              >
                <MessageCircle size={18} />
                اطلب كود التفعيل على واتساب
              </a>
            </>
          )}
        </div>
        {(app.type === 'free' || (app.type === 'code' && app.apkUrl)) && hasUpdate && (
          <p className="mt-2 text-xs text-em">
            أنت على إصدار {downloadedVer} — الإصدار الجديد {app.version} متاح الآن!
          </p>
        )}
        {note && (
          <p role="status" className="mt-2 text-sm text-cy">
            {note}
          </p>
        )}
      </div>

      <p className="max-w-prose leading-8 opacity-90">{app.description}</p>

      <section>
        <h2 className="h2">الفيديو ولقطات الشاشة</h2>
        <div className="flex gap-3 overflow-x-auto pb-2">
          {hasVideo && (
            <button
              onClick={openVideo}
              aria-label={`تشغيل فيديو: ${app.video.title || app.name}`}
              className="group relative aspect-[9/16] w-40 shrink-0 overflow-hidden rounded-xl border border-em/40 bg-panel"
            >
              {videoThumb ? (
                <img
                  src={videoThumb}
                  alt={app.video.title || 'فيديو التطبيق'}
                  className="h-full w-full object-cover opacity-75 transition group-hover:scale-105 group-hover:opacity-90"
                />
              ) : (
                <div className="h-full w-full bg-panel" />
              )}
              <span className="absolute inset-0 grid place-items-center bg-black/35">
                <span className="grid h-14 w-14 place-items-center rounded-full bg-em text-white shadow-lg transition group-hover:scale-110">
                  <Play size={26} className="ms-0.5 fill-current" />
                </span>
              </span>
              <span className="absolute inset-x-2 bottom-2 rounded-md bg-black/70 px-2 py-1 text-[11px] font-medium text-white">
                فيديو تعريفي
              </span>
            </button>
          )}
          {shots.map((s, idx) => (
            <button
              key={s.title}
              onClick={() => openZoom(idx)}
              aria-label={`تكبير: ${s.title}`}
              className="shrink-0 transition hover:opacity-90"
            >
              <Shot s={s} color={app.color} />
            </button>
          ))}
        </div>
      </section>

      {videoOpen && hasVideo && <VideoModal video={app.video} onClose={closeModal} />}

      {zoomIdx !== null && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={closeModal}
          onTouchStart={(e) => setTouchStart({ x: e.touches[0].clientX, y: e.touches[0].clientY })}
          onTouchEnd={(e) => {
            if (!touchStart) return;
            const dx = e.changedTouches[0].clientX - touchStart.x;
            const dy = e.changedTouches[0].clientY - touchStart.y;
            setTouchStart(null);
            if (dy < -70 && Math.abs(dy) > Math.abs(dx)) return closeModal();
            if (typeof zoomIdx === 'number' && Math.abs(dx) > 50) {
              dx > 0 ? prevShot() : nextShot();
            }
          }}
          className="fixed inset-0 z-50 grid place-items-center bg-black/90 p-4"
        >
          <button
            autoFocus
            onClick={(e) => {
              e.stopPropagation();
              closeModal();
            }}
            aria-label="إغلاق"
            className="absolute end-4 top-6 grid h-10 w-10 place-items-center rounded-full bg-slate-800 text-white"
          >
            <X />
          </button>

          {zoomIdx === 'icon' ? (
            <div
              onClick={(e) => e.stopPropagation()}
              className="h-64 w-64 overflow-hidden rounded-[22%] border border-white/15 sm:h-80 sm:w-80"
            >
              <Icon app={app} size="h-full w-full text-6xl" />
            </div>
          ) : (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  prevShot();
                }}
                aria-label="الصورة السابقة"
                className="absolute start-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-slate-800/90 text-white"
              >
                <ChevronRight />
              </button>
              <div onClick={(e) => e.stopPropagation()}>
                <Shot s={shots[zoomIdx]} color={app.color} big />
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  nextShot();
                }}
                aria-label="الصورة التالية"
                className="absolute end-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-slate-800/90 text-white"
              >
                <ChevronLeft />
              </button>
              <p className="absolute bottom-5 rounded-full bg-slate-800/90 px-3 py-1 font-num text-xs text-white">
                {zoomIdx + 1} / {shots.length}
              </p>
            </>
          )}
        </div>
      )}

      {(app.changelog || []).length > 0 && (
        <section>
          <h2 className="h2">سجل التغييرات</h2>
          {app.changelog.map((c) => (
            <div key={c.v} className="border-t border-line py-3">
              <p>
                <N>{c.v}</N>
                <span className="ms-3 text-xs text-mute">
                  <N>{c.date}</N>
                </span>
              </p>
              <ul className="mt-1 list-inside list-disc text-sm text-mute">
                {c.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      <section className="box p-5">
        <h2 className="h2">المطوّر</h2>
        <p>
          <bdi>{app.developer}</bdi>
        </p>
        <div className="mt-3 flex flex-wrap gap-4 text-sm">
          {app.contact && (
            <a href={app.contact} target="_blank" rel="noreferrer" className="text-cy">
              تواصل مع المطوّر
            </a>
          )}
          <a
            href={wa(STORE_WA, `إبلاغ عن مشكلة في تطبيق ${app.name} (إصدار ${app.version}): `)}
            target="_blank"
            rel="noreferrer"
            className="text-mute underline"
          >
            إبلاغ عن مشكلة
          </a>
        </div>
      </section>

      <section>
        <h2 className="h2">التقييمات والمراجعات</h2>
        <div className="box mb-4 flex gap-6 p-5">
          <div className="text-center">
            <b className="font-num text-5xl">{r.total ? r.avg : '—'}</b>
            <p className="text-xs text-mute">
              <N>{r.total}</N> تقييم
            </p>
          </div>
          <div className="flex-1 space-y-1.5">
            {r.dist.map((n, i) => (
              <div key={i} className="flex items-center gap-2 text-xs">
                <N>{5 - i}</N>
                <div className="h-2 flex-1 rounded bg-panel">
                  <div
                    className="h-2 rounded bg-em"
                    style={{ width: `${r.total ? (n / r.total) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {showForm ? (
          <form onSubmit={submit} className="box mb-4 space-y-3 p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    type="button"
                    key={n}
                    aria-label={`${n} نجوم`}
                    aria-pressed={stars === n}
                    onClick={() => setStars(n)}
                  >
                    <Star size={28} className={n <= stars ? 'fill-em text-em' : 'text-mute'} />
                  </button>
                ))}
              </div>
              {savedName && <span className="text-xs text-mute">اسمك محفوظ: {savedName}</span>}
            </div>
            <input
              className="field"
              placeholder="اسمك (اختياري — هيتحفظ تلقائياً)"
              maxLength={40}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <textarea
              className="field"
              maxLength={500}
              placeholder="رأيك في التطبيق (اختياري)"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              <button disabled={saving} className="btn disabled:opacity-60">
                {saving ? 'جاري الحفظ...' : editingId !== null ? 'حفظ التعديل' : 'انشر التقييم'}
              </button>
              {editingId !== null && (
                <button type="button" onClick={() => resetForm(true)} className="chip">
                  إلغاء
                </button>
              )}
            </div>
          </form>
        ) : (
          <div className="box mb-4 flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <span>
              تقييمك لهذا التطبيق: <strong className="text-em">{'★'.repeat(myReview.stars)}</strong>{' '}
              — تقدر تعدّله أو تحذفه (تعليق واحد لكل تطبيق).
            </span>
            <div className="flex gap-2">
              <button onClick={() => startEdit(myReview)} className="chip flex items-center gap-1 text-xs text-cy">
                <Pencil size={13} />
                تعديل تقييمك
              </button>
              <button onClick={() => handleDelete(myReview)} className="chip flex items-center gap-1 text-xs text-rose-400">
                <Trash2 size={13} />
                حذف
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <p className="box p-6 text-center text-sm text-mute">جاري تحميل التقييمات...</p>
        ) : allReviews.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {allReviews.map((v, i) => {
              const isMine = Boolean(v.isRemote && v.id && tokens[v.id]);
              return (
                <article key={v.id || i} className="box min-w-0 break-words p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold">{v.name}</p>
                      <p className="text-em" aria-label={`${v.stars} من 5`}>
                        {'★'.repeat(v.stars)}
                      </p>
                    </div>
                    {isMine && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(v)}
                          aria-label="تعديل التعليق"
                          className="inline-flex items-center gap-1 text-xs text-cy hover:underline"
                        >
                          <Pencil size={13} />
                          تعديل
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(v)}
                          aria-label="حذف التعليق"
                          className="inline-flex items-center gap-1 text-xs text-rose-400 hover:underline"
                        >
                          <Trash2 size={13} />
                          حذف
                        </button>
                      </div>
                    )}
                  </div>
                  {v.text && <p className="mt-1 text-sm text-mute">{v.text}</p>}
                </article>
              );
            })}
          </div>
        ) : (
          <p className="box p-6 text-center text-sm text-mute">
            لا توجد تقييمات بعد — كن أول من يقيّم التطبيق!
          </p>
        )}
      </section>
    </div>
  );
}