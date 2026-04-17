// API Client
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8787';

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
  id: number;
  code: string;
  name: string;
  market: string;
  aliases: string;
  industry_sw1?: string;
  industry_sw2?: string;
  concepts?: string;
  price: number;
  price_change_pct: number;
  pe_ttm: number;
  pb: number;
  roe: number;
  market_cap: number;
  price_date: string;
}

export interface WatchlistItem extends Stock {
  added_at: string;
  alert_sensitivity: string;
  news_count_7d: number;
  active_signals: number;
}

export interface NewsItem {
  id: number;
  stock_id: number;
  source: string;
  priority: number;
  news_type: string;
  title: string;
  summary?: string;
  url?: string;
  publish_date: string;
  sentiment?: number;
  event_tags?: string;
}

export interface FinancialChange {
  id: number;
  stock_id: number;
  metric: string;
  old_value: number;
  new_value: number;
  change_pct: number;
  change_abs: number;
  context: string;
  importance: number;
  period_type: string;
  created_at: string;
}

export interface Signal {
  id: number;
  stock_id: number;
  signal_date: string;
  signal_type: string;
  direction: string;
  metric_name: string;
  metric_value: number;
  current_price: number;
  distance_pct: number;
  description: string;
  push_score: number;
  code?: string;
  name?: string;
  price?: number;
}

export interface DailyPrice {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  turnover: number;
}

export interface StockCardData {
  stock: Stock;
  financial: any;
  changes: FinancialChange[];
  benchmark: any;
  news: NewsItem[];
}

export interface PeerComparison {
  target: any;
  peers: any[];
}

export interface StockDetail {
  stock: Stock;
  prices: DailyPrice[];
  signals: Signal[];
  news: NewsItem[];
  financialHistory: any[];
  peers: any[];
}

export interface Briefing {
  date: string;
  items: any[];
}

// ---- API Functions ----

export const api = {
  // Watchlist
  getWatchlist: () => fetchApi<WatchlistItem[]>('/api/watchlist'),
  addToWatchlist: (code: string) => fetchApi<{ success: boolean }>('/api/watchlist', {
    method: 'POST',
    body: JSON.stringify({ code }),
  }),
  removeFromWatchlist: (code: string) => fetchApi<{ success: boolean }>(`/api/watchlist/${code}`, {
    method: 'DELETE',
  }),

  // Dashboard
  getStockCard: (code: string) => fetchApi<StockCardData>(`/api/dashboard/stock/${code}`),
  getPeers: (code: string) => fetchApi<PeerComparison>(`/api/dashboard/peers/${code}`),
  getDetail: (code: string) => fetchApi<StockDetail>(`/api/dashboard/detail/${code}`),

  // Signals
  getSignals: (code: string) => fetchApi<Signal[]>(`/api/signals/stock/${code}`),
  getBriefing: () => fetchApi<Briefing>('/api/signals/briefing'),

  // Search
  search: (q: string) => fetchApi<any[]>('/api/search?q=' + encodeURIComponent(q)),
};

// ---- Utility Functions ----

export function formatPct(v: number | null | undefined): string {
  if (v == null) return '-';
  const sign = v >= 0 ? '+' : '';
  return `${sign}${v.toFixed(2)}%`;
}

export function formatPrice(v: number): string {
  return v.toFixed(2);
}

export function formatCap(v: number): string {
  if (v >= 10000) return `${(v / 10000).toFixed(1)}万亿`;
  if (v >= 1) return `${v.toFixed(0)}亿`;
  return `${(v * 10000).toFixed(0)}万`;
}

export function priorityLabel(p: number): { text: string; cls: string } {
  if (p >= 100) return { text: 'S', cls: 'priority-s' };
  if (p >= 80) return { text: 'A', cls: 'priority-a' };
  if (p >= 50) return { text: 'B', cls: 'priority-b' };
  return { text: 'C', cls: 'priority-c' };
}

export function directionColor(dir: string): string {
  if (dir === 'bullish') return 'text-green-600';
  if (dir === 'bearish') return 'text-red-600';
  return 'text-stone-500';
}

export function directionIcon(dir: string): string {
  if (dir === 'bullish') return '↑';
  if (dir === 'bearish') return '↓';
  return '→';
}
