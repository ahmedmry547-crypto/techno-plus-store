import { useEffect, useState } from 'react';
import {
    LogOut,
    Plus,
    Check,
    X,
    Pencil,
    Trash2,
    ExternalLink,
    MessageCircle,
    Shield,
} from 'lucide-react';
import { categories, STORE_WA } from '../data/mockApps';
import { wa } from '../lib/store';
import {
    supabase,
    adminFetchApps,
    adminSaveApp,
    adminDeleteApp,
    adminFetchSubmissions,
    adminUpdateSubmission,
    adminDeleteSubmission,
} from '../lib/supabase';

const cleanSlug = (value) =>
    String(value || '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');

const emptyApp = {
    slug: '',
    name: '',
    developer: '',
    category: categories[0] || 'أدوات',
    version: '1.0',
    size: '',
    type: 'free',
    summary: '',
    description: '',
    icon: '',
    color: '#10b981',
    apk_url: '',
    package_name: '',
    contact: '',
    video_url: '',
    video_poster: '',
    video_title: '',
    screenshotsText: '',
    published: true,
    updated: false,
};

const extractWaNumber = (url = '') => {
    const digits = String(url).replace(/\D/g, '');
    if (!digits) return STORE_WA;
    if (digits.startsWith('01') && digits.length === 11) return `2${digits}`;
    return digits;
};

const isDirectWarn = (url = '', type = 'free') => {
    if (!url || type === 'web') return '';
    if (url.includes('drive.google.com')) {
        return 'تنبيه: رابط Google Drive لا يحمّل مباشرة — ارفع الـ APK على GitHub Releases وحط رابط /releases/download/.';
    }
    if (url.includes('github.com') && url.includes('/releases/tag/')) {
        return 'تنبيه: ده رابط صفحة الإصدار مش رابط التحميل المباشر — انسخ الرابط اللي فيه /releases/download/.';
    }
    return '';
};

const subStatusMeta = (s) => {
    const status = s.status || 'pending';
    if (s.request_type === 'delete' && status === 'pending') {
        return { label: 'طلب حذف', badge: 'bg-rose-500/20 text-rose-400 border border-rose-500/40' };
    }
    if (s.request_type === 'edit' && status === 'pending') {
        return { label: 'طلب تعديل', badge: 'bg-amber-500/20 text-amber-400 border border-amber-500/40' };
    }
    if (status === 'approved') {
        return { label: 'تمت الموافقة', badge: 'bg-em/15 text-em' };
    }
    if (status === 'rejected') {
        return { label: 'مرفوض', badge: 'bg-rose-500/15 text-rose-400' };
    }
    return { label: 'جاري المراجعة', badge: 'bg-amber-500/15 text-amber-400' };
};

export default function Admin() {
    const [session, setSession] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [authErr, setAuthErr] = useState('');

    const [tab, setTab] = useState('submissions'); // submissions | apps | form
    const [subs, setSubs] = useState([]);
    const [appsList, setAppsList] = useState([]);
    const [form, setForm] = useState(emptyApp);
    const [activeSubId, setActiveSubId] = useState(null);
    const [note, setNote] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!supabase) {
            setAuthLoading(false);
            return;
        }
        supabase.auth.getSession().then(({ data }) => {
            setSession(data?.session || null);
            setAuthLoading(false);
        });
        const { data: listener } = supabase.auth.onAuthStateChange((_ev, sess) => {
            setSession(sess);
        });
        return () => listener.subscription.unsubscribe();
    }, []);

    const loadAll = async () => {
        const [s, a] = await Promise.all([adminFetchSubmissions(), adminFetchApps()]);
        setSubs(s);
        setAppsList(a);
    };

    useEffect(() => {
        if (session) loadAll();
    }, [session]);

    const login = async (e) => {
        e.preventDefault();
        setAuthErr('');
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) setAuthErr('بيانات الدخول غير صحيحة.');
    };

    const logout = () => supabase?.auth.signOut();

    const startFromSub = (sub) => {
        const existingApp = appsList.find(
            (a) => a.name === sub.app_name || a.slug === cleanSlug(sub.app_name)
        );
        const guessed =
            existingApp?.slug ||
            cleanSlug(sub.app_name) ||
            `app-${String(sub.id).slice(0, 6)}`;
        const shotsVal =
            sub.shots_url && !sub.shots_url.includes('drive.google.com')
                ? sub.shots_url
                : '';

        setActiveSubId(sub.id);
        setForm({
            ...emptyApp,
            slug: guessed,
            name: sub.app_name || '',
            developer: sub.developer || '',
            category: sub.category || categories[0] || 'أدوات',
            version: sub.version || '1.0',
            size: sub.size || '',
            type: sub.app_type === 'code' ? 'code' : sub.app_type === 'web' ? 'web' : 'free',
            summary: existingApp?.summary || (sub.description || '').slice(0, 80),
            description: sub.description || '',
            icon: sub.icon_url || existingApp?.icon || '',
            apk_url: sub.apk_url || '',
            package_name: existingApp?.package_name || '',
            contact: sub.contact_url || '',
            video_url: sub.video_url || '',
            screenshotsText: shotsVal,
        });
        setNote('راجع الروابط وعدّلها (ارفع APK/الفيديو على GitHub Releases) ثم اضغط نشر.');
        setTab('form');
    };

    const startEditApp = (a) => {
        setActiveSubId(null);
        const shots = Array.isArray(a.screenshots)
            ? a.screenshots.map((s) => (typeof s === 'string' ? s : s.src)).filter(Boolean)
            : [];
        setForm({
            ...emptyApp,
            ...a,
            icon: a.icon || '',
            apk_url: a.apk_url || '',
            package_name: a.package_name || '',
            contact: a.contact || '',
            video_url: a.video_url || '',
            video_poster: a.video_poster || '',
            video_title: a.video_title || '',
            screenshotsText: shots.join('\n'),
        });
        setNote('');
        setTab('form');
    };

    const saveApp = async (e) => {
        e.preventDefault();
        const slug = cleanSlug(form.slug);
        if (!slug) return setNote('اكتب slug بالإنجليزي بدون مسافات (مثال: my-app).');
        if (!form.name.trim()) return setNote('اسم التطبيق مطلوب.');

        setBusy(true);
        setNote('');

        const screenshots = form.screenshotsText
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean)
            .map((src, i) => ({ title: `لقطة ${i + 1}`, src }));

        const { error } = await adminSaveApp({
            slug,
            name: form.name.trim(),
            developer: form.developer.trim() || 'مطور مستقل',
            category: form.category,
            version: form.version.trim() || '1.0',
            size: form.size.trim() || '—',
            type: form.type,
            summary: form.summary.trim(),
            description: form.description.trim(),
            icon: form.icon.trim() || null,
            color: form.color || '#10b981',
            apk_url: form.apk_url.trim() || null,
            package_name: form.package_name.trim() || null,
            contact: form.contact.trim() || null,
            video_url: form.video_url.trim() || null,
            video_poster: form.video_poster.trim() || null,
            video_title: form.video_title.trim() || null,
            screenshots,
            published: Boolean(form.published),
            updated: Boolean(form.updated),
        });

        if (error) {
            setBusy(false);
            return setNote(`خطأ في الحفظ: ${error.message}`);
        }

        if (activeSubId) {
            await adminUpdateSubmission(activeSubId, {
                status: 'approved',
                request_type: 'new',
                admin_note: null,
            });
            setActiveSubId(null);
        }

        await loadAll();
        setBusy(false);
        setForm(emptyApp);
        setNote('تم حفظ ونشر التطبيق بنجاح!');
        setTab('apps');
    };

    const rejectSub = async (sub) => {
        const reason = prompt('ملاحظة للمطوّر (اختياري — هتظهر له تحت حالة الطلب):', '') ?? '';
        await adminUpdateSubmission(sub.id, {
            status: 'rejected',
            admin_note: reason.trim() || null,
        });
        loadAll();
    };

    const approveDeleteSub = async (sub) => {
        if (!confirm(`الموافقة على حذف "${sub.app_name}" نهائيًا من المتجر ومن الطلبات؟`)) return;
        const matched = appsList.find(
            (a) => a.name === sub.app_name || a.slug === cleanSlug(sub.app_name)
        );
        if (matched) {
            await adminDeleteApp(matched.slug);
        }
        await adminDeleteSubmission(sub.id);
        setNote(`تم حذف «${sub.app_name}» بناءً على طلب المطوّر.`);
        loadAll();
    };

    const cancelDeleteRequest = async (sub) => {
        await adminUpdateSubmission(sub.id, {
            status: 'approved',
            request_type: 'new',
            delete_reason: null,
            admin_note: 'تم رفض طلب الحذف والإبقاء على التطبيق.',
        });
        loadAll();
    };

    const deleteSub = async (sub) => {
        if (!confirm(`حذف طلب "${sub.app_name}"؟`)) return;
        await adminDeleteSubmission(sub.id);
        loadAll();
    };

    const deleteApp = async (app) => {
        if (!confirm(`حذف تطبيق "${app.name}" من المتجر؟`)) return;
        await adminDeleteApp(app.slug);
        loadAll();
    };

    if (authLoading) return <p className="p-8 text-center text-mute">جاري التحقق...</p>;

    if (!session) {
        return (
            <div className="mx-auto max-w-sm py-10">
                <form onSubmit={login} className="box space-y-4 p-6">
                    <div className="flex items-center gap-2 text-em">
                        <Shield size={22} />
                        <h1 className="text-xl font-bold">لوحة تحكم الأدمن</h1>
                    </div>
                    <input
                        className="field"
                        type="email"
                        dir="ltr"
                        required
                        placeholder="البريد الإلكتروني"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                    <input
                        className="field"
                        type="password"
                        dir="ltr"
                        required
                        placeholder="كلمة المرور"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                    {authErr && <p className="text-sm text-rose-400">{authErr}</p>}
                    <button className="btn w-full justify-center">دخول</button>
                </form>
            </div>
        );
    }

    const apkWarn = isDirectWarn(form.apk_url, form.type);
    const pendingCount = subs.filter((s) => (s.status || 'pending') === 'pending').length;

    return (
        <div className="mx-auto max-w-4xl space-y-5">
            <header className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold">لوحة الأدمن</h1>
                    <p className="text-xs text-mute" dir="ltr">{session.user.email}</p>
                </div>
                <button onClick={logout} className="chip flex items-center gap-1.5">
                    <LogOut size={15} />
                    خروج
                </button>
            </header>

            <div className="flex flex-wrap gap-2">
                <button
                    onClick={() => setTab('submissions')}
                    className={`chip ${tab === 'submissions' ? 'chip-on' : ''}`}
                >
                    الطلبات ({pendingCount} جديدة)
                </button>
                <button
                    onClick={() => setTab('apps')}
                    className={`chip ${tab === 'apps' ? 'chip-on' : ''}`}
                >
                    التطبيقات المنشورة ({appsList.length})
                </button>
                <button
                    onClick={() => {
                        setActiveSubId(null);
                        setForm(emptyApp);
                        setNote('');
                        setTab('form');
                    }}
                    className={`chip flex items-center gap-1 ${tab === 'form' ? 'chip-on' : ''}`}
                >
                    <Plus size={15} />
                    إضافة تطبيق
                </button>
            </div>

            {note && <p className="rounded-xl border border-cy/40 bg-cy/10 p-3 text-sm text-cy">{note}</p>}

            {tab === 'submissions' && (
                <div className="space-y-3">
                    {subs.length === 0 ? (
                        <p className="box p-8 text-center text-sm text-mute">لا توجد طلبات حتى الآن.</p>
                    ) : (
                        subs.map((s) => {
                            const status = s.status || 'pending';
                            const isDeleteReq = s.request_type === 'delete' && status === 'pending';
                            const meta = subStatusMeta(s);
                            const waTarget = extractWaNumber(s.contact_url);

                            return (
                                <article
                                    key={s.id}
                                    className={`box space-y-3 p-4 ${isDeleteReq ? 'border-rose-500/40' : ''}`}
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div>
                                            <h3 className="font-bold">{s.app_name}</h3>
                                            <p className="text-xs text-mute">
                                                {s.developer} • {s.category} • إصدار {s.version} • {s.size}
                                            </p>
                                        </div>
                                        <span className={`rounded-md px-2 py-0.5 text-xs ${meta.badge}`}>
                                            {meta.label}
                                        </span>
                                    </div>

                                    {isDeleteReq && (
                                        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
                                            <strong>سبب طلب الحذف:</strong> {s.delete_reason || 'لم يُكتب سبب.'}
                                        </div>
                                    )}

                                    <p className="text-sm text-mute">{s.description}</p>

                                    <div className="flex flex-wrap gap-3 text-xs">
                                        {s.apk_url && (
                                            <a href={s.apk_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-cy underline">
                                                ملف APK / Drive <ExternalLink size={12} />
                                            </a>
                                        )}
                                        {s.icon_url && (
                                            <a href={s.icon_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-cy underline">
                                                الأيقونة <ExternalLink size={12} />
                                            </a>
                                        )}
                                        {s.shots_url && (
                                            <a href={s.shots_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-cy underline">
                                                لقطات الشاشة <ExternalLink size={12} />
                                            </a>
                                        )}
                                        {s.video_url && (
                                            <a href={s.video_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-cy underline">
                                                الفيديو <ExternalLink size={12} />
                                            </a>
                                        )}
                                        {s.contact_url && (
                                            <a href={s.contact_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-mute underline">
                                                رابط التواصل <ExternalLink size={12} />
                                            </a>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap gap-2 pt-1">
                                        {isDeleteReq ? (
                                            <>
                                                <button
                                                    onClick={() => approveDeleteSub(s)}
                                                    className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-medium text-white"
                                                >
                                                    <Trash2 size={14} />
                                                    الموافقة على الحذف النهائي
                                                </button>
                                                <button
                                                    onClick={() => cancelDeleteRequest(s)}
                                                    className="chip flex items-center gap-1 text-xs"
                                                >
                                                    <X size={13} />
                                                    رفض طلب الحذف والإبقاء عليه
                                                </button>
                                            </>
                                        ) : (
                                            <>
                                                <button onClick={() => startFromSub(s)} className="btn py-1.5 text-xs">
                                                    <Check size={14} />
                                                    {s.request_type === 'edit' ? 'مراجعة التعديل ونشره' : 'مراجعة ونشر'}
                                                </button>
                                                <a
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    href={wa(waTarget, `أهلاً بيك! تمت الموافقة على تطبيق ${s.app_name} ونشره في متجر تكنو بلس 🎉`)}
                                                    className="chip flex items-center gap-1 text-xs"
                                                >
                                                    <MessageCircle size={13} />
                                                    إبلاغ بالموافقة
                                                </a>
                                                {status !== 'rejected' && (
                                                    <button onClick={() => rejectSub(s)} className="chip flex items-center gap-1 text-xs text-rose-400">
                                                        <X size={13} />
                                                        رفض
                                                    </button>
                                                )}
                                                <button onClick={() => deleteSub(s)} className="chip flex items-center gap-1 text-xs text-mute">
                                                    <Trash2 size={13} />
                                                    حذف
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </article>
                            );
                        })
                    )}
                </div>
            )}

            {tab === 'apps' && (
                <div className="space-y-3">
                    {appsList.length === 0 ? (
                        <p className="box p-8 text-center text-sm text-mute">
                            مفيش تطبيقات مضافة من الأدمن بعد. اضغط «إضافة تطبيق» للبدء.
                        </p>
                    ) : (
                        appsList.map((a) => (
                            <article key={a.slug} className="box flex flex-wrap items-center justify-between gap-3 p-4">
                                <div className="flex items-center gap-3">
                                    {a.icon ? (
                                        <img src={a.icon} alt="" className="h-12 w-12 rounded-xl border border-line object-cover" />
                                    ) : (
                                        <div className="grid h-12 w-12 place-items-center rounded-xl text-sm font-bold" style={{ background: a.color }}>
                                            {a.name.slice(0, 1)}
                                        </div>
                                    )}
                                    <div>
                                        <h3 className="font-bold">
                                            {a.name}{' '}
                                            {!a.published && <span className="text-xs text-rose-400">(مخفي)</span>}
                                        </h3>
                                        <p className="text-xs text-mute">
                                            <bdi dir="ltr">{a.slug}</bdi> • إصدار {a.version} • {a.size}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <button onClick={() => startEditApp(a)} className="chip flex items-center gap-1 text-xs">
                                        <Pencil size={13} />
                                        تعديل
                                    </button>
                                    <button onClick={() => deleteApp(a)} className="chip flex items-center gap-1 text-xs text-rose-400">
                                        <Trash2 size={13} />
                                        حذف
                                    </button>
                                </div>
                            </article>
                        ))
                    )}
                </div>
            )}

            {tab === 'form' && (
                <form onSubmit={saveApp} className="box grid gap-4 p-5 sm:grid-cols-2">
                    <label className="text-sm">
                        <span className="mb-1 block">اسم التطبيق *</span>
                        <input
                            className="field"
                            required
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                        />
                    </label>
                    <label className="text-sm">
                        <span className="mb-1 block">الرابط الإنجليزي (slug بدون مسافات) *</span>
                        <input
                            className="field"
                            dir="ltr"
                            required
                            placeholder="study-quest"
                            value={form.slug}
                            onChange={(e) => setForm({ ...form, slug: cleanSlug(e.target.value) })}
                        />
                    </label>
                    <label className="text-sm">
                        <span className="mb-1 block">المطوّر</span>
                        <input
                            className="field"
                            value={form.developer}
                            onChange={(e) => setForm({ ...form, developer: e.target.value })}
                        />
                    </label>
                    <label className="text-sm">
                        <span className="mb-1 block">التصنيف</span>
                        <select
                            className="field"
                            value={form.category}
                            onChange={(e) => setForm({ ...form, category: e.target.value })}
                        >
                            {categories.map((c) => (
                                <option key={c}>{c}</option>
                            ))}
                        </select>
                    </label>
                    <label className="text-sm">
                        <span className="mb-1 block">الإصدار</span>
                        <input
                            className="field"
                            dir="ltr"
                            value={form.version}
                            onChange={(e) => setForm({ ...form, version: e.target.value })}
                        />
                    </label>
                    <label className="text-sm">
                        <span className="mb-1 block">الحجم (مثال: 25 MB)</span>
                        <input
                            className="field"
                            dir="ltr"
                            value={form.size}
                            onChange={(e) => setForm({ ...form, size: e.target.value })}
                        />
                    </label>
                    <label className="text-sm">
                        <span className="mb-1 block">النوع</span>
                        <select
                            className="field"
                            value={form.type}
                            onChange={(e) => setForm({ ...form, type: e.target.value })}
                        >
                            <option value="free">مجاني (APK مباشر)</option>
                            <option value="code">بكود تفعيل (واتساب)</option>
                            <option value="web">تطبيق أونلاين (رابط ويب)</option>
                            <option value="upcoming">قريباً</option>
                        </select>
                    </label>
                    <label className="text-sm">
                        <span className="mb-1 block">لون افتراضي للأيقونة</span>
                        <input
                            className="field h-10"
                            type="color"
                            value={form.color}
                            onChange={(e) => setForm({ ...form, color: e.target.value })}
                        />
                    </label>
                    <label className="text-sm sm:col-span-2">
                        <span className="mb-1 block">ملخص قصير للكارت</span>
                        <input
                            className="field"
                            maxLength={100}
                            value={form.summary}
                            onChange={(e) => setForm({ ...form, summary: e.target.value })}
                        />
                    </label>
                    <label className="text-sm sm:col-span-2">
                        <span className="mb-1 block">الوصف الكامل</span>
                        <textarea
                            className="field"
                            rows={3}
                            value={form.description}
                            onChange={(e) => setForm({ ...form, description: e.target.value })}
                        />
                    </label>
                    <label className="text-sm sm:col-span-2">
                        <span className="mb-1 block">
                            {form.type === 'web'
                                ? 'رابط التطبيق الأونلاين (Web App URL)'
                                : 'رابط ملف APK المباشر (GitHub Releases)'}
                        </span>
                        <input
                            className="field"
                            dir="ltr"
                            type="url"
                            placeholder={
                                form.type === 'web'
                                    ? 'https://example.vercel.app'
                                    : 'https://github.com/.../releases/download/v1.0/app.apk'
                            }
                            value={form.apk_url}
                            onChange={(e) => setForm({ ...form, apk_url: e.target.value })}
                        />
                        {apkWarn && <span className="mt-1 block text-xs text-amber-400">{apkWarn}</span>}
                    </label>
                    {form.type !== 'web' && (
                        <label className="text-sm sm:col-span-2">
                            <span className="mb-1 block">
                                اسم الحزمة للأندرويد (package_name — اختياري لـ «فتح/تحديث» وإشعارات التطبيق)
                            </span>
                            <input
                                className="field"
                                dir="ltr"
                                type="text"
                                placeholder="com.example.myapp"
                                value={form.package_name || ''}
                                onChange={(e) => setForm({ ...form, package_name: e.target.value.trim() })}
                            />
                        </label>
                    )}
                    <label className="text-sm sm:col-span-2">
                        <span className="mb-1 block">رابط أو مسار أيقونة التطبيق</span>
                        <input
                            className="field"
                            dir="ltr"
                            type="text"
                            placeholder="https://... أو /apps/studyquest/icon.jpg"
                            value={form.icon}
                            onChange={(e) => setForm({ ...form, icon: e.target.value })}
                        />
                    </label>
                    <label className="text-sm sm:col-span-2">
                        <span className="mb-1 block">روابط لقطات الشاشة (كل رابط في سطر منفصل)</span>
                        <textarea
                            className="field"
                            dir="ltr"
                            rows={4}
                            placeholder="/apps/studyquest/01_levels.jpg أو https://.../01.jpg"
                            value={form.screenshotsText}
                            onChange={(e) => setForm({ ...form, screenshotsText: e.target.value })}
                        />
                    </label>
                    <label className="text-sm sm:col-span-2">
                        <span className="mb-1 block">رابط الفيديو التعريفي (.mp4 مباشر من GitHub Releases أو Cloudinary)</span>
                        <input
                            className="field"
                            dir="ltr"
                            type="url"
                            placeholder="https://github.com/.../releases/download/v1.0/promo.mp4"
                            value={form.video_url}
                            onChange={(e) => setForm({ ...form, video_url: e.target.value })}
                        />
                    </label>
                    <label className="text-sm sm:col-span-2">
                        <span className="mb-1 block">رابط التواصل مع المطوّر</span>
                        <input
                            className="field"
                            dir="ltr"
                            type="url"
                            value={form.contact}
                            onChange={(e) => setForm({ ...form, contact: e.target.value })}
                        />
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                        <input
                            type="checkbox"
                            checked={form.published}
                            onChange={(e) => setForm({ ...form, published: e.target.checked })}
                        />
                        منشور في المتجر
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                        <input
                            type="checkbox"
                            checked={form.updated}
                            onChange={(e) => setForm({ ...form, updated: e.target.checked })}
                        />
                        إظهار شارة «محدّث»
                    </label>
                    <button disabled={busy} className="btn sm:col-span-2 disabled:opacity-60">
                        {busy ? 'جاري الحفظ...' : 'حفظ ونشر التطبيق'}
                    </button>
                </form>
            )}
        </div>
    );
}