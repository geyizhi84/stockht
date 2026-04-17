'use client';

import { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft, TrendingUp, TrendingDown, BarChart3, Newspaper,
  Bell, AlertTriangle, Target, Activity
} from 'lucide-react';
import { formatPct, formatPrice, formatCap, priorityLabel, type Signal, type NewsItem, type DailyPrice } from '@/lib/api';

/* ================================================================
   FT Origami Style — Stock Detail Page
   Cream底 #FFF1E5 | Claret #990F3D | Teal #0F839C | Slate #333
   无圆角 / 细线分隔 / 大留白 / MetricWeb Sans + Georgia serif
   ================================================================ */

// ---- Mock Data ----
const MOCK_STOCK = {
  code: '300308', name: '中际旭创', market: 'SZ',
  industry_sw1: '通信', industry_sw2: '通信设备',
  concepts: ['CPO概念', '光模块', 'AI算力', '英伟达概念', '数据中心'],
  price: 135.82, price_change_pct: 2.35, pe_ttm: 28.5, pb: 8.2, roe: 22.3,
  market_cap: 1625.0, price_date: '2026-04-16',
};

const MOCK_PRICES: DailyPrice[] = Array.from({ length: 60 }, (_, i) => {
  const d = new Date('2026-02-16');
  d.setDate(d.getDate() + i);
  const base = 110 + i * 0.4 + Math.sin(i * 0.3) * 8;
  return {
    date: d.toISOString().split('T')[0],
    open: base - Math.random() * 3, high: base + Math.random() * 4,
    low: base - Math.random() * 4, close: base + (Math.random() - 0.45) * 3,
    volume: 80 + Math.random() * 120, turnover: 10 + Math.random() * 15,
  };
});

const MOCK_SIGNALS: Signal[] = [
  { id: 1, stock_id: 1, signal_date: '2026-04-16', signal_type: 'support_near', direction: 'bullish',
    metric_name: '60日均线', metric_value: 128.0, current_price: 135.82, distance_pct: 5.9,
    description: '距60日均线仅5.9%，接近支撑区域，关注企稳信号', push_score: 92 },
  { id: 2, stock_id: 1, signal_date: '2026-04-16', signal_type: 'volume_shrink', direction: 'bullish',
    metric_name: '成交量', metric_value: 85, current_price: 135.82, distance_pct: 0,
    description: '连续2日缩量，较20日均量低15%，卖压减弱', push_score: 75 },
  { id: 3, stock_id: 1, signal_date: '2026-04-15', signal_type: 'resistance_near', direction: 'bearish',
    metric_name: '前高压力位', metric_value: 142.5, current_price: 135.82, distance_pct: 4.9,
    description: '距前高¥142.5仅4.9%，若放量突破则打开上行空间', push_score: 68 },
  { id: 4, stock_id: 1, signal_date: '2026-04-14', signal_type: 'event_price_cross', direction: 'bullish',
    metric_name: '事件+价位交叉', metric_value: 0, current_price: 132.5, distance_pct: 0,
    description: '英伟达800G订单传闻 + 股价接近60日支撑 → 看多信号增强', push_score: 150 },
  { id: 5, stock_id: 1, signal_date: '2026-04-12', signal_type: 'ma_cross', direction: 'bullish',
    metric_name: '5日上穿10日均线', metric_value: 0, current_price: 130.0, distance_pct: 0,
    description: '短期均线金叉，短期趋势偏多', push_score: 55 },
];

const MOCK_NEWS: NewsItem[] = [
  { id: 1, stock_id: 1, source: 'eastmoney', priority: 100, news_type: 'announcement',
    title: '中际旭创：2025年年度报告（更正后）', publish_date: '2026-04-15', sentiment: 1, event_tags: '["业绩超预期"]' },
  { id: 2, stock_id: 1, source: 'eastmoney', priority: 80, news_type: 'news',
    title: '800G光模块Q2订单有望超预期，CPO龙头受益AI算力扩张', publish_date: '2026-04-15', sentiment: 1, event_tags: '["行业利好","订单超预期"]' },
  { id: 3, stock_id: 1, source: 'eastmoney', priority: 80, news_type: 'research',
    title: '中金公司：上调中际旭创目标价至165元，维持买入评级', publish_date: '2026-04-14', sentiment: 1, event_tags: '["研报上调"]' },
  { id: 4, stock_id: 1, source: 'eastmoney', priority: 50, news_type: 'news',
    title: '英伟达CEO黄仁勋：下一代GPU对800G光模块需求将翻倍', publish_date: '2026-04-13', sentiment: 1, event_tags: '["英伟达","需求增长"]' },
  { id: 5, stock_id: 1, source: 'eastmoney', priority: 50, news_type: 'news',
    title: 'CPO板块连续3日资金净流入，主力加仓光模块方向', publish_date: '2026-04-12', sentiment: 1, event_tags: '["资金流入","板块联动"]' },
  { id: 6, stock_id: 1, source: 'eastmoney', priority: 50, news_type: 'news',
    title: '华工科技发布1.6T光模块样品，行业竞争格局分析', publish_date: '2026-04-11', sentiment: 0, event_tags: '["竞争格局","1.6T"]' },
  { id: 7, stock_id: 1, source: 'eastmoney', priority: 80, news_type: 'research',
    title: '国泰君安：光模块行业2026年景气度持续，看好头部厂商份额提升', publish_date: '2026-04-10', sentiment: 1, event_tags: '["行业景气"]' },
  { id: 8, stock_id: 1, source: 'eastmoney', priority: 50, news_type: 'news',
    title: '中际旭创董秘：公司800G产品已批量出货，1.6T研发进展顺利', publish_date: '2026-04-09', sentiment: 1, event_tags: '["产品进展","800G"]' },
];

const MOCK_FINANCIAL = [
  { report_period: '2025Q4', revenue: 308.5, net_profit: 48.2, revenue_yoy: 62.3, net_profit_yoy: 75.8, gross_margin: 33.5, roe: 22.3, eps: 4.01, pe_ttm: 28.5 },
  { report_period: '2025Q3', revenue: 218.7, net_profit: 32.1, revenue_yoy: 58.1, net_profit_yoy: 68.2, gross_margin: 32.8, roe: 18.9, eps: 2.67, pe_ttm: 31.2 },
  { report_period: '2025Q2', revenue: 145.3, net_profit: 20.8, revenue_yoy: 52.4, net_profit_yoy: 61.5, gross_margin: 31.5, roe: 15.2, eps: 1.73, pe_ttm: 35.8 },
  { report_period: '2025Q1', revenue: 68.2, net_profit: 9.1, revenue_yoy: 45.3, net_profit_yoy: 55.1, gross_margin: 30.2, roe: 10.8, eps: 0.76, pe_ttm: 38.2 },
];

interface Peer { code: string; name: string; price: number; pe_ttm: number; roe: number; revenue_yoy: number; market_cap: number; }
const MOCK_PEERS: Peer[] = [
  { code: '300502', name: '新易盛', price: 78.5, pe_ttm: 32.1, roe: 18.5, revenue_yoy: 48.2, market_cap: 520 },
  { code: '688168', name: '联特科技', price: 112.3, pe_ttm: 45.2, roe: 14.8, revenue_yoy: 35.6, market_cap: 180 },
  { code: '300620', name: '光库科技', price: 45.6, pe_ttm: 38.7, roe: 12.1, revenue_yoy: 22.3, market_cap: 95 },
  { code: '002281', name: '光迅科技', price: 32.8, pe_ttm: 25.3, roe: 16.7, revenue_yoy: 28.9, market_cap: 240 },
  { code: '300394', name: '天孚通信', price: 98.5, pe_ttm: 35.8, roe: 20.1, revenue_yoy: 41.2, market_cap: 380 },
];

// ---- FT Colors ----
const FT = {
  cream: '#FFF1E5', white: '#FFFFFF', slate: '#333333', mid: '#666666',
  light: '#999999', oyster: '#F2E8DE', wheat: '#FDF6EC',
  claret: '#990F3D', teal: '#0F839C', mandarin: '#FF883E',
  up: '#CC0000', down: '#008800',
};

// ---- FT Price Chart ----
function FTPriceChart({ prices }: { prices: DailyPrice[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || prices.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const w = rect.width, h = rect.height;
    const pad = { top: 16, right: 56, bottom: 24, left: 8 };
    const cW = w - pad.left - pad.right;
    const cH = h - pad.top - pad.bottom;
    const closes = prices.map(p => p.close);
    const minP = Math.min(...closes) * 0.995;
    const maxP = Math.max(...closes) * 1.005;
    const range = maxP - minP;

    // Background
    ctx.fillStyle = FT.white;
    ctx.fillRect(0, 0, w, h);

    // Grid lines — FT subtle
    ctx.strokeStyle = FT.oyster;
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 4; i++) {
      const y = pad.top + (cH / 4) * i;
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(w - pad.right, y); ctx.stroke();
      ctx.fillStyle = FT.light;
      ctx.font = '11px MetricWeb, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText((maxP - range * (i / 4)).toFixed(1), w - pad.right + 6, y + 4);
    }

    // MA20 — FT Teal
    if (closes.length >= 20) {
      ctx.strokeStyle = FT.teal;
      ctx.lineWidth = 1;
      ctx.setLineDash([]);
      ctx.beginPath();
      for (let i = 19; i < closes.length; i++) {
        const ma = closes.slice(i - 19, i + 1).reduce((a, b) => a + b, 0) / 20;
        const x = pad.left + (i / (closes.length - 1)) * cW;
        const y = pad.top + ((maxP - ma) / range) * cH;
        i === 19 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // MA60 — FT Mandarin
    if (closes.length >= 60) {
      ctx.strokeStyle = FT.mandarin;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      for (let i = 59; i < closes.length; i++) {
        const ma = closes.slice(i - 59, i + 1).reduce((a, b) => a + b, 0) / 60;
        const x = pad.left + (i / (closes.length - 1)) * cW;
        const y = pad.top + ((maxP - ma) / range) * cH;
        i === 59 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Support label
      const ma60 = closes.slice(-60).reduce((a, b) => a + b, 0) / 60;
      const y = pad.top + ((maxP - ma60) / range) * cH;
      ctx.fillStyle = FT.mandarin;
      ctx.font = '10px MetricWeb, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`MA60 ${ma60.toFixed(1)}`, w - pad.right - 2, y - 4);
    }

    // Candlesticks
    const barW = cW / closes.length;
    for (let i = 0; i < prices.length; i++) {
      const p = prices[i];
      const x = pad.left + (i / (closes.length - 1)) * cW;
      const color = i > 0 && p.close >= prices[i - 1].close ? FT.up : FT.down;
      const highY = pad.top + ((maxP - p.high) / range) * cH;
      const lowY = pad.top + ((maxP - p.low) / range) * cH;
      ctx.strokeStyle = color; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(x, highY); ctx.lineTo(x, lowY); ctx.stroke();
      const openY = pad.top + ((maxP - p.open) / range) * cH;
      const closeY = pad.top + ((maxP - p.close) / range) * cH;
      ctx.fillStyle = color;
      ctx.fillRect(x - barW * 0.28, Math.min(openY, closeY), barW * 0.56, Math.max(Math.abs(closeY - openY), 0.8));
    }

    // Current price — FT Claret keyline
    const lastP = closes[closes.length - 1];
    const isUp = closes.length >= 2 && lastP >= closes[closes.length - 2];
    const curY = pad.top + ((maxP - lastP) / range) * cH;
    ctx.strokeStyle = FT.claret; ctx.lineWidth = 0.8; ctx.setLineDash([3, 2]);
    ctx.beginPath(); ctx.moveTo(pad.left, curY); ctx.lineTo(w - pad.right, curY); ctx.stroke();
    ctx.setLineDash([]);
    // Label
    ctx.fillStyle = FT.claret;
    ctx.fillRect(w - pad.right, curY - 8, pad.right, 16);
    ctx.fillStyle = FT.white; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'left';
    ctx.fillText(lastP.toFixed(2), w - pad.right + 4, curY + 3.5);
  }, [prices]);

  return <canvas ref={canvasRef} className="w-full" style={{height: 220}} />;
}

// ---- FT Tabs ----
function FTTabBar({ active, onChange }: { active: string; onChange: (t: string) => void }) {
  const tabs = [
    { id: 'signals', label: '信号', icon: Target, count: 5 },
    { id: 'news', label: '资讯', icon: Newspaper, count: 8 },
    { id: 'financial', label: '财务', icon: BarChart3 },
    { id: 'peers', label: '同行', icon: Activity },
  ];
  return (
    <div className="flex border-b border-[var(--ft-oyster)] bg-[var(--ft-cream)]">
      {tabs.map(t => (
        <button key={t.id} onClick={() => onChange(t.id)}
          className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-[var(--fs-small)] transition-colors relative
            ${active === t.id ? 'font-semibold text-[var(--ft-slate)]' : 'text-[var(--ft-light-gray)] hover:text-[var(--ft-mid-gray)]'}`}>
          <t.icon className="w-3.5 h-3.5" />
          {t.label}
          {t.count != null && (
            <span className={`text-[10px] ml-0.5 ${active === t.id ? 'text-[var(--ft-claret)] font-bold' : 'text-[var(--ft-light-gray)]'}`}>
              {t.count}
            </span>
          )}
          {active === t.id && <span className="absolute bottom-0 left-4 right-4 h-[3px] bg-[var(--ft-claret)]" />}
        </button>
      ))}
    </div>
  );
}

// ---- Signal Card (FT) ----
function FTSignalCard({ signal }: { signal: Signal }) {
  const isBull = signal.direction === 'bullish';
  return (
    <div className={`${isBull ? 'signal-bullish' : 'signal-bearish'} border-b border-[var(--ft-oyster)] last:border-0`}>
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <span className={`text-[var(--fs-micro)] font-bold ${isBull ? 'text-up' : 'text-down'}`}>
            {isBull ? '▲' : '▼'}
          </span>
          <span className="text-[var(--fs-small)] font-semibold text-[var(--ft-slate)]">{signal.metric_name}</span>
        </div>
        <div className="flex items-center gap-2">
          {signal.push_score >= 100 && (
            <span className="text-[10px] font-bold bg-[var(--ft-claret)] text-white px-1.5 py-0.5">紧急</span>
          )}
          <span className="text-[var(--fs-micro)] text-[var(--ft-light-gray)] font-mono">{signal.push_score}</span>
        </div>
      </div>
      <p className="text-[var(--fs-small)] text-[var(--ft-mid-gray)] leading-relaxed mb-1.5">{signal.description}</p>
      <div className="flex items-center gap-3 text-[var(--fs-micro)] text-[var(--ft-light-gray)]">
        <span>{signal.signal_date}</span>
        {signal.distance_pct > 0 && <span>距关键位 {signal.distance_pct.toFixed(1)}%</span>}
      </div>
    </div>
  );
}

// ---- News Item (FT) ----
function FTNewsItem({ item }: { item: NewsItem }) {
  const pl = priorityLabel(item.priority);
  let tags: string[] = [];
  try { tags = item.event_tags ? JSON.parse(item.event_tags) : []; } catch {}
  const typeLabel = item.news_type === 'announcement' ? '公告' : item.news_type === 'research' ? '研报' : '新闻';
  return (
    <div className="px-4 py-3 border-b border-[var(--ft-oyster)] last:border-0 hover:bg-[var(--ft-wheat)] transition-colors">
      <div className="flex items-start gap-3">
        <span className={`${pl.cls} shrink-0 mt-0.5 text-center`}>{pl.text}</span>
        <div className="flex-1 min-w-0">
          <p className="text-[var(--fs-small)] text-[var(--ft-slate)] leading-relaxed">{item.title}</p>
          <div className="flex items-center gap-3 mt-1.5 text-[var(--ft-micro)] text-[var(--ft-light-gray)]">
            <span>{item.publish_date.slice(5)}</span>
            <span>{typeLabel}</span>
          </div>
          {tags.length > 0 && (
            <div className="flex gap-1.5 mt-1.5 flex-wrap">
              {tags.map(tag => <span key={tag} className="ft-tag">{tag}</span>)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---- Financial Table (FT) ----
function FTFinancialTable({ data }: { data: typeof MOCK_FINANCIAL }) {
  const metrics = [
    { label: '营收(亿)', key: 'revenue' as const, fmt: (v: number) => v.toFixed(1) },
    { label: '净利润(亿)', key: 'net_profit' as const, fmt: (v: number) => v.toFixed(1) },
    { label: '营收同比', key: 'revenue_yoy' as const, fmt: formatPct, color: true },
    { label: '净利同比', key: 'net_profit_yoy' as const, fmt: formatPct, color: true },
    { label: '毛利率', key: 'gross_margin' as const, fmt: (v: number) => v.toFixed(1) + '%' },
    { label: 'ROE', key: 'roe' as const, fmt: (v: number) => v.toFixed(1) + '%' },
    { label: 'EPS', key: 'eps' as const, fmt: (v: number) => v.toFixed(2) },
    { label: 'PE(TTM)', key: 'pe_ttm' as const, fmt: (v: number) => v.toFixed(1) },
  ];
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[var(--fs-small)]">
        <thead>
          <tr className="border-b-2 border-[var(--ft-oyster)]">
            <th className="text-left py-2 pr-4 text-[var(--ft-light-gray)] font-semibold text-[var(--fs-micro)] uppercase tracking-wide">指标</th>
            {data.map(d => <th key={d.report_period} className="text-right py-2 px-3 font-semibold text-[var(--fs-micro)] text-[var(--ft-mid-gray)]">{d.report_period}</th>)}
          </tr>
        </thead>
        <tbody>
          {metrics.map(m => (
            <tr key={m.key} className="border-b border-[var(--ft-oyster)] hover:bg-[var(--ft-wheat)] transition-colors">
              <td className="py-2.5 pr-4 text-[var(--ft-mid-gray)]">{m.label}</td>
              {data.map(d => {
                const val = d[m.key];
                return (
                  <td key={d.report_period} className="text-right py-2.5 px-3 font-mono text-[var(--ft-slate)]">
                    {m.color ? <span className={val >= 0 ? 'text-up' : 'text-down'}>{m.fmt(val)}</span> : m.fmt(val)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---- Peer Comparison (FT) ----
function FTPeerCompare({ peers, target }: { peers: Peer[]; target: typeof MOCK_STOCK }) {
  const all: (Peer & { isTarget: boolean })[] = [
    { ...target, revenue_yoy: MOCK_FINANCIAL[0].revenue_yoy, isTarget: true },
    ...peers.map(p => ({ ...p, isTarget: false })),
  ];
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[var(--fs-small)]">
        <thead>
          <tr className="border-b-2 border-[var(--ft-oyster)]">
            <th className="text-left py-2 pr-4 text-[var(--ft-light-gray)] font-semibold text-[var(--fs-micro)] uppercase tracking-wide">公司</th>
            <th className="text-right py-2 px-2 text-[var(--ft-light-gray)] font-semibold text-[var(--fs-micro)]">现价</th>
            <th className="text-right py-2 px-2 text-[var(--ft-light-gray)] font-semibold text-[var(--fs-micro)]">PE</th>
            <th className="text-right py-2 px-2 text-[var(--ft-light-gray)] font-semibold text-[var(--fs-micro)]">ROE</th>
            <th className="text-right py-2 px-2 text-[var(--ft-light-gray)] font-semibold text-[var(--fs-micro)]">营收增速</th>
            <th className="text-right py-2 px-2 text-[var(--ft-light-gray)] font-semibold text-[var(--fs-micro)]">市值</th>
          </tr>
        </thead>
        <tbody>
          {all.map(p => (
            <tr key={p.code} className={`border-b border-[var(--ft-oyster)] transition-colors ${p.isTarget ? 'bg-[var(--ft-wheat)] font-semibold' : 'hover:bg-[var(--ft-wheat)]'}`}>
              <td className="py-2.5 pr-4 text-[var(--ft-slate)]">
                {p.name}
                <span className="text-[var(--ft-light-gray)] text-[var(--fs-micro)] ml-1.5 font-mono">{p.code}</span>
                {p.isTarget && <span className="ml-2 text-[10px] bg-[var(--ft-claret)] text-white px-1.5 py-0.5 font-semibold">当前</span>}
              </td>
              <td className="text-right py-2.5 px-2 font-mono">{p.price.toFixed(2)}</td>
              <td className="text-right py-2.5 px-2 font-mono">{p.pe_ttm.toFixed(1)}</td>
              <td className="text-right py-2.5 px-2 font-mono">{p.roe.toFixed(1)}%</td>
              <td className={`text-right py-2.5 px-2 font-mono ${p.revenue_yoy >= 0 ? 'text-up' : 'text-down'}`}>{formatPct(p.revenue_yoy)}</td>
              <td className="text-right py-2.5 px-2 font-mono">{p.market_cap}亿</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---- Main Component ----
export default function StockDetailClient({ code }: { code: string }) {
  const [tab, setTab] = useState('signals');
  const stock = MOCK_STOCK;
  const isUp = stock.price_change_pct >= 0;

  const highPrioritySignals = MOCK_SIGNALS.filter(s => s.push_score >= 80);

  return (
    <div className="min-h-screen bg-[var(--ft-cream)]">
      {/* ---- Top Bar ---- */}
      <header className="sticky top-0 z-40 bg-[var(--ft-white)] border-b border-[var(--ft-oyster)]">
        <div className="mx-auto flex items-center gap-3 h-12 px-[var(--gutter)]" style={{maxWidth:'var(--max-width)'}}>
          <a href="/" className="text-[var(--ft-light-gray)] hover:text-[var(--ft-slate)] transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </a>
          <span className="font-semibold text-[var(--ft-slate)]">{stock.name}</span>
          <span className="text-[var(--ft-light-gray)] text-[var(--fs-micro)] font-mono">{stock.code}</span>
          <span className="text-[var(--ft-light-gray)] text-[var(--fs-micro)]">{stock.market}</span>
        </div>
      </header>

      <main className="mx-auto px-[var(--gutter)] py-5 space-y-5" style={{maxWidth:'var(--max-width)'}}>

        {/* ---- Price Hero ---- */}
        <section>
          <div className="flex items-baseline justify-between mb-1">
            <div className="flex items-baseline gap-3">
              <span className="text-[32px] font-bold font-mono text-[var(--ft-slate)] leading-none">
                ¥{stock.price.toFixed(2)}
              </span>
              <span className={`text-lg font-semibold flex items-center gap-1 ${isUp ? 'text-up' : 'text-down'}`}>
                {isUp ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                {formatPct(stock.price_change_pct)}
              </span>
            </div>
            <div className="text-right">
              <div className="text-[var(--ft-micro)] text-[var(--ft-light-gray)] uppercase">市值</div>
              <div className="font-semibold text-[var(--ft-slate)]">{formatCap(stock.market_cap)}</div>
            </div>
          </div>
          <div className="text-[var(--ft-micro)] text-[var(--ft-light-gray)]">{stock.price_date} 收盘</div>

          {/* Metric Grid — FT 4-col */}
          <div className="grid grid-cols-4 border border-[var(--ft-oyster)] bg-[var(--ft-white)] mt-4">
            {[
              { label: 'PE (TTM)', value: stock.pe_ttm.toFixed(1) + 'x', sub: '行业中位 32x' },
              { label: 'PB', value: stock.pb.toFixed(1) + 'x', sub: '行业中位 5.8x' },
              { label: 'ROE', value: stock.roe.toFixed(1) + '%', sub: '行业中位 16%' },
              { label: '营收增速', value: formatPct(MOCK_FINANCIAL[0].revenue_yoy), sub: '行业中位 28%' },
            ].map((m, i) => (
              <div key={m.label} className={`py-3 px-3 text-center ${i < 3 ? 'border-r border-[var(--ft-oyster)]' : ''}`}>
                <div className="text-[var(--fs-micro)] text-[var(--ft-light-gray)] uppercase tracking-wide">{m.label}</div>
                <div className="font-semibold font-mono text-base text-[var(--ft-slate)] mt-0.5">{m.value}</div>
                <div className="text-[var(--ft-micro)] text-[var(--ft-light-gray)] mt-0.5">{m.sub}</div>
              </div>
            ))}
          </div>

          {/* Concept Tags */}
          <div className="flex gap-2 mt-3 flex-wrap">
            {stock.concepts.map(c => <span key={c} className="ft-tag">{c}</span>)}
          </div>
        </section>

        {/* ---- Chart ---- */}
        <section className="bg-[var(--ft-white)] border border-[var(--ft-oyster)]">
          <div className="px-4 pt-3 pb-1 flex items-center justify-between">
            <span className="text-[var(--fs-small)] font-semibold text-[var(--ft-slate)]">K线走势 · 60日</span>
            <div className="flex items-center gap-4 text-[var(--fs-micro)] text-[var(--ft-light-gray)]">
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-4 h-[2px]" style={{background: FT.teal}} />
                <span>MA20</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-4 h-[2px] border-t-2 border-dashed" style={{borderColor: FT.mandarin}} />
                <span>MA60</span>
              </span>
            </div>
          </div>
          <div className="px-2 pb-2">
            <FTPriceChart prices={MOCK_PRICES} />
          </div>
        </section>

        {/* ---- Key Signals Banner (FT Claret) ---- */}
        {highPrioritySignals.length > 0 && (
          <section className="border border-[var(--ft-claret)] bg-[var(--ft-wheat)]">
            <div className="px-4 py-2.5 flex items-center gap-2 border-b border-[var(--ft-claret)]">
              <Target className="w-3.5 h-3.5 text-[var(--ft-claret)]" />
              <span className="text-[var(--fs-small)] font-semibold text-[var(--ft-claret)]">今日关键信号</span>
              <span className="text-[var(--fs-micro)] text-[var(--ft-claret)] ml-auto">{highPrioritySignals.length}条高优</span>
            </div>
            <div className="divide-y divide-[var(--ft-oyster)]">
              {highPrioritySignals.map(s => (
                <div key={s.id} className="px-4 py-2.5 flex items-start gap-2.5">
                  <span className={`text-sm font-bold mt-0.5 shrink-0 ${s.direction === 'bullish' ? 'text-up' : 'text-down'}`}>
                    {s.direction === 'bullish' ? '▲' : '▼'}
                  </span>
                  <span className="text-[var(--fs-small)] text-[var(--ft-slate)] leading-relaxed">{s.description}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ---- Tabs Content ---- */}
        <section className="bg-[var(--ft-white)] border border-[var(--ft-oyster)]">
          <FTTabBar active={tab} onChange={setTab} />
          <div className="min-h-[300px]">
            {tab === 'signals' && MOCK_SIGNALS.map(s => <FTSignalCard key={s.id} signal={s} />)}
            {tab === 'news' && MOCK_NEWS.map(n => <FTNewsItem key={n.id} item={n} />)}
            {tab === 'financial' && (
              <div className="p-4">
                <FTFinancialTable data={MOCK_FINANCIAL} />
              </div>
            )}
            {tab === 'peers' && (
              <div className="p-4">
                <FTPeerCompare peers={MOCK_PEERS} target={stock} />
              </div>
            )}
          </div>
        </section>

      </main>

      {/* ---- Footer ---- */}
      <footer className="border-t border-[var(--ft-oyster)] mt-6">
        <div className="mx-auto px-[var(--gutter)] py-4 text-[var(--ft-micro)] text-[var(--ft-light-gray)]" style={{maxWidth:'var(--max-width)'}}>
          {stock.name} · {stock.industry_sw1} · {stock.industry_sw2}
        </div>
      </footer>
    </div>
  );
}
