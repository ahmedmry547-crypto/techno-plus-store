import { useState } from 'react';
import { categories, STORE_WA } from '../data/mockApps';
import { wa } from '../lib/store';
import { createSubmission } from '../lib/supabase';

const fields = [
  ['app', 'اسم التطبيق', 'text', true],
  ['dev', 'اسم المطوّر', 'text', true],
  ['cat', 'التصنيف', 'select', true],
  ['version', 'الإصدار', 'text', true],
  ['size', 'حجم الملف (مثال: 25 MB)', 'text', true],
  ['desc', 'وصف التطبيق', 'textarea', true],
  ['contact', 'رابط التواصل', 'url', true],
  ['apk', 'رابط ملف APK', 'url', true],
  ['shots', 'رابط لقطات الشاشة', 'url', true],
  ['video', 'رابط فيديو تعريفي (اختياري)', 'url', false],
];

export default function Submit() {
  const [data, setData] = useState(null);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const send = async (e) => {
    e.preventDefault();
    if (saving) return;

    const formData = Object.fromEntries(new FormData(e.currentTarget));
    setSaving(true);
    setError('');

    const { error: dbError } = await createSubmission({
      app_name: formData.app,
      developer: formData.dev,
      category: formData.cat,
      version: formData.version,
      size: formData.size,
      description: formData.desc,
      contact_url: formData.contact,
      apk_url: formData.apk,
      shots_url: formData.shots,
      video_url: formData.video || null,
    });

    setSaving(false);
    setData(formData);

    if (dbError) {
      setError('تعذر حفظ الطلب في قاعدة البيانات حالياً، يمكنك إرساله مباشرة على واتساب بالأسفل.');
      return;
    }

    setReady(true);
  };

  const msg =
    data &&
    'طلب إضافة تطبيق\n' +
    fields
      .filter(([k]) => data[k])
      .map(([k, l]) => `${l}: ${data[k]}`)
      .join('\n');

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="h2">أضف تطبيقك</h1>
      <p className="mb-5 rounded-xl border border-em/30 bg-em/5 p-4 text-sm leading-7">
        نحمّل كل تطبيق ونجرّبه ونوافق عليه يدويًا قبل نشره.
      </p>

      {ready && (
        <div role="status" className="box space-y-4 p-8 text-center">
          <h2 className="text-xl font-bold">تم استلام طلبك بنجاح</h2>
          <p className="text-mute">
            وصلتنا بيانات تطبيقك وحُفظت للمراجعة اليدوية قبل النشر.
          </p>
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
        <div role="alert" className="mb-4 space-y-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm">
          <p>{error}</p>
          {msg && (
            <a className="btn" href={wa(STORE_WA, msg)} target="_blank" rel="noreferrer">
              أرسل الطلب على واتساب
            </a>
          )}
        </div>
      )}

      <form onSubmit={send} hidden={ready} className="box grid gap-4 p-5 sm:grid-cols-2">
        {fields.map(([k, l, type, required]) => (
          <label key={k} className={`text-sm ${type === 'url' || type === 'textarea' ? 'sm:col-span-2' : ''}`}>
            <span className="mb-1 block">{l}</span>
            {type === 'select' ? (
              <select name={k} className="field">
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            ) : type === 'textarea' ? (
              <textarea name={k} required={required} rows={4} maxLength={600} className="field" />
            ) : (
              <input
                name={k}
                type={type}
                dir={type === 'url' ? 'ltr' : 'auto'}
                required={required}
                className="field"
              />
            )}
          </label>
        ))}
        <button disabled={saving} className="btn sm:col-span-2 disabled:opacity-60">
          {saving ? 'جاري الإرسال...' : 'إرسال الطلب'}
        </button>
      </form>
    </div>
  );
}