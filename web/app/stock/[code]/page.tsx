'use client';

import { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft, TrendingUp, TrendingDown, BarChart3, Newspaper,
  Bell, AlertTriangle, Target, Activity, ChevronDown, ExternalLink
} from 'lucide-react';
import { formatPct, formatPrice, formatCap, priorityLabel, directionColor, directionIcon, type Signal, type NewsItem, type DailyPrice } from '@/lib/api';

// ---- Mock Data: 中际旭创 300308 ----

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
    open: base - Math.random() * 3,
    high: base + Math.random() * 4,
    low: base - Math.random() * 4,
    close: base + (Math.random() - 0.45) * 3,
    volume: 80 + Math.random() * 120,
    turnover: 10 + Math.random() * 15,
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
    title: '中际旭创：2025年年度报告（更正后）', publish_date: '2026-04-15', sentiment: 1,
    event_tags: '["业绩超预期"]' },
  { id: 2, stock_id: 1, source: 'eastmoney', priority: 80, news_type: 'news',
    title: '800G光模块Q2订单有望超预期，CPO龙头受益AI算力扩张', publish_date: '2026-04-15', sentiment: 1,
    event_tags: '["行业利好","订单超预期"]' },
  { id: 3, stock_id: 1, source: 'eastmoney', priority: 80, news_type: 'research',
    title: '中金公司：上调中际旭创目标价至165元，维持买入评级', publish_date: '2026-04-14', sentiment: 1,
    event_tags: '["研报上调"]' },
  { id: 4, stock_id: 1, source: 'eastmoney', priority: 50, news_type: 'news',
    title: '英伟达CEO黄仁勋：下一代GPU对800G光模块需求将翻倍', publish_date: '2026-04-13', sentiment: 1,
    event_tags: '["英伟达","需求增长"]' },
  { id: 5, stock_id: 1, source: 'eastmoney', priority: 50, news_type: 'news',
    title: 'CPO板块连续3日资金净流入，主力加仓光模块方向', publish_date: '2026-04-12', sentiment: 1,
    event_tags: '["资金流入","板块联动"]' },
  { id: 6, stock_id: 1, source: 'eastmoney', priority: 50, news_type: 'news',
    title: '华工科技发布1.6T光模块样品，行业竞争格局分析', publish_date: '2026-04-11', sentiment: 0,
    event_tags: '["竞争格局","1.6T"]' },
  { id: 7, stock_id: 1, source: 'eastmoney', priority: 80, news_type: 'research',
    title: '国泰君安：光模块行业2026年景气度持续，看好头部厂商份额提升', publish_date: '2026-04-10', sentiment: 1,
    event_tags: '["行业景气"]' },
  { id: 8, stock_id: 1, source: 'eastmoney', priority: 50, news_type: 'news',
    title: '中际旭创董秘：公司800G产品已批量出货，1.6T研发进展顺利', publish_date: '2026-04-09', sentiment: 1,
    event_tags: '["产品进展","800G"]' },
];

const MOCK_FINANCIAL = [
  { report_period: '2025Q4', revenue: 308.5, net_profit: 48.2, revenue_yoy: 62.3, net_profit_yoy: 75.8, gross_margin: 33.5, roe: 22.3, eps: 4.01, pe_ttm: 28.5 },
  { report_period: '2025Q3', revenue: 218.7, net_profit: 32.1, revenue_yoy: 58.1, net_profit_yoy: 68.2, gross_margin: 32.8, roe: 18.9, eps: 2.67, pe_ttm: 31.2 },
  { report_period: '2025Q2', revenue: 145.3, net_profit: 20.8, revenue_yoy: 52.4, net_profit_yoy: 61.5, gross_margin: 31.5, roe: 15.2, eps: 1.73, pe_ttm: 35.8 },
  { report_period: '2025Q1', revenue: 68.2, net_profit: 9.1, revenue_yoy: 45.3, net_profit_yoy: 55.1, gross_margin: 30.2, roe: 10.8, eps: 0.76, pe_ttm: 38.2 },
];

const MOCK_PEERS = [
  { code: '300502', name: '新易盛', price: 78.5, pe_ttm: 32.1, roe: 18.5, revenue_yoy: 48.2, market_cap: 520 },
  { code: '688168', name: '联特科技', price: 112.3, pe_ttm: 45.2, roe: 14.8, revenue_yoy: 35.6, market_cap: 180 },
  { code: '300620', name: '光库科技', price: 45.6, pe_ttm: 38.7, roe: 12.1, revenue_yoy: 22.3, market_cap: 95 },
  { code: '002281', name: '光迅科技', price: 32.8, pe_ttm: 25.3, roe: 16.7, revenue_yoy: 28.9, market_cap: 240 },
  { code: '300394', name: '天孚通信', price: 98.5, pe_ttm: 35.8, roe: 20.1, revenue_yoy: 41.2, market_cap: 380 },
];

// ---- Price Chart Component ----
function PriceChart({ prices }: { prices: DailyPrice[] }) {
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
    const pad = { top: 20, right: 60, bottom: 30, left: 10 };
    const chartW = w - pad.left - pad.right;
    const chartH = h - pad.top - pad.bottom;

    const closes = prices.map(p => p.close);
    const minP = Math.min(...closes) * 0.995;
    const maxP = Math.max(...closes) * 1.005;

    // Grid
    ctx.strokeStyle = '#f5f5f4';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = pad.top + (chartH / 4) * i;
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(w - pad.right, y); ctx.stroke();
      ctx.fillStyle = '#a8a29e'; ctx.font = '11px monospace'; ctx.textAlign = 'left';
      ctx.fillText((maxP - (maxP - minP) * (i / 4)).toFixed(1), w - pad.right + 5, y + 4);
    }

    // 20MA line
    if (closes.length >= 20) {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      for (let i = 19; i < closes.length; i++) {
        const ma = closes.slice(i - 19, i + 1).reduce((a, b) => a + b, 0) / 20;
        const x = pad.left + ((i / (closes.length - 1)) * chartW);
        const y = pad.top + ((maxP - ma) / (maxP - minP)) * chartH;
        i === 19 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 60MA line
    if (closes.length >= 60) {
      ctx.strokeStyle = '#8b5cf6';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      for (let i = 59; i < closes.length; i++) {
        const ma = closes.slice(i - 59, i + 1).reduce((a, b) => a + b, 0) / 60;
        const x = pad.left + ((i / (closes.length - 1)) * chartW);
        const y = pad.top + ((maxP - ma) / (maxP - minP)) * chartH;
        i === 59 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Support line (60MA current value)
    if (closes.length >= 60) {
      const ma60 = closes.slice(-60).reduce((a, b) => a + b, 0) / 60;
      const y = pad.top + ((maxP - ma60) / (maxP - minP)) * chartH;
      ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 0.5; ctx.setLineDash([2, 4]);
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(w - pad.right, y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#dc2626'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'right';
      ctx.fillText(`支撑 ¥${ma60.toFixed(1)}`, w - pad.right - 2, y - 4);
    }

    // Candlesticks
    const barW = chartW / closes.length;
    const lastPrice = closes[closes.length - 1];
    const isUp = closes.length >= 2 && lastPrice >= closes[closes.length - 2];

    for (let i = 0; i < prices.length; i++) {
      const p = prices[i];
      const x = pad.left + (i / (closes.length - 1)) * chartW;
      const color = i > 0 && p.close >= prices[i - 1].close ? '#dc2626' : '#16a34a';

      // Wick
      const highY = pad.top + ((maxP - p.high) / (maxP - minP)) * chartH;
      const lowY = pad.top + ((maxP - p.low) / (maxP - minP)) * chartH;
      ctx.strokeStyle = color; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, highY); ctx.lineTo(x, lowY); ctx.stroke();

      // Body
      const openY = pad.top + ((maxP - p.open) / (maxP - minP)) * chartH;
      const closeY = pad.top + ((maxP - p.close) / (maxP - minP)) * chartH;
      ctx.fillStyle = color;
      const bodyTop = Math.min(openY, closeY);
      const bodyH = Math.max(Math.abs(closeY - openY), 1);
      ctx.fillRect(x - barW * 0.3, bodyTop, barW * 0.6, bodyH);
    }

    // Current price line
    const curY = pad.top + ((maxP - lastPrice) / (maxP - minP)) * chartH;
    ctx.strokeStyle = isUp ? '#dc2626' : '#16a34a';
    ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(pad.left, curY); ctx.lineTo(w - pad.right, curY); ctx.stroke();
    ctx.setLineDash([]);

    // Price label
    ctx.fillStyle = isUp ? '#dc2626' : '#16a34a';
    ctx.fillRect(w - pad.right, curY - 9, pad.right, 18);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'left';
    ctx.fillText(lastPrice.toFixed(2), w - pad.right + 4, curY + 4);

  }, [prices]);

  return <canvas ref={canvasRef} className="w-full h-64" style={{ imageRendering: 'auto' }} />;
}

// ---- Signal Card ----
function SignalCard({ signal }: { signal: Signal }) {
  const dirClass = signal.direction === 'bullish' ? 'signal-bullish' : signal.direction === 'bearish' ? 'signal-bearish' : 'signal-neutral';

  return (
    <div className={`${dirClass} rounded-lg p-3`}>
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <span className={`text-base font-bold ${directionColor(signal.direction)}`}>
            {directionIcon(signal.direction)}
          </span>
          <span className="font-medium text-sm">{signal.metric_name}</span>
        </div>
        <div className="flex items-center gap-2">
          {signal.push_score >= 100 && <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />}
          <span className="text-xs text-stone-400">评分 {signal.push_score}</span>
        </div>
      </div>
      <p className="text-sm text-stone-700">{signal.description}</p>
      <div className="flex items-center gap-3 mt-2 text-xs text-stone-400">
        <span>{signal.signal_date}</span>
        {signal.distance_pct > 0 && <span>距关键位 {signal.distance_pct.toFixed(1)}%</span>}
        {signal.current_price && <span>当前 ¥{signal.current_price.toFixed(2)}</span>}
      </div>
    </div>
  );
}

// ---- News Item ----
function NewsItemRow({ item }: { item: NewsItem }) {
  const pl = priorityLabel(item.priority);

  return (
    <div className="flex items-start gap-3 py-3 border-b border-stone-50 last:border-0">
      <span className={`${pl.cls} text-xs font-bold px-1.5 py-0.5 rounded shrink-0 mt-0.5`}>{pl.text}</span>
      <div className="flex-1 min-w-0">
        <div className="text-sm leading-relaxed">{item.title}</div>
        <div className="flex items-center gap-3 mt-1 text-xs text-stone-400">
          <span>{item.publish_date.slice(5)}</span>
          <span className="capitalize">{item.news_type === 'announcement' ? '公告' : item.news_type === 'research' ? '研报' : '新闻'}</span>
          {item.source && <span>{item.source}</span>}
        </div>
        {item.event_tags && JSON.parse(item.event_tags).length > 0 && (
          <div className="flex gap-1.5 mt-1.5 flex-wrap">
            {JSON.parse(item.event_tags).map((tag: string) => (
              <span key={tag} className="bg-stone-100 text-stone-500 text-xs px-2 py-0.5 rounded-full">{tag}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ---- Financial Table ----
function FinancialTable({ data }: { data: typeof MOCK_FINANCIAL }) {
  const metrics = [
    { label: '营收(亿)', key: 'revenue', fmt: (v: number) => v.toFixed(1) },
    { label: '净利润(亿)', key: 'net_profit', fmt: (v: number) => v.toFixed(1) },
    { label: '营收同比', key: 'revenue_yoy', fmt: formatPct, color: true },
    { label: '净利润同比', key: 'net_profit_yoy', fmt: formatPct, color: true },
    { label: '毛利率', key: 'gross_margin', fmt: (v: number) => v.toFixed(1) + '%' },
    { label: 'ROE', key: 'roe', fmt: (v: number) => v.toFixed(1) + '%' },
    { label: 'EPS', key: 'eps', fmt: (v: number) => v.toFixed(2) },
    { label: 'PE(TTM)', key: 'pe_ttm', fmt: (v: number) => v.toFixed(1) },
  ];

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-stone-200">
            <th className="text-left py-2 pr-4 text-stone-400 font-medium text-xs">指标</th>
            {data.map(d => (
              <th key={d.report_period} className="text-right py-2 px-3 font-medium text-xs text-stone-500">{d.report_period}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {metrics.map(m => (
            <tr key={m.key} className="border-b border-stone-50">
              <td className="py-2 pr-4 text-stone-500">{m.label}</td>
              {data.map(d => {
                const val = d[m.key as keyof typeof d] as number;
                const isBest = m.key === 'revenue_yoy' || m.key === 'net_profit_yoy'
                  ? val === Math.max(...data.map(x => x[m.key as keyof typeof x] as number))
                  : false;
                return (
                  <td key={d.report_period} className={`text-right py-2 px-3 font-mono ${isBest ? 'text-green-600 font-semibold' : ''}`}>
                    {m.color ? (
                      <span className={val >= 0 ? 'text-red-600' : 'text-green-600'}>{m.fmt(val)}</span>
                    ) : (
                      m.fmt(val)
                    )}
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

// ---- Peer Comparison ----
function PeerCompare({ peers, target }: { peers: typeof MOCK_PEERS; target: typeof MOCK_STOCK }) {
  const all = [
    { code: target.code, name: target.name, price: target.price, pe_ttm: target.pe_ttm, roe: target.roe, revenue_yoy: MOCK_FINANCIAL[0].revenue_yoy, isTarget: true },
    ...peers.map(p => ({ ...p, isTarget: false })),
  ];

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-stone-200">
            <th className="text-left py-2 pr-4 text-stone-400 font-medium text-xs">公司</th>
            <th className="text-right py-2 px-2 text-stone-400 font-medium text-xs">现价</th>
            <th className="text-right py-2 px-2 text-stone-400 font-medium text-xs">PE</th>
            <th className="text-right py-2 px-2 text-stone-400 font-medium text-xs">ROE</th>
            <th className="text-right py-2 px-2 text-stone-400 font-medium text-xs">营收增速</th>
            <th className="text-right py-2 px-2 text-stone-400 font-medium text-xs">市值(亿)</th>
          </tr>
        </thead>
        <tbody>
          {all.map(p => (
            <tr key={p.code} className={`border-b border-stone-50 ${p.isTarget ? 'bg-blue-50/50 font-medium' : ''}`}>
              <td className="py-2.5 pr-4">
                {p.name}
                <span className="text-stone-400 text-xs ml-1.5 font-mono">{p.code}</span>
                {p.isTarget && <span className="ml-2 text-xs bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded">当前</span>}
              </td>
              <td className="text-right py-2.5 px-2 font-mono">{p.price?.toFixed(2)}</td>
              <td className="text-right py-2.5 px-2 font-mono">{p.pe_ttm?.toFixed(1)}</td>
              <td className="text-right py-2.5 px-2 font-mono">{p.roe?.toFixed(1)}%</td>
              <td className={`text-right py-2.5 px-2 font-mono ${(p.revenue_yoy ?? 0) >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                {p.revenue_yoy ? formatPct(p.revenue_yoy) : '-'}
              </td>
              <td className="text-right py-2.5 px-2 font-mono">{p.market_cap}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---- Tabs ----
function TabBar({ active, onChange }: { active: string; onChange: (t: string) => void }) {
  const tabs = [
    { id: 'signals', label: '信号', icon: Target, count: 5 },
    { id: 'news', label: '资讯', icon: Newspaper, count: 8 },
    { id: 'financial', label: '财务', icon: BarChart3 },
    { id: 'peers', label: '同行', icon: Activity },
  ];

  return (
    <div className="flex border-b border-stone-200 bg-white sticky top-0 z-10">
      {tabs.map(t => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-sm font-medium transition-colors relative ${
            active === t.id ? 'text-stone-900' : 'text-stone-400 hover:text-stone-600'
          }`}
        >
          <t.icon className="w-4 h-4" />
          {t.label}
          {t.count && (
            <span className={`text-xs px-1.5 py-0.5 rounded-full ${active === t.id ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-500'}`}>
              {t.count}
            </span>
          )}
          {active === t.id && (
            <span className="absolute bottom-0 left-1/4 right-1/4 h-0.5 bg-stone-900 rounded-full" />
          )}
        </button>
      ))}
    </div>
  );
}

// ---- Main Page ----
export default function StockDetailPage() {
  const [tab, setTab] = useState('signals');
  const stock = MOCK_STOCK;
  const isUp = stock.price_change_pct >= 0;

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-stone-200">
        <div className="max-w-3xl mx-auto px-4 h-12 flex items-center gap-3">
          <a href="/" className="flex items-center gap-1 text-stone-500 hover:text-stone-700">
            <ArrowLeft className="w-5 h-5" />
          </a>
          <span className="font-bold">{stock.name}</span>
          <span className="text-stone-400 font-mono text-sm">{stock.code}</span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-3 space-y-3">
        {/* Price Header */}
        <div className="bg-white rounded-xl border border-stone-200 p-4">
          <div className="flex items-end justify-between mb-3">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold font-mono">¥{stock.price.toFixed(2)}</span>
                <span className={`text-lg font-semibold flex items-center gap-1 ${isUp ? 'text-red-600' : 'text-green-600'}`}>
                  {isUp ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                  {formatPct(stock.price_change_pct)}
                </span>
              </div>
              <div className="text-xs text-stone-400 mt-1">{stock.price_date} 收盘</div>
            </div>
            <div className="text-right">
              <div className="text-xs text-stone-400">市值</div>
              <div className="font-semibold">{formatCap(stock.market_cap)}</div>
            </div>
          </div>

          {/* Valuation Row */}
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: 'PE(TTM)', value: stock.pe_ttm?.toFixed(1) + 'x', sub: '行业中位32x' },
              { label: 'PB', value: stock.pb?.toFixed(1) + 'x', sub: '行业中位5.8x' },
              { label: 'ROE', value: stock.roe?.toFixed(1) + '%', sub: '行业中位16%' },
              { label: '营收增速', value: formatPct(MOCK_FINANCIAL[0].revenue_yoy), sub: '行业中位28%' },
            ].map(m => (
              <div key={m.label} className="bg-stone-50 rounded-lg p-2.5 text-center">
                <div className="text-xs text-stone-400">{m.label}</div>
                <div className="font-semibold font-mono text-base mt-0.5">{m.value}</div>
                <div className="text-xs text-stone-400 mt-0.5">{m.sub}</div>
              </div>
            ))}
          </div>

          {/* Concept Tags */}
          <div className="flex gap-1.5 mt-3 flex-wrap">
            {stock.concepts.map(c => (
              <span key={c} className="bg-stone-100 text-stone-500 text-xs px-2 py-1 rounded-full">{c}</span>
            ))}
          </div>
        </div>

        {/* Chart */}
        <div className="bg-white rounded-xl border border-stone-200 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">K线走势 (60日)</span>
            <div className="flex items-center gap-3 text-xs text-stone-400">
              <span className="flex items-center gap-1"><span className="w-4 h-0.5 bg-yellow-500 inline-block" style={{ borderTop: '2px dashed #f59e0b' }}></span> MA20</span>
              <span className="flex items-center gap-1"><span className="w-4 h-0.5 bg-purple-500 inline-block" style={{ borderTop: '2px dashed #8b5cf6' }}></span> MA60</span>
              <span className="flex items-center gap-1"><span className="w-4 h-0.5 bg-red-500 inline-block" style={{ borderTop: '2px dashed #dc2626' }}></span> 支撑</span>
            </div>
          </div>
          <PriceChart prices={MOCK_PRICES} />
        </div>

        {/* Key Signals Banner */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Target className="w-4 h-4 text-amber-600" />
            <span className="font-medium text-sm text-amber-800">今日关键信号</span>
            <span className="bg-amber-200 text-amber-800 text-xs px-1.5 py-0.5 rounded-full font-bold">{MOCK_SIGNALS.filter(s => s.push_score >= 80).length}条高优</span>
          </div>
          <div className="space-y-2">
            {MOCK_SIGNALS.filter(s => s.push_score >= 80).map(s => (
              <div key={s.id} className="flex items-start gap-2">
                <span className={`text-sm font-bold mt-0.5 ${directionColor(s.direction)}`}>{directionIcon(s.direction)}</span>
                <span className="text-sm text-amber-900">{s.description}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
          <TabBar active={tab} onChange={setTab} />
          <div className="p-4">
            {tab === 'signals' && MOCK_SIGNALS.map(s => <SignalCard key={s.id} signal={s} />)}
            {tab === 'news' && MOCK_NEWS.map(n => <NewsItemRow key={n.id} item={n} />)}
            {tab === 'financial' && <FinancialTable data={MOCK_FINANCIAL} />}
            {tab === 'peers' && <PeerCompare peers={MOCK_PEERS} target={stock} />}
          </div>
        </div>
      </main>
    </div>
  );
}
