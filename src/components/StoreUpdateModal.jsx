import { useEffect, useState } from 'react';
import { RefreshCw, Download, X } from 'lucide-react';
import { fetchStoreConfig } from '../lib/supabase';

const STORE_PKG = 'com.technoplus.store';

function parseVer(v = '') {
    return String(v)
        .replace(/[^0-9.]/g, '')
        .split('.')
        .filter(Boolean)
        .map((n) => Number(n) || 0);
}

function isNewerVersion(latest, current) {
    if (!latest || !current) return false;
    const a = parseVer(latest);
    const b = parseVer(current);
    const len = Math.max(a.length, b.length);
    for (let i = 0; i < len; i++) {
        const x = a[i] || 0;
        const y = b[i] || 0;
        if (x > y) return true;
        if (x < y) return false;
    }
    return false;
}

export default function StoreUpdateModal() {
    const [cfg, setCfg] = useState(null);
    const [currentVer, setCurrentVer] = useState(null);
    const [dismissed, setDismissed] = useState(false);
    const [downloading, setDownloading] = useState(false);

    const bridge =
        typeof window !== 'undefined' && window.TechnoStore ? window.TechnoStore : null;

    useEffect(() => {
        if (!bridge) return;

        let active = true;
        fetchStoreConfig().then((data) => {
            if (!active || !data || !data.apk_url) return;

            let installedVer = null;
            let installedCode = null;

            try {
                if (typeof bridge.getInstalledVersion === 'function') {
                    installedVer = bridge.getInstalledVersion(STORE_PKG) || null;
                }
                if (typeof bridge.getStoreVersionCode === 'function') {
                    installedCode = Number(bridge.getStoreVersionCode()) || null;
                }
            } catch {
                installedVer = null;
                installedCode = null;
            }

            const needsUpdate =
                installedCode !== null
                    ? Number(data.latest_version_code) > installedCode
                    : installedVer
                        ? isNewerVersion(data.latest_version, installedVer)
                        : false;

            if (needsUpdate) {
                setCurrentVer(installedVer);
                setCfg(data);
            }
        });

        return () => {
            active = false;
        };
    }, [bridge]);

    if (!cfg || (dismissed && !cfg.force_update)) return null;

    const handleUpdate = () => {
        setDownloading(true);
        if (bridge && typeof bridge.downloadAndInstall === 'function') {
            bridge.downloadAndInstall(
                cfg.apk_url,
                `TechnoPlus-${cfg.latest_version}.apk`,
                'techno-plus-store',
                cfg.latest_version,
            );
        } else {
            location.assign(cfg.apk_url);
        }
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4"
        >
            <div className="box relative w-full max-w-sm space-y-4 border-em/40 p-6 text-center">
                {!cfg.force_update && (
                    <button
                        type="button"
                        onClick={() => setDismissed(true)}
                        aria-label="إغلاق"
                        className="absolute end-3 top-3 grid h-8 w-8 place-items-center rounded-full text-mute hover:bg-panel"
                    >
                        <X size={16} />
                    </button>
                )}

                <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-em/15 text-em">
                    <RefreshCw size={28} />
                </div>

                <div className="space-y-1">
                    <h2 className="text-lg font-bold">تحديث جديد لمتجر تكنو بلس</h2>
                    <p className="text-xs text-mute">
                        {currentVer ? `نسختك الحالية ${currentVer} — ` : ''}
                        الإصدار الجديد <strong className="font-num text-em">{cfg.latest_version}</strong> متاح الآن!
                    </p>
                </div>

                {cfg.release_notes && (
                    <p className="rounded-xl border border-line bg-panel/70 p-3 text-right text-xs leading-6 text-mute">
                        {cfg.release_notes}
                    </p>
                )}

                {downloading && (
                    <p className="text-xs text-cy">
                        جاري تحميل التحديث — ستفتح شاشة التثبيت تلقائياً فور الانتهاء...
                    </p>
                )}

                <div className="flex flex-col gap-2 pt-1">
                    <button
                        type="button"
                        onClick={handleUpdate}
                        className="btn w-full justify-center"
                    >
                        <Download size={18} />
                        {downloading ? 'إعادة تحميل التحديث' : 'تحديث الآن'}
                    </button>

                    {!cfg.force_update && (
                        <button
                            type="button"
                            onClick={() => setDismissed(true)}
                            className="chip w-full justify-center text-xs text-mute"
                        >
                            لاحقاً
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}