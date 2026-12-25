import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = url && key ? createClient(url, key) : null;

export async function fetchAllStats() {
    if (!supabase) return {};
    const { data } = await supabase.from('store_stats').select('slug, downloads');
    const map = {};
    (data || []).forEach((r) => {
        map[r.slug] = Number(r.downloads) || 0;
    });
    return map;
}

export async function fetchAppStats(slug) {
    if (!supabase) return 0;
    const { data } = await supabase
        .from('store_stats')
        .select('downloads')
        .eq('slug', slug)
        .maybeSingle();
    return Number(data?.downloads) || 0;
}

export async function incDownload(slug) {
    if (!supabase) return null;
    const { data, error } = await supabase.rpc('increment_download', { app_slug: slug });
    return error ? null : Number(data);
}

export async function fetchAllReviews() {
    if (!supabase) return [];
    const { data } = await supabase
        .from('public_reviews')
        .select('id, app_slug, user_name, stars, comment, created_at')
        .order('created_at', { ascending: false });
    return data || [];
}

export async function fetchReviews(slug) {
    if (!supabase) return [];
    const { data } = await supabase
        .from('public_reviews')
        .select('id, app_slug, user_name, stars, comment, created_at')
        .eq('app_slug', slug)
        .order('created_at', { ascending: false });
    return data || [];
}

export async function createReview({ app_slug, user_name, stars, comment, edit_token }) {
    if (!supabase) return { error: new Error('Supabase غير مهيأ') };
    const { error } = await supabase
        .from('store_reviews')
        .insert({ app_slug, user_name, stars, comment, edit_token });
    if (error) return { error };

    const { data } = await supabase
        .from('public_reviews')
        .select('id, app_slug, user_name, stars, comment, created_at')
        .eq('app_slug', app_slug)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

    return {
        data: data || {
            id: null,
            app_slug,
            user_name,
            stars,
            comment,
            created_at: new Date().toISOString(),
        },
        error: null,
    };
}

export async function editReview({ id, edit_token, user_name, stars, comment }) {
    if (!supabase) return { data: false };
    return supabase.rpc('update_my_review', {
        p_id: id,
        p_token: edit_token,
        p_name: user_name,
        p_stars: stars,
        p_comment: comment,
    });
}

export async function removeReview({ id, edit_token }) {
    if (!supabase) return { data: false };
    return supabase.rpc('delete_my_review', {
        p_id: id,
        p_token: edit_token,
    });
}

export async function createSubmission(payload) {
    if (!supabase) return { error: new Error('Supabase غير مهيأ') };
    return supabase.from('store_submissions').insert(payload);
}

export async function fetchMySubmissions(token) {
    if (!supabase || !token) return { data: [], error: null };
    return supabase.rpc('get_my_submissions', { p_token: token });
}

export async function updateMySubmission(id, token, payload) {
    if (!supabase) return { error: new Error('Supabase غير مهيأ') };
    return supabase.rpc('update_my_submission', {
        p_id: id,
        p_token: token,
        p_payload: payload,
    });
}

export async function requestDeleteSubmission(id, token, reason) {
    if (!supabase) return { error: new Error('Supabase غير مهيأ') };
    return supabase.rpc('request_delete_submission', {
        p_id: id,
        p_token: token,
        p_reason: reason,
    });
}

// --- Store Update Config ---
export async function fetchStoreConfig() {
    if (!supabase) return null;
    const { data } = await supabase
        .from('store_config')
        .select('*')
        .eq('id', 1)
        .maybeSingle();
    return data || null;
}

export async function adminSaveStoreConfig(payload) {
    if (!supabase) return { error: new Error('Supabase غير مهيأ') };
    return supabase
        .from('store_config')
        .upsert({ id: 1, ...payload, updated_at: new Date().toISOString() }, { onConflict: 'id' })
        .select()
        .single();
}

// --- Admin & Dynamic Store Apps ---
export async function fetchPublishedApps() {
    if (!supabase) return [];
    const { data } = await supabase
        .from('store_apps')
        .select('*')
        .eq('published', true)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false });
    return data || [];
}

export async function adminFetchApps() {
    if (!supabase) return [];
    const { data } = await supabase
        .from('store_apps')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false });
    return data || [];
}

export async function adminSaveApp(payload) {
    if (!supabase) return { error: new Error('Supabase غير مهيأ') };
    return supabase
        .from('store_apps')
        .upsert({ ...payload, updated_at: new Date().toISOString() }, { onConflict: 'slug' })
        .select()
        .single();
}

export async function adminSetFeaturedApp(slug) {
    if (!supabase) return { error: new Error('Supabase غير مهيأ') };
    const { error: resetErr } = await supabase
        .from('store_apps')
        .update({ is_featured: false })
        .neq('slug', slug);
    if (resetErr) return { error: resetErr };
    return supabase
        .from('store_apps')
        .update({ is_featured: true, updated_at: new Date().toISOString() })
        .eq('slug', slug);
}

export async function adminUpdateAppOrder(slug, sortOrder) {
    if (!supabase) return { error: new Error('Supabase غير مهيأ') };
    return supabase
        .from('store_apps')
        .update({ sort_order: Number(sortOrder) || 100, updated_at: new Date().toISOString() })
        .eq('slug', slug);
}

export async function adminDeleteApp(slug) {
    if (!supabase) return { error: new Error('Supabase غير مهيأ') };
    return supabase.from('store_apps').delete().eq('slug', slug);
}

export async function adminFetchSubmissions() {
    if (!supabase) return [];
    const { data } = await supabase
        .from('store_submissions')
        .select('*')
        .order('created_at', { ascending: false });
    return data || [];
}

export async function adminUpdateSubmission(id, patch) {
    if (!supabase) return { error: new Error('Supabase غير مهيأ') };
    return supabase.from('store_submissions').update(patch).eq('id', id);
}

export async function adminDeleteSubmission(id) {
    if (!supabase) return { error: new Error('Supabase غير مهيأ') };
    return supabase.from('store_submissions').delete().eq('id', id);
}

// --- Push Notifications (FCM via Supabase Edge Function) ---
export async function adminSendPush({ title, body, url }) {
    if (!supabase) return { error: new Error('Supabase غير مهيأ') };
    const { data, error } = await supabase.functions.invoke('bright-endpoint', {
        body: {
            title: String(title || '').trim(),
            body: String(body || '').trim(),
            ...(url ? { url: String(url) } : {}),
        },
    });
    if (error) return { error };
    if (data?.error) return { error: new Error(data.error) };
    return { data, error: null };
}