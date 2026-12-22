import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useLocal } from '../lib/store';

export default function WelcomeModal() {
    const [savedName, setSavedName] = useLocal('tp_user_name', '');
    const [dismissed, setDismissed] = useLocal('tp_welcome_done', false);
    const [input, setInput] = useState(savedName || '');

    if (dismissed) return null;

    const submit = (e) => {
        e.preventDefault();
        const clean = input.trim();
        if (clean) setSavedName(clean);
        setDismissed(true);
    };

    const skip = () => setDismissed(true);

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="welcome-title"
            className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4 backdrop-blur-sm"
        >
            <div className="box w-full max-w-sm space-y-4 p-6 text-center shadow-2xl">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-em/15 text-em">
                    <Sparkles size={28} />
                </div>
                <div>
                    <h2 id="welcome-title" className="text-xl font-bold">
                        مرحباً بك في متجر تكنو بلس
                    </h2>
                    <p className="mt-1 text-sm text-mute">
                        اكتب اسمك ليظهر تلقائياً عند تقييم التطبيقات (تقدر تغيّره في أي وقت).
                    </p>
                </div>
                <form onSubmit={submit} className="space-y-3">
                    <input
                        autoFocus
                        className="field text-center"
                        placeholder="اكتب اسمك هنا..."
                        maxLength={40}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                    />
                    <button type="submit" className="btn w-full justify-center">
                        {input.trim() ? 'حفظ والبدء' : 'ابدأ التصفح'}
                    </button>
                    <button
                        type="button"
                        onClick={skip}
                        className="block w-full text-xs text-mute hover:underline"
                    >
                        تخطي الآن
                    </button>
                </form>
            </div>
        </div>
    );
}