import { useEffect, useState } from 'react';
import { FileText, Copy, Check, Pencil, Trash2, KeyRound, X } from 'lucide-react';
import { categories, STORE_WA } from '../data/mockApps';
import { wa } from '../lib/store';
import {
  createSubmission,
  fetchMySubmissions,
  updateMySubmission,
  requestDeleteSubmission,
} from '../lib/supabase';

const TOKEN_KEY = 'tp_dev_token';

const makeToken = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? `tp-${crypto.randomUUID().slice(0, 12)}`
    : `tp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const getOrCreateToken = () => {
  try {
    let t = localStorage.getItem(TOKEN_KEY);
    if (!t) {
      t = makeToken();
      localStorage.setItem(TOKEN_KEY, t);
    }
    return t;
  } catch {
    return makeToken();
  }
};

const emptyForm = {
  app: '',
  dev: '',
  cat: categories[0] || 'أدوات',
  app_type: 'free',
  version: '',
  size: '',
  desc: '',
  contact: '',
  apk: '',
  icon: '',
  shots: '',
  video: '',
};

const fields = [
  ['app', 'اسم التطبيق', 'text', true],
  ['dev', 'اسم المطوّر', 'text', true],
  ['cat', 'التصنيف', 'select', true],
  ['app_type', 'نوع التطبيق', 'type', true],
  ['version', 'الإصدار (مطابق للـ APK)', 'text', true],
  ['size', 'حجم الملف (مثال: 25 MB)', 'text', true],
  ['desc', 'وصف التطبيق', 'textarea', true],
  ['contact', 'رابط التواصل (واتساب أو رابط مباشر)', 'url', true],
  ['apk', 'رابط APK أو رابط مجلد Google Drive كامل', 'url', true],
  ['icon', 'رابط الأيقونة (اختياري لو جوه مجلد Drive)', 'url', false],
  ['shots', 'رابط لقطات الشاشة (مجلد Drive أو رابط في كل سطر)', 'shots', false],
  ['video', 'رابط فيديو تعريفي (اختياري)', 'url', false],
];

const statusMeta = (item) => {
  if (item.request_type === 'delete' && item.status === 'pending') {
    return { label: 'طلب حذف قيد المراجعة', cls: 'bg-rose-500/15 text-rose-400 border-rose-500/30' };
  }
  if (item.request_type === 'edit' && item.status === 'pending') {
    return { label: 'طلب تعديل قيد المراجعة', cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30' };
  }
  if (item.status === 'approved') {
    return { label: 'تمت الموافقة', cls: 'bg-em/15 text-em border-em/30' };
  }
  if (item.status === 'rejected') {
    return { label: 'مرفوض', cls: 'bg-rose-500/15 text-rose-400 border-rose-500/30' };
  }
  return { label: 'قيد المراجعة', cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30' };
};

export default function Submit() {
  const [token, setToken] = useState(getOrCreateToken);
  const [tokenInput, setTokenInput] = useState('');
  const [showTokenRestore, setShowTokenRestore] = useState(false);
  const [copied, setCopied] = useState(false);

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [myApps, setMyApps] = useState([]);
  const [loadingMy, setLoadingMy] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteReason, setDeleteReason] = useState('');
  const [deleting, setDeleting] = useState(false);

  const [data, setData] = useState(null);
  const [ready, setReady] = useState(false);
  const [readyMode, setReadyMode] = useState('new');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadMine = async (activeToken = token) => {
    setLoadingMy(true);
    const { data: rows } = await fetchMySubmissions(activeToken);
    setMyApps(Array.isArray(rows) ? rows : []);
    setLoadingMy(false);
  };

  useEffect(() => {
    loadMine(token);
  }, [token]);

  const setVal = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const copyToken = async () => {
    try {
      await navigator.clipboard.writeText(token);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const applyToken = (e) => {
    e.preventDefault();
    const cleaned = tokenInput.trim();
    if (cleaned.length < 8) return;
    try {
      localStorage.setItem(TOKEN_KEY, cleaned);
    } catch {
      // ignore storage errors
    }
    setToken(cleaned);
    setTokenInput('');
    setShowTokenRestore(false);
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setReady(false);
    setError('');
    setForm({
      app: item.app_name || '',
      dev: item.developer || '',
      cat: item.category || categories[0] || 'أدوات',
      app_type: item.app_type || 'free',
      version: item.version || '',
      size: item.size || '',
      desc: item.description || '',
      contact: item.contact_url || '',
      apk: item.apk_url || '',
      icon: item.icon_url || '',
      shots: item.shots_url || '',
      video: item.video_url || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError('');
  };

  const send = async (e) => {
    e.preventDefault();
    if (saving) return;

    const payload = {
      app_name: form.app.trim(),
      developer: form.dev.trim(),
      category: form.cat,
      app_type: form.app_type,
      version: form.version.trim(),
      size: form.size.trim(),
      description: form.desc.trim(),
      contact_url: form.contact.trim(),
      apk_url: form.apk.trim(),
      icon_url: form.icon.trim() || null,
      shots_url: form.shots.trim() || null,
      video_url: form.video.trim() || null,
    };

    setSaving(true);
    setError('');

    const { error: dbError } = editingId
      ? await updateMySubmission(editingId, token, payload)
      : await createSubmission({ ...payload, edit_token: token, request_type: 'new' });

    setSaving(false);
    setData({ ...form });

    if (dbError) {
      setError('تعذر حفظ الطلب في قاعدة البيانات حالياً، يمكنك إرساله مباشرة على واتساب بالأسفل.');
      return;
    }

    setReadyMode(editingId ? 'edit' : 'new');
    setEditingId(null);
    setForm(emptyForm);
    setReady(true);
    loadMine(token);
  };

  const confirmDelete = async (e) => {
    e.preventDefault();
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    const { error: dbError } = await requestDeleteSubmission(
      deleteTarget.id,
      token,
      deleteReason.trim()
    );
    setDeleting(false);
    if (dbError) {
      setError('تعذر إرسال طلب الحذف حالياً.');
      return;
    }
    setDeleteTarget(null);
    setDeleteReason('');
    loadMine(token);
  };

  const linkWarn =
    form.apk.includes('github.com') && form.apk.includes('/releases/tag/')
      ? 'تنبيه: ده رابط صفحة الإصدار مش رابط التحميل المباشر — انسخ الرابط اللي فيه /releases/download/.'
      : '';

  const msg =
    data &&
    (readyMode === 'edit' ? 'طلب تعديل تطبيق\n' : 'طلب إضافة تطبيق\n') +
      fields
        .filter(([k]) => data[k])
        .map(([k, l]) => `${l}: ${data[k]}`)
        .join('\n');

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="h2 m-0">{editingId ? 'تعديل التطبيق' : 'أضف تطبيقك'}</h1>
        <a
          href="/docs/techno-plus-submit-guide.pdf"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-xl border border-em/40 bg-em/10 px-4 py-2 text-sm font-medium text-em hover:bg-em/20"
        >
          <FileText size={16} />
          طريقة إضافة تطبيق (PDF)
        </a>
      </div>

      <p className="rounded-xl border border-em/30 bg-em/5 p-4 text-sm leading-7">
        تقدر تبعت <strong>رابط مجلد Google Drive واحد</strong> فيه الـ APK والصور والفيديو (مفتوح لأي شخص لديه الرابط)، أو روابط مباشرة من <strong>GitHub Releases</strong>. بنراجع كل تطبيق ونوافق عليه يدويًا قبل النشر.
      </p>

      {ready && (
        <div role="status" className="box space-y-4 p-8 text-center">
          <h2 className="text-xl font-bold">
            {readyMode === 'edit' ? 'تم إرسال طلب التعديل بنجاح' : 'تم استلام طلبك بنجاح'}
          </h2>
          <p className="text-mute">
            {readyMode === 'edit'
              ? 'رجعت حالة التطبيق إلى «قيد المراجعة» لحين اعتماد التعديل.'
              : 'وصلتنا بيانات تطبيقك وحُفظت للمراجعة اليدوية قبل النشر.'}
          </p>
          <div className="mx-auto max-w-sm rounded-xl border border-line bg-panel p-3 text-xs">
            <span className="mb-1 block text-mute">كود التعديل الخاص بك (احتفظ به لو هتفتح من جهاز تاني):</span>
            <div className="flex items-center justify-between gap-2" dir="ltr">
              <code className="truncate font-mono text-sm">{token}</code>
              <button
                type="button"
                onClick={copyToken}
                className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-xs"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? 'تم النسخ' : 'نسخ'}
              </button>
            </div>
          </div>
          <a className="btn" href={wa(STORE_WA, msg)} target="_blank" rel="noreferrer">
            إرسال تنبيه سريع على واتساب (اختياري)
          </a>
          <button
            onClick={() => {
              setReady(false);
              setData(null);
            }}
            className="block w-full text-sm text-mute"
          >
            إضافة تطبيق آخر
          </button>
        </div>
      )}

      {error && (
        <div role="alert" className="space-y-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm">
          <p>{error}</p>
          {msg && (
            <a className="btn" href={wa(STORE_WA, msg)} target="_blank" rel="noreferrer">
              أرسل الطلب على واتساب
            </a>
          )}
        </div>
      )}

      {!ready && (
        <form onSubmit={send} className="box grid gap-4 p-5 sm:grid-cols-2">
          {editingId && (
            <div className="flex items-center justify-between rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm sm:col-span-2">
              <span>أنت تعدّل تطبيقًا حاليًا — عند الحفظ سيُعاد للمراجعة اليدوية.</span>
              <button type="button" onClick={cancelEdit} className="inline-flex items-center gap-1 text-xs underline">
                <X size={14} /> إلغاء
              </button>
            </div>
          )}

          {fields.map(([k, l, type, required]) => (
            <label
              key={k}
              className={`text-sm ${
                type === 'url' || type === 'textarea' || type === 'shots' ? 'sm:col-span-2' : ''
              }`}
            >
              <span className="mb-1 block">{l}</span>
              {type === 'select' ? (
                <select value={form[k]} onChange={(e) => setVal(k, e.target.value)} className="field">
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              ) : type === 'type' ? (
                <select value={form[k]} onChange={(e) => setVal(k, e.target.value)} className="field">
                  <option value="free">مجاني</option>
                  <option value="code">بكود تفعيل</option>
                  <option value="web">أونلاين (ويب)</option>
                </select>
              ) : type === 'textarea' ? (
                <textarea
                  value={form[k]}
                  onChange={(e) => setVal(k, e.target.value)}
                  required={required}
                  rows={4}
                  maxLength={800}
                  className="field"
                />
              ) : type === 'shots' ? (
                <textarea
                  value={form[k]}
                  onChange={(e) => setVal(k, e.target.value)}
                  dir="ltr"
                  rows={3}
                  placeholder="https://drive.google.com/... أو رابط كل صورة في سطر"
                  className="field"
                />
              ) : (
                <input
                  value={form[k]}
                  onChange={(e) => setVal(k, e.target.value)}
                  type={type}
                  dir={type === 'url' ? 'ltr' : 'auto'}
                  required={required}
                  className="field"
                />
              )}
              {k === 'apk' && linkWarn && (
                <span className="mt-1 block text-xs text-amber-400">{linkWarn}</span>
              )}
            </label>
          ))}

          <button disabled={saving} className="btn sm:col-span-2 disabled:opacity-60">
            {saving ? 'جاري الإرسال...' : editingId ? 'إرسال التعديل للمراجعة' : 'إرسال الطلب'}
          </button>
        </form>
      )}

      {/* قسم طلباتي */}
      <section className="space-y-3 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">طلباتي وتطبيقاتي</h2>
          <button
            type="button"
            onClick={() => setShowTokenRestore((v) => !v)}
            className="inline-flex items-center gap-1 text-xs text-mute hover:text-white"
          >
            <KeyRound size={14} />
            عندي كود تعديل من جهاز تاني
          </button>
        </div>

        {showTokenRestore && (
          <form onSubmit={applyToken} className="box flex gap-2 p-3">
            <input
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="الصق كود التعديل (tp-...)"
              dir="ltr"
              className="field flex-1"
            />
            <button className="btn">عرض</button>
          </form>
        )}

        {loadingMy ? (
          <p className="text-sm text-mute">جاري تحميل طلباتك...</p>
        ) : myApps.length === 0 ? (
          <p className="box p-4 text-sm text-mute">
            لا توجد طلبات مسجلة بهذا الكود حتى الآن. عند إرسال أي تطبيق سيظهر هنا لتتابع حالته أو تعدّله أو تطلب حذفه.
          </p>
        ) : (
          <div className="space-y-3">
            {myApps.map((item) => {
              const st = statusMeta(item);
              const isPendingDelete = item.request_type === 'delete' && item.status === 'pending';
              return (
                <div key={item.id} className="box space-y-2 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-bold">{item.app_name}</h3>
                      <p className="text-xs text-mute">
                        {item.category} • إصدار {item.version} • {item.size}
                      </p>
                    </div>
                    <span className={`rounded-full border px-3 py-1 text-xs font-medium ${st.cls}`}>
                      {st.label}
                    </span>
                  </div>

                  {item.admin_note && (
                    <p className="rounded-lg border border-line bg-panel px-3 py-2 text-xs text-mute">
                      ملاحظة المراجع: {item.admin_note}
                    </p>
                  )}

                  {isPendingDelete && item.delete_reason && (
                    <p className="text-xs text-rose-400">سبب طلب الحذف: {item.delete_reason}</p>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 text-xs hover:border-em/50"
                    >
                      <Pencil size={13} />
                      تعديل
                    </button>
                    {!isPendingDelete && (
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteTarget(item);
                          setDeleteReason('');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-3 py-1.5 text-xs text-rose-400 hover:bg-rose-500/10"
                      >
                        <Trash2 size={13} />
                        طلب حذف
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* نافذة طلب الحذف */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setDeleteTarget(null)}
          className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={confirmDelete}
            className="box w-full max-w-md space-y-4 p-5"
          >
            <h3 className="text-lg font-bold">طلب حذف «{deleteTarget.app_name}»</h3>
            <p className="text-sm text-mute">
              لن يُحذف التطبيق فورًا — سيصل طلبك مع السبب لإدارة المتجر للموافقة عليه.
            </p>
            <textarea
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
              rows={3}
              required
              placeholder="اكتب سبب طلب الحذف..."
              className="field"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setDeleteTarget(null)} className="rounded-xl border border-line px-4 py-2 text-sm">
                إلغاء
              </button>
              <button
                disabled={deleting}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              >
                {deleting ? 'جاري الإرسال...' : 'إرسال طلب الحذف'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}