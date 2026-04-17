'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Search, Plus, X, TrendingUp, TrendingDown, Bell, ChevronRight, AlertCircle, Clock } from 'lucide-react';
import { api, formatPct, formatPrice, formatCap, type WatchlistItem, type Stock } from '@/lib/api';

/* ================================================================
   StockHT 首页 — FT Origami Design (Pure CSS)
   ================================================================ */

const MOCK_WATCHLIST: WatchlistItem[] = [
  { id: 1, code: '300308', name: '中际旭创', market: 'SZ',
    aliases: '[]', industry_sw1: '通信', industry_sw2: '通信设备',
    concepts: '["CPO概念","光模块","AI算力"]',
    price: 135.82, price_change_pct: 2.35, pe_ttm: 28.5, pb: 8.2, roe: 22.3,
    market_cap: 1625.0, price_date: '2026-04-16',
    added_at: '2026-04-17', alert_sensitivity: 'normal', news_count_7d: 12, active_signals: 2 },
];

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
    <div className="ft-backdrop" onClick={onClose}>
      <div className="ft-modal" onClick={e => e.stopPropagation()}>
        <div className="ft-flex ft-items-center ft-border-b ft-px-4 ft-py-3">
          <Search style={{width:16,height:16,color:'#999',marginRight:12,flexShrink:0}} />
          <input ref={inputRef} value={query} onChange={e => setQuery(e.target.value)}
            placeholder="股票代码 / 名称 / 概念"
            style={{flex:1,fontSize:16,outline:'none',background:'transparent',color:'#333'}}
            onKeyDown={e => e.key === 'Escape' && onClose()} />
          <button onClick={onClose} style={{color:'#999',marginLeft:8,padding:4}}>
            <X style={{width:16,height:16}} />
          </button>
        </div>
        <div style={{maxHeight:288,overflowY:'auto'}}>
          {results.map(s => (
            <button key={s.code} onClick={() => { onSelect(s); onClose(); }}
              className="ft-flex ft-justify-between ft-px-4 ft-py-3 ft-hover-wheat ft-border-b ft-transition"
              style={{width:'100%',textAlign:'left',display:'flex'}}>
              <div>
                <span className="ft-h3">{s.name}</span>
                <span className="ft-small ft-mono" style={{marginLeft:8}}>{s.code}</span>
              </div>
              <div className="ft-mono" style={{textAlign:'right'}}>
                <span style={{color:'#333'}}>{formatPrice(s.price)}</span>
                <span className={s.price_change_pct >= 0 ? 'ft-text-up' : 'ft-text-down'} style={{marginLeft:8,fontSize:14}}>{formatPct(s.price_change_pct)}</span>
              </div>
            </button>
          ))}
          {query.length > 0 && results.length === 0 && (
            <div style={{padding:'32px 16px',textAlign:'center',color:'#999',fontSize:14}}>未找到相关股票</div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const [searchOpen, setSearchOpen] = useState(false);

  const handleAdd = async (stock: Stock) => {
    try { await api.addToWatchlist(stock.code); window.location.href = `/stock/${stock.code}/`; } catch {}
  };

  return (
    <div className="ft-min-h-screen ft-bg-cream">
      {/* Top Bar */}
      <header className="ft-sticky-top ft-bg-white ft-border-b">
        <div className="ft-container ft-flex ft-items-center ft-justify-between ft-h-12">
          <div className="ft-flex ft-items-center ft-gap-3">
            <h1 className="ft-h1">StockHT</h1>
            <span className="ft-small ft-hide-sm" style={{letterSpacing:'0.1em',textTransform:'uppercase'}}>投研情报中枢</span>
          </div>
          <button onClick={() => setSearchOpen(true)}
            className="ft-flex ft-items-center ft-gap-2 ft-hover-wheat ft-transition"
            style={{padding:'6px 12px',background:'#FDF6EC',fontSize:14,color:'#666'}}>
            <Search style={{width:14,height:14}} />
            <span className="ft-hide-sm">添加标的</span>
          </button>
        </div>
      </header>

      <main className="ft-container ft-py-6">
        {/* Briefing */}
        <section className="ft-mb-6">
          <div className="ft-flex ft-items-center ft-gap-2 ft-mb-3">
            <AlertCircle style={{width:14,height:14,color:'#990F3D'}} />
            <h2 className="ft-h2 ft-text-claret">盘前简报</h2>
            <span className="ft-micro ft-flex ft-items-center ft-ml-auto ft-gap-1">
              <Clock style={{width:12,height:12}} />2026-04-17
            </span>
          </div>
          <div className="ft-bg-white ft-border">
            <div className="ft-flex ft-gap-3 ft-px-4 ft-py-3 ft-border-b">
              <span className="ft-tag ft-shrink-0" style={{marginTop:2}}>旭创</span>
              <p className="ft-body">中际旭创 ¥135.82，距60日均线(¥128)仅5.9%，缩量接近支撑区域。本周英伟达新订单传闻提供基本面支撑。</p>
            </div>
            <div className="ft-flex ft-gap-3 ft-px-4 ft-py-3">
              <span className="ft-tag ft-shrink-0" style={{marginTop:2}}>行业</span>
              <p className="ft-body">CPO板块连续3日资金净流入，800G光模块需求Q2有望超预期。头部厂商份额有望进一步提升。</p>
            </div>
          </div>
        </section>

        {/* Watchlist */}
        <section className="ft-mb-6">
          <div className="ft-flex ft-justify-between ft-items-center ft-mb-3">
            <h2 className="ft-h2">关注列表</h2>
            <button onClick={() => setSearchOpen(true)}
              className="ft-hover-underline ft-transition ft-flex ft-items-center ft-gap-1"
              style={{fontSize:14,color:'#0F839C'}}>
              <Plus style={{width:14,height:14}} />添加
            </button>
          </div>
          <div className="ft-bg-white ft-border">
            <a href="/stock/300308/"
              className="ft-hover-wheat ft-transition"
              style={{display:'block',padding:'16px',borderBottom:'1px solid #F2E8DE'}}>
              <div className="ft-flex ft-justify-between ft-items-center">
                <div className="ft-flex-1" style={{minWidth:0}}>
                  <div className="ft-flex ft-items-center ft-gap-2 ft-mb-1">
                    <span className="ft-h3">中际旭创</span>
                    <span className="ft-micro ft-mono">300308</span>
                    <span className="ft-inline-flex ft-items-center ft-gap-1"
                      style={{background:'#990F3D',color:'#FFF',fontSize:10,padding:'2px 6px',fontWeight:600}}>
                      <Bell style={{width:10,height:10}} />2
                    </span>
                    <span className="ft-small">12条资讯</span>
                  </div>
                  <div className="ft-flex ft-items-center ft-gap-3 ft-small">
                    <span>通信设备</span>
                    <span>PE 28.5</span>
                    <span>市值 1625亿</span>
                  </div>
                </div>
                <div className="ft-flex ft-items-center ft-gap-3" style={{marginLeft:16}}>
                  <div style={{textAlign:'right'}}>
                    <div className="ft-mono ft-h1">135.82</div>
                    <div className={`ft-flex ft-items-center ft-gap-1 ${MOCK_WATCHLIST[0].price_change_pct >= 0 ? 'ft-text-up' : 'ft-text-down'}`}
                      style={{justifyContent:'flex-end',fontSize:14,fontWeight:500}}>
                      <TrendingUp style={{width:12,height:12}} />+2.35%
                    </div>
                  </div>
                  <ChevronRight style={{width:16,height:16,color:'#F2E8DE'}} />
                </div>
              </div>
            </a>
          </div>
        </section>

        {/* Stats */}
        <section>
          <div className="ft-grid ft-grid-cols-3 ft-border ft-bg-white">
            <div className="ft-metric-box ft-border-b">
              <div style={{fontSize:20,fontWeight:600,color:'#333'}}>1</div>
              <div className="ft-micro" style={{textTransform:'uppercase',letterSpacing:'0.05em',marginTop:2}}>关注标的</div>
            </div>
            <div className="ft-metric-box ft-border-b">
              <div style={{fontSize:20,fontWeight:600,color:'#990F3D'}}>2</div>
              <div className="ft-micro" style={{textTransform:'uppercase',letterSpacing:'0.05em',marginTop:2}}>活跃信号</div>
            </div>
            <div className="ft-metric-box ft-border-b">
              <div style={{fontSize:20,fontWeight:600,color:'#0F839C'}}>12</div>
              <div className="ft-micro" style={{textTransform:'uppercase',letterSpacing:'0.05em',marginTop:2}}>7日资讯</div>
            </div>
          </div>
        </section>
      </main>

      <footer className="ft-border-t ft-mt-8">
        <div className="ft-container ft-py-4 ft-flex ft-justify-between ft-small" style={{color:'#999'}}>
          <span>StockHT — A股投研情报中枢</span>
          <span>T+1 批处理 · 盘前简报 · 信号推送</span>
        </div>
      </footer>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} onSelect={handleAdd} />
    </div>
  );
}
