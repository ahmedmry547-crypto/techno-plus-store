import { useState } from 'react';
import { categories, STORE_WA } from '../data/mockApps';
import { wa } from '../lib/store';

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

  const send = (e) => {
    e.preventDefault();
    setData(Object.fromEntries(new FormData(e.currentTarget)));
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
          <h2 className="text-xl font-bold">طلبك جاهز للإرسال</h2>
          <p className="text-mute">بقيت خطوة واحدة: أرسل البيانات إلينا على واتساب.</p>
          <a className="btn" href={wa(STORE_WA, msg)} target="_blank" rel="noreferrer">
            أرسل الطلب على واتساب
          </a>
          <button onClick={() => setReady(false)} className="block w-full text-sm text-mute">
            تعديل البيانات
          </button>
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
        <button className="btn sm:col-span-2">جهّز الطلب</button>
      </form>
    </div>
  );
}
