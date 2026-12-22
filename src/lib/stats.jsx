import { createContext, useContext, useEffect, useState } from 'react';
import { fetchAllStats, fetchAllReviews } from './supabase';

const StoreDataContext = createContext({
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

export function StoreDataProvider({ children }) {
    const [stats, setStats] = useState({});
    const [reviewsByApp, setReviewsByApp] = useState({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        Promise.all([fetchAllStats(), fetchAllReviews()])
            .then(([allStats, allReviews]) => {
                if (!active) return;
                const grouped = {};
                allReviews.forEach((row) => {
                    const mapped = mapReview(row);
                    if (!grouped[row.app_slug]) grouped[row.app_slug] = [];
                    grouped[row.app_slug].push(mapped);
                });
                setStats(allStats || {});
                setReviewsByApp(grouped);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    const setAppDownloads = (slug, count) => {
        setStats((prev) => ({ ...prev, [slug]: count }));
    };

    const setAppReviews = (slug, list) => {
        setReviewsByApp((prev) => ({ ...prev, [slug]: list }));
    };

    return (
        <StoreDataContext.Provider
            value={{ stats, reviewsByApp, loading, setAppDownloads, setAppReviews }}
        >
            {children}
        </StoreDataContext.Provider>
    );
}

export const useStoreData = () => useContext(StoreDataContext);