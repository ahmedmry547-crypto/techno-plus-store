import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { apps as staticApps } from '../data/mockApps';
import { fetchAllStats, fetchAllReviews, fetchPublishedApps } from './supabase';

const StoreDataContext = createContext({
    allApps: staticApps,
    stats: {},
    reviewsByApp: {},
    loading: true,
    setAppDownloads: () => { },
    setAppReviews: () => { },
});

export const mapReview = (r) => ({
    id: r.id,
    app_slug: r.app_slug,
    name: r.user_name,
    stars: r.stars,
    text: r.comment || '',
    created_at: r.created_at,
    isRemote: true,
});

const mapRemoteApp = (row) => {
    const parsedOrder = row.sort_order === null || row.sort_order === undefined || row.sort_order === ''
        ? 100
        : Number(row.sort_order);

    return {
        slug: row.slug,
        name: row.name,
        developer: row.developer || 'مطور مستقل',
        category: row.category || 'أدوات',
        version: row.version || '1.0',
        size: row.size || '—',
        type: row.type || 'free',
        summary: row.summary || '',
        description: row.description || '',
        icon: row.icon || null,
        color: row.color || '#10b981',
        apkUrl: row.apk_url || '',
        packageName: row.package_name || '',
        contact: row.contact || '',
        video: row.video_url
            ? { url: row.video_url, poster: row.video_poster || '', title: row.video_title || row.name }
            : null,
        screenshots: Array.isArray(row.screenshots) ? row.screenshots : [],
        changelog: Array.isArray(row.changelog) ? row.changelog : [],
        verified: row.verified !== false,
        updated: Boolean(row.updated),
        is_featured: Boolean(row.is_featured),
        sort_order: Number.isFinite(parsedOrder) ? parsedOrder : 100,
        downloads: Number(row.downloads) || 0,
        dist: [0, 0, 0, 0, 0],
        reviews: [],
    };
};

export function StoreDataProvider({ children }) {
    const [stats, setStats] = useState({});
    const [reviewsByApp, setReviewsByApp] = useState({});
    const [remoteApps, setRemoteApps] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        Promise.all([fetchAllStats(), fetchAllReviews(), fetchPublishedApps()])
            .then(([allStats, allReviews, publishedApps]) => {
                if (!active) return;
                const grouped = {};
                allReviews.forEach((row) => {
                    const mapped = mapReview(row);
                    if (!grouped[row.app_slug]) grouped[row.app_slug] = [];
                    grouped[row.app_slug].push(mapped);
                });
                setStats(allStats || {});
                setReviewsByApp(grouped);
                setRemoteApps((publishedApps || []).map(mapRemoteApp));
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    const allApps = useMemo(() => {
        const map = new Map();
        staticApps.forEach((a) => map.set(a.slug, a));
        remoteApps.forEach((a) => {
            const prev = map.get(a.slug);
            map.set(a.slug, prev ? { ...prev, ...a, reviews: prev.reviews || [] } : a);
        });
        return Array.from(map.values());
    }, [remoteApps]);

    const setAppDownloads = (slug, count) => {
        setStats((prev) => ({ ...prev, [slug]: count }));
    };

    const setAppReviews = (slug, list) => {
        setReviewsByApp((prev) => ({ ...prev, [slug]: list }));
    };

    return (
        <StoreDataContext.Provider
            value={{ allApps, stats, reviewsByApp, loading, setAppDownloads, setAppReviews }}
        >
            {children}
        </StoreDataContext.Provider>
    );
}

export const useStoreData = () => useContext(StoreDataContext);