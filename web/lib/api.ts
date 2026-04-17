// API Client
// If running on workers.dev (proxied), API is same-origin.
// If on pages.dev or localhost, point to the Workers API directly.
function detectApiBase(): string {
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('.workers.dev')) {
    return window.location.origin; // same-origin via proxy
  }
  return process.env.NEXT_PUBLIC_API_URL || 'https://stockht-api.geyizhi.workers.dev';
}
const API_BASE = detectApiBase();

async function fetchApi<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) throw new Error(`API ${res.status}: ${path}`);
  return res.json();
}

// ---- Types ----

export interface Stock {
  id: number; code: string; name: string; market: string;
  aliases: string; industry_sw1?: string; industry_sw2?: string; concepts?: string;
  price: number; price_change_pct: number; pe_ttm: number; pb: number; roe: number;
  market_cap: number; price_date: string;
}

export interface WatchlistItem extends Stock {
  added_at: string; alert_sensitivity: string; news_count_7d: number; active_signals: number;
}

export interface NewsItem {
  id: number; stock_id: number; source: string; priority: number;
  news_type: string; title: string; summary?: string; url?: string;
  publish_date: string; sentiment?: number; event_tags?: string;
}

export interface Signal {
  id: number; stock_id: number; signal_date: string; signal_type: string;
  direction: string; metric_name: string; metric_value: number;
  current_price: number; distance_pct: number; description: string; push_score: number;
  code?: string; name?: string; price?: number;
}

export interface DailyPrice {
  date: string; open: number; high: number; low: number; close: number;
  volume: number; turnover: number;
}

export const api = {
  getWatchlist: () => fetchApi<WatchlistItem[]>('/api/watchlist'),
  addToWatchlist: (code: string) => fetchApi<{ success: boolean }>('/api/watchlist', { method: 'POST', body: JSON.stringify({ code }) }),
  removeFromWatchlist: (code: string) => fetchApi<{ success: boolean }>(`/api/watchlist/${code}`, { method: 'DELETE' }),
  getStockCard: (code: string) => fetchApi<any>(`/api/dashboard/stock/${code}`),
  getPeers: (code: string) => fetchApi<any>(`/api/dashboard/peers/${code}`),
  getDetail: (code: string) => fetchApi<any>(`/api/dashboard/detail/${code}`),
  getSignals: (code: string) => fetchApi<Signal[]>(`/api/signals/stock/${code}`),
  getBriefing: () => fetchApi<any>('/api/signals/briefing'),
  search: (q: string) => fetchApi<any[]>('/api/search?q=' + encodeURIComponent(q)),
};

// ---- Utilities ----

export function formatPct(v: number | null | undefined): string {
  if (v == null) return '-';
  return `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`;
}

export function formatPrice(v: number): string { return v.toFixed(2); }

export function formatCap(v: number): string {
  if (v >= 10000) return `${(v / 10000).toFixed(1)}万亿`;
  if (v >= 1) return `${v.toFixed(0)}亿`;
  return `${(v * 10000).toFixed(0)}万`;
}

export function priorityLabel(p: number): { text: string; cls: string; priority: number } {
  if (p >= 100) return { text: 'S', cls: 'ft-tag-priority-s', priority: p };
  if (p >= 80) return { text: 'A', cls: 'ft-tag-priority-a', priority: p };
  if (p >= 50) return { text: 'B', cls: 'ft-tag-priority-b', priority: p };
  return { text: 'C', cls: 'ft-tag-priority-c', priority: p };
}
