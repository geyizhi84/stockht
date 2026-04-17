'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Search, Plus, X, TrendingUp, TrendingDown, Bell, ChevronRight, AlertCircle, Clock } from 'lucide-react';
import { api, formatPct, formatPrice, formatCap, priorityLabel, type WatchlistItem, type Stock } from '@/lib/api';

/* ================================================================
   FT Origami Style — StockHT 首页
   设计规范: MetricWeb Sans + Georgia, Cream底, Claret强调, 
   无圆角卡片, 细线分隔, 大量留白
   ================================================================ */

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
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-lg bg-white shadow-2xl overflow-hidden mx-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-center px-4 py-3 border-b border-[var(--ft-oyster)]">
          <Search className="w-4 h-4 text-[var(--ft-light-gray)] mr-3 shrink-0" />
          <input ref={inputRef} value={query} onChange={e => setQuery(e.target.value)}
            placeholder="股票代码 / 名称 / 概念"
            className="flex-1 text-base outline-none bg-transparent placeholder:text-[var(--ft-light-gray)] text-[var(--ft-slate)]"
            onKeyDown={e => e.key === 'Escape' && onClose()} />
          <button onClick={onClose} className="text-[var(--ft-light-gray)] hover:text-[var(--ft-slate)] ml-2">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="max-h-72 overflow-y-auto">
          {results.map(s => (
            <button key={s.code} onClick={() => { onSelect(s); onClose(); }}
              className="w-full px-4 py-3 flex items-center justify-between hover:bg-[var(--ft-wheat)] border-b border-[var(--ft-oyster)] last:border-0 text-left transition-colors">
              <div>
                <span className="font-semibold text-[var(--ft-slate)]">{s.name}</span>
                <span className="text-[var(--ft-light-gray)] text-sm ml-2 font-mono">{s.code}</span>
                {s.industry_sw2 && <span className="text-xs text-[var(--ft-light-gray)] ml-2">{s.industry_sw2}</span>}
              </div>
              <div className="text-right font-mono">
                <span className="text-[var(--ft-slate)]">{formatPrice(s.price)}</span>
                <span className={`text-sm ml-2 ${s.price_change_pct >= 0 ? 'text-up' : 'text-down'}`}>{formatPct(s.price_change_pct)}</span>
              </div>
            </button>
          ))}
          {query.length > 0 && results.length === 0 && (
            <div className="px-4 py-8 text-center text-[var(--ft-light-gray)] text-sm">未找到相关股票</div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---- Mock Data ----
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
  const [watchlist] = useState<WatchlistItem[]>(MOCK_WATCHLIST);
  const [searchOpen, setSearchOpen] = useState(false);

  const handleAdd = async (stock: Stock) => {
    try { await api.addToWatchlist(stock.code); window.location.href = `/stock/${stock.code}/`; } catch {}
  };

  return (
    <div className="min-h-screen bg-[var(--ft-cream)]">
      {/* ---- Top Bar ---- */}
      <header className="sticky top-0 z-40 bg-[var(--ft-white)] border-b border-[var(--ft-oyster)]">
        <div className="mx-auto flex items-center justify-between h-12 px-[var(--gutter)]" style={{maxWidth:'var(--max-width)'}}>
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-semibold tracking-tight text-[var(--ft-slate)]">StockHT</h1>
            <span className="text-[var(--fs-micro)] text-[var(--ft-light-gray)] hidden sm:block tracking-wide uppercase">投研情报中枢</span>
          </div>
          <button onClick={() => setSearchOpen(true)}
            className="flex items-center gap-2 px-3 py-1.5 bg-[var(--ft-wheat)] hover:bg-[var(--ft-oyster)] text-[var(--fs-small)] text-[var(--ft-mid-gray)] transition-colors">
            <Search className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">添加标的</span>
          </button>
        </div>
      </header>

      <main className="mx-auto px-[var(--gutter)] py-6" style={{maxWidth:'var(--max-width)'}}>

        {/* ---- Briefing ---- */}
        <section className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <AlertCircle className="w-3.5 h-3.5 text-[var(--ft-claret)]" />
            <h2 className="text-[var(--fs-small)] font-semibold text-[var(--ft-claret)] uppercase tracking-wide">盘前简报</h2>
            <span className="text-[var(--fs-micro)] text-[var(--ft-light-gray)] ml-auto flex items-center gap-1">
              <Clock className="w-3 h-3" />2026-04-17
            </span>
          </div>
          <div className="bg-[var(--ft-white)] border border-[var(--ft-oyster)] divide-y divide-[var(--ft-oyster)]">
            <div className="px-4 py-3 flex gap-3">
              <span className="ft-tag shrink-0 mt-0.5">旭创</span>
              <p className="text-[var(--fs-small)] text-[var(--ft-slate)] leading-relaxed">
                中际旭创 ¥135.82，距60日均线(¥128)仅5.9%，缩量接近支撑区域。本周英伟达新订单传闻提供基本面支撑。
              </p>
            </div>
            <div className="px-4 py-3 flex gap-3">
              <span className="ft-tag shrink-0 mt-0.5">行业</span>
              <p className="text-[var(--fs-small)] text-[var(--ft-slate)] leading-relaxed">
                CPO板块连续3日资金净流入，800G光模块需求Q2有望超预期。头部厂商份额有望进一步提升。
              </p>
            </div>
          </div>
        </section>

        {/* ---- Watchlist ---- */}
        <section className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[var(--fs-small)] font-semibold text-[var(--ft-mid-gray)] uppercase tracking-wide">关注列表</h2>
            <button onClick={() => setSearchOpen(true)}
              className="text-[var(--fs-small)] text-[var(--ft-teal)] hover:underline flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" />添加
            </button>
          </div>
          <div className="bg-[var(--ft-white)] border border-[var(--ft-oyster)]">
            {watchlist.map(item => {
              const isUp = item.price_change_pct >= 0;
              return (
                <a key={item.code} href={`/stock/${item.code}/`}
                  className="block px-4 py-4 hover:bg-[var(--ft-wheat)] border-b border-[var(--ft-oyster)] last:border-0 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-[var(--ft-slate)]">{item.name}</span>
                        <span className="text-[var(--ft-light-gray)] text-[var(--fs-micro)] font-mono">{item.code}</span>
                        {item.active_signals > 0 && (
                          <span className="inline-flex items-center gap-1 bg-[var(--ft-claret)] text-white text-[10px] px-1.5 py-0.5 font-semibold">
                            <Bell className="w-2.5 h-2.5" />{item.active_signals}
                          </span>
                        )}
                        {item.news_count_7d > 5 && (
                          <span className="text-[var(--ft-micro)] text-[var(--ft-light-gray)]">{item.news_count_7d}条资讯</span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-[var(--fs-micro)] text-[var(--ft-light-gray)]">
                        {item.industry_sw2 && <span>{item.industry_sw2}</span>}
                        {item.pe_ttm && <span>PE {item.pe_ttm.toFixed(1)}</span>}
                        {item.market_cap && <span>市值 {formatCap(item.market_cap)}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 ml-4">
                      <div className="text-right">
                        <div className="font-mono text-lg font-semibold text-[var(--ft-slate)]">{formatPrice(item.price)}</div>
                        <div className={`text-[var(--fs-small)] font-medium font-mono flex items-center gap-1 justify-end ${isUp ? 'text-up' : 'text-down'}`}>
                          {isUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                          {formatPct(item.price_change_pct)}
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[var(--ft-oyster)]" />
                    </div>
                  </div>
                </a>
              );
            })}
          </div>
        </section>

        {/* ---- Stats Bar ---- */}
        <section>
          <div className="grid grid-cols-3 border border-[var(--ft-oyster)] bg-[var(--ft-white)]">
            <div className="px-4 py-3 text-center border-r border-[var(--ft-oyster)]">
              <div className="text-xl font-semibold text-[var(--ft-slate)]">1</div>
              <div className="text-[var(--ft-micro)] text-[var(--ft-light-gray)] uppercase tracking-wide mt-0.5">关注标的</div>
            </div>
            <div className="px-4 py-3 text-center border-r border-[var(--ft-oyster)]">
              <div className="text-xl font-semibold text-[var(--ft-claret)]">2</div>
              <div className="text-[var(--ft-micro)] text-[var(--ft-light-gray)] uppercase tracking-wide mt-0.5">活跃信号</div>
            </div>
            <div className="px-4 py-3 text-center">
              <div className="text-xl font-semibold text-[var(--ft-teal)]">12</div>
              <div className="text-[var(--ft-micro)] text-[var(--ft-light-gray)] uppercase tracking-wide mt-0.5">7日资讯</div>
            </div>
          </div>
        </section>

      </main>

      {/* ---- Footer ---- */}
      <footer className="border-t border-[var(--ft-oyster)] mt-8">
        <div className="mx-auto px-[var(--gutter)] py-4 flex items-center justify-between text-[var(--ft-micro)] text-[var(--ft-light-gray)]" style={{maxWidth:'var(--max-width)'}}>
          <span>StockHT — A股投研情报中枢</span>
          <span>T+1 批处理 · 盘前简报 · 信号推送</span>
        </div>
      </footer>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} onSelect={handleAdd} />
    </div>
  );
}
