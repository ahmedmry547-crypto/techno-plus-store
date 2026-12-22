import { useState, useEffect } from 'react';

export function useLocal(key, initial) {
  const [v, set] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? initial;
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    const sync = (e) => {
      if (e.key === key || (e.type === 'tp-local' && e.detail === key)) {
        try {
          set(JSON.parse(localStorage.getItem(key)) ?? initial);
        } catch {
          set(initial);
        }
      }
    };
    addEventListener('storage', sync);
    addEventListener('tp-local', sync);
    return () => {
      removeEventListener('storage', sync);
      removeEventListener('tp-local', sync);
    };
  }, [key]);

  const update = (next) => {
    const value = typeof next === 'function' ? next(v) : next;
    set(value);
    try {
      localStorage.setItem(key, JSON.stringify(value));
      dispatchEvent(new CustomEvent('tp-local', { detail: key }));
    } catch {}
  };

  return [v, update];
}

export function rating(app, extra = []) {
  const dist = [...app.dist];
  extra.forEach((r) => {
    if (r.stars >= 1 && r.stars <= 5) dist[5 - r.stars]++;
  });
  const total = dist.reduce((a, b) => a + b, 0);
  if (total === 0) return { dist, total: 0, avg: '0.0' };
  return {
    dist,
    total,
    avg: (dist.reduce((s, n, i) => s + n * (5 - i), 0) / total).toFixed(1),
  };
}

export const num = (n) => new Intl.NumberFormat('en', { notation: 'compact' }).format(n);
export const wa = (phone, text) => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;

export function getYouTubeEmbed(url = '') {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return m ? `https://www.youtube.com/embed/${m[1]}?autoplay=1&rel=0` : null;
}
