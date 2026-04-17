'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Search, Plus, X, TrendingUp, TrendingDown, Bell, ChevronRight, Star } from 'lucide-react';
import { api, formatPct, formatPrice, formatCap, priorityLabel, type WatchlistItem, type Stock } from '@/lib/api';

// ---- Search Modal ----
function SearchModal({ open, onClose, onSelect }: { open: boolean; onClose: () => void; onSelect: (s: Stock) => void }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Stock[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) { setQuery(''); setResults([]); setTimeout(() => inputRef.current?.focus(), 100); }
  }, [open]);

  const search = useCallback(async (q: string) => {
    if (q.length < 1) { setResults([]); return; }
    try { const r = await api.search(q); setResults(r as Stock[]); } catch {}
  }, []);

  useEffect(() => {
    const t = setTimeout(() => search(query), 300);
    return () => clearTimeout(t);
  }, [query, search]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/30 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-lg bg-white rounded-xl shadow-2xl border border-stone-200 overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex items-center px-4 py-3 border-b border-stone-100">
          <Search className="w-5 h-5 text-stone-400 mr-3" />
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="搜索股票代码/名称/概念..."
            className="flex-1 text-base outline-none bg-transparent placeholder:text-stone-400"
            onKeyDown={e => e.key === 'Escape' && onClose()}
          />
          <kbd className="text-xs text-stone-400 border border-stone-300 rounded px-1.5 py-0.5">ESC</kbd>
        </div>
        <div className="max-h-80 overflow-y-auto">
          {results.map(s => (
            <button
              key={s.code}
              onClick={() => { onSelect(s); onClose(); }}
              className="w-full px-4 py-3 flex items-center justify-between hover:bg-stone-50 border-b border-stone-50 last:border-0 text-left"
            >
              <div>
                <span className="font-medium">{s.name}</span>
                <span className="text-stone-400 text-sm ml-2">{s.code}</span>
                {s.industry_sw2 && <span className="text-xs text-stone-400 ml-2">{s.industry_sw2}</span>}
              </div>
              <div className="text-right">
                <span className="font-mono">{formatPrice(s.price)}</span>
                <span className={`text-sm ml-2 ${s.price_change_pct >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {formatPct(s.price_change_pct)}
                </span>
              </div>
            </button>
          ))}
          {query.length > 0 && results.length === 0 && (
            <div className="px-4 py-8 text-center text-stone-400 text-sm">未找到相关股票</div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---- Watchlist Row ----
function WatchlistRow({ item, onRemove }: { item: WatchlistItem; onRemove: (code: string) => void }) {
  const isUp = item.price_change_pct >= 0;

  return (
    <a href={`/stock/${item.code}/`} className="block p-4 hover:bg-stone-50 border-b border-stone-100 last:border-0 group transition-colors">
      <div className="flex items-center justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-semibold text-base">{item.name}</span>
            <span className="text-stone-400 text-sm font-mono">{item.code}</span>
            {item.active_signals > 0 && (
              <span className="bg-amber-100 text-amber-700 text-xs px-1.5 py-0.5 rounded-full font-medium flex items-center gap-1">
                <Bell className="w-3 h-3" />{item.active_signals}
              </span>
            )}
            {item.news_count_7d > 5 && (
              <span className="bg-blue-100 text-blue-700 text-xs px-1.5 py-0.5 rounded-full font-medium">
                {item.news_count_7d}条资讯
              </span>
            )}
          </div>
          <div className="flex items-center gap-4 text-sm text-stone-500">
            {item.industry_sw2 && <span>{item.industry_sw2}</span>}
            {item.pe_ttm && <span>PE {item.pe_ttm.toFixed(1)}</span>}
            {item.market_cap && <span>市值 {formatCap(item.market_cap)}</span>}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="font-mono text-lg font-semibold">{formatPrice(item.price)}</div>
            <div className={`text-sm font-medium flex items-center gap-1 ${isUp ? 'text-red-600' : 'text-green-600'}`}>
              {isUp ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
              {formatPct(item.price_change_pct)}
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-stone-300 group-hover:text-stone-500 transition-colors" />
        </div>
      </div>
    </a>
  );
}

// ---- Mock data for initial display ----
const MOCK_WATCHLIST: WatchlistItem[] = [
  {
    id: 1, code: '300308', name: '中际旭创', market: 'SZ',
    aliases: '["旭创","中际","CPO"]', industry_sw1: '通信', industry_sw2: '通信设备',
    concepts: '["CPO概念","光模块","AI算力"]',
    price: 135.82, price_change_pct: 2.35, pe_ttm: 28.5, pb: 8.2, roe: 22.3,
    market_cap: 1625.0, price_date: '2026-04-16',
    added_at: '2026-04-17', alert_sensitivity: 'normal', news_count_7d: 12, active_signals: 2,
  },
];

// ---- Main Page ----
export default function HomePage() {
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>(MOCK_WATCHLIST);
  const [searchOpen, setSearchOpen] = useState(false);

  const handleAdd = async (stock: Stock) => {
    try {
      await api.addToWatchlist(stock.code);
      setWatchlist(prev => [{ ...stock, added_at: new Date().toISOString(), alert_sensitivity: 'normal', news_count_7d: 0, active_signals: 0 }, ...prev]);
    } catch (e: any) {
      if (e.message?.includes('409')) {
        // already added, navigate
        window.location.href = `/stock/${stock.code}/`;
      }
    }
  };

  const handleRemove = async (code: string) => {
    await api.removeFromWatchlist(code);
    setWatchlist(prev => prev.filter(s => s.code !== code));
  };

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-stone-200">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-bold tracking-tight">StockHT</h1>
            <span className="text-xs text-stone-400 hidden sm:block">投研情报中枢</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 bg-stone-100 hover:bg-stone-200 rounded-lg text-sm text-stone-600 transition-colors"
            >
              <Search className="w-4 h-4" />
              <span className="hidden sm:inline">添加标的</span>
              <kbd className="text-xs text-stone-400">⌘K</kbd>
            </button>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-3xl mx-auto px-4 py-4">
        {/* Briefing Banner */}
        <div className="bg-gradient-to-r from-stone-900 to-stone-800 rounded-xl p-4 mb-4 text-white">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-stone-300">📊 盘前简报</span>
            <span className="text-xs text-stone-400">2026-04-17</span>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex items-start gap-2">
              <span className="bg-green-500/20 text-green-300 text-xs px-1.5 py-0.5 rounded shrink-0">旭创</span>
              <span>中际旭创 ¥135.82，距60日均线(¥128)仅5.9%，缩量接近支撑区域。本周英伟达新订单传闻(基本面支撑)</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="bg-blue-500/20 text-blue-300 text-xs px-1.5 py-0.5 rounded shrink-0">行业</span>
              <span>CPO板块连续3日资金净流入，800G光模块需求Q2有望超预期</span>
            </div>
          </div>
        </div>

        {/* Watchlist */}
        <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-stone-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-500" />
              <span className="font-medium text-sm">关注列表</span>
              <span className="text-xs text-stone-400">({watchlist.length})</span>
            </div>
            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 transition-colors"
            >
              <Plus className="w-4 h-4" />添加
            </button>
          </div>
          {watchlist.length === 0 ? (
            <div className="px-4 py-12 text-center text-stone-400 text-sm">
              还没有关注的标的，点击上方添加按钮开始
            </div>
          ) : (
            watchlist.map(item => (
              <WatchlistRow key={item.code} item={item} onRemove={handleRemove} />
            ))
          )}
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-3 mt-4">
          <div className="bg-white rounded-xl border border-stone-200 p-4 text-center">
            <div className="text-2xl font-bold text-stone-900">1</div>
            <div className="text-xs text-stone-400 mt-1">关注标的</div>
          </div>
          <div className="bg-white rounded-xl border border-stone-200 p-4 text-center">
            <div className="text-2xl font-bold text-amber-600">2</div>
            <div className="text-xs text-stone-400 mt-1">活跃信号</div>
          </div>
          <div className="bg-white rounded-xl border border-stone-200 p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">12</div>
            <div className="text-xs text-stone-400 mt-1">7日资讯</div>
          </div>
        </div>
      </main>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} onSelect={handleAdd} />
    </div>
  );
}
