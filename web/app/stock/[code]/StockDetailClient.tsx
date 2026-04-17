'use client';

import { useState, useEffect, useRef } from 'react';
import { ArrowLeft, TrendingUp, TrendingDown, BarChart3, Newspaper, Target, Activity } from 'lucide-react';
import { formatPct, formatPrice, formatCap, priorityLabel, type Signal, type NewsItem, type DailyPrice } from '@/lib/api';

/* ================================================================
   StockHT Stock Detail — FT Origami (Pure CSS)
   ================================================================ */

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

// ---- K-Line Chart ----
function FTChart({ prices }: { prices: DailyPrice[] }) {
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

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#F2E8DE'; ctx.lineWidth = 0.5;
    for (let i = 0; i <= 4; i++) {
      const y = pad.top + (cH / 4) * i;
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(w - pad.right, y); ctx.stroke();
      ctx.fillStyle = '#999'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText((maxP - range * (i / 4)).toFixed(1), w - pad.right + 6, y + 4);
    }

    if (closes.length >= 20) {
      ctx.strokeStyle = '#0F839C'; ctx.lineWidth = 1; ctx.setLineDash([]);
      ctx.beginPath();
      for (let i = 19; i < closes.length; i++) {
        const ma = closes.slice(i - 19, i + 1).reduce((a, b) => a + b, 0) / 20;
        const x = pad.left + (i / (closes.length - 1)) * cW;
        const y = pad.top + ((maxP - ma) / range) * cH;
        i === 19 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    if (closes.length >= 60) {
      ctx.strokeStyle = '#FF883E'; ctx.lineWidth = 1; ctx.setLineDash([4, 3]);
      ctx.beginPath();
      for (let i = 59; i < closes.length; i++) {
        const ma = closes.slice(i - 59, i + 1).reduce((a, b) => a + b, 0) / 60;
        const x = pad.left + (i / (closes.length - 1)) * cW;
        const y = pad.top + ((maxP - ma) / range) * cH;
        i === 59 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke(); ctx.setLineDash([]);
      const ma60 = closes.slice(-60).reduce((a, b) => a + b, 0) / 60;
      const y = pad.top + ((maxP - ma60) / range) * cH;
      ctx.fillStyle = '#FF883E'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right';
      ctx.fillText(`MA60 ${ma60.toFixed(1)}`, w - pad.right - 2, y - 4);
    }

    const barW = cW / closes.length;
    for (let i = 0; i < prices.length; i++) {
      const p = prices[i];
      const x = pad.left + (i / (closes.length - 1)) * cW;
      const color = i > 0 && p.close >= prices[i - 1].close ? '#CC0000' : '#008800';
      const highY = pad.top + ((maxP - p.high) / range) * cH;
      const lowY = pad.top + ((maxP - p.low) / range) * cH;
      ctx.strokeStyle = color; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(x, highY); ctx.lineTo(x, lowY); ctx.stroke();
      const openY = pad.top + ((maxP - p.open) / range) * cH;
      const closeY = pad.top + ((maxP - p.close) / range) * cH;
      ctx.fillStyle = color;
      ctx.fillRect(x - barW * 0.28, Math.min(openY, closeY), barW * 0.56, Math.max(Math.abs(closeY - openY), 0.8));
    }

    const lastP = closes[closes.length - 1];
    const curY = pad.top + ((maxP - lastP) / range) * cH;
    ctx.strokeStyle = '#990F3D'; ctx.lineWidth = 0.8; ctx.setLineDash([3, 2]);
    ctx.beginPath(); ctx.moveTo(pad.left, curY); ctx.lineTo(w - pad.right, curY); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#990F3D';
    ctx.fillRect(w - pad.right, curY - 8, pad.right, 16);
    ctx.fillStyle = '#FFF'; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'left';
    ctx.fillText(lastP.toFixed(2), w - pad.right + 4, curY + 3.5);
  }, [prices]);

  return <canvas ref={canvasRef} style={{width:'100%',height:220}} />;
}

// ---- Tab Bar ----
function FTTabBar({ active, onChange }: { active: string; onChange: (t: string) => void }) {
  const tabs = [
    { id: 'signals', label: '信号', icon: Target, count: 5 },
    { id: 'news', label: '资讯', icon: Newspaper, count: 8 },
    { id: 'financial', label: '财务', icon: BarChart3 },
    { id: 'peers', label: '同行', icon: Activity },
  ];
  return (
    <div className="ft-tab-bar">
      {tabs.map(t => (
        <button key={t.id} onClick={() => onChange(t.id)}
          className={`ft-tab ${active === t.id ? 'ft-tab-active' : ''}`}>
          <t.icon style={{width:14,height:14}} />
          {t.label}
          {t.count != null && (
            <span style={{fontSize:10,marginLeft:2,color:active === t.id ? '#990F3D' : '#999',fontWeight:active === t.id ? 700 : 400}}>
              {t.count}
            </span>
          )}
          {active === t.id && <span className="ft-tab-indicator" />}
        </button>
      ))}
    </div>
  );
}

// ---- Signal Card ----
function FTSignal({ signal }: { signal: Signal }) {
  const isBull = signal.direction === 'bullish';
  return (
    <div className={`${isBull ? 'signal-bullish' : 'signal-bearish'} ft-border-b`}>
      <div className="ft-flex ft-justify-between ft-items-center ft-mb-1">
        <div className="ft-flex ft-items-center ft-gap-2">
          <span style={{fontSize:12,fontWeight:700}} className={isBull ? 'ft-text-up' : 'ft-text-down'}>
            {isBull ? '▲' : '▼'}
          </span>
          <span className="ft-h3">{signal.metric_name}</span>
        </div>
        <div className="ft-flex ft-items-center ft-gap-2">
          {signal.push_score >= 100 && (
            <span style={{fontSize:10,fontWeight:700,background:'#990F3D',color:'#FFF',padding:'1px 6px'}}>紧急</span>
          )}
          <span className="ft-small ft-mono">{signal.push_score}</span>
        </div>
      </div>
      <p className="ft-body" style={{color:'#666',marginBottom:6}}>{signal.description}</p>
      <div className="ft-flex ft-items-center ft-gap-3 ft-micro">
        <span>{signal.signal_date}</span>
        {signal.distance_pct > 0 && <span>距关键位 {signal.distance_pct.toFixed(1)}%</span>}
      </div>
    </div>
  );
}

// ---- News Item ----
function FTNews({ item }: { item: NewsItem }) {
  const pl = priorityLabel(item.priority);
  let tags: string[] = [];
  try { tags = item.event_tags ? JSON.parse(item.event_tags) : []; } catch {}
  const typeLabel = item.news_type === 'announcement' ? '公告' : item.news_type === 'research' ? '研报' : '新闻';
  const tagCls = pl.priority >= 100 ? 'ft-tag-s' : pl.priority >= 80 ? 'ft-tag-a' : pl.priority >= 50 ? 'ft-tag-b' : 'ft-tag-c';
  return (
    <div className="ft-px-4 ft-py-3 ft-border-b ft-hover-wheat ft-transition">
      <div className="ft-flex ft-items-start ft-gap-3">
        <span className={`${tagCls} ft-shrink-0`} style={{marginTop:2,minWidth:18,textAlign:'center'}}>{pl.text}</span>
        <div className="ft-flex-1" style={{minWidth:0}}>
          <p className="ft-body">{item.title}</p>
          <div className="ft-flex ft-items-center ft-gap-3 ft-small ft-mt-2">
            <span>{item.publish_date.slice(5)}</span>
            <span>{typeLabel}</span>
          </div>
          {tags.length > 0 && (
            <div className="ft-flex ft-gap-2 ft-wrap ft-mt-2">
              {tags.map(tag => <span key={tag} className="ft-tag">{tag}</span>)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---- Financial Table ----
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
    <div className="ft-overflow-x ft-p-4">
      <table className="ft-table ft-table-mono">
        <thead>
          <tr style={{borderBottom:'2px solid #F2E8DE'}}>
            <th style={{padding:'8px 16px 8px 16px',textAlign:'left'}}>{'指标'}</th>
            {data.map(d => <th key={d.report_period}>{d.report_period}</th>)}
          </tr>
        </thead>
        <tbody>
          {metrics.map(m => (
            <tr key={m.key}>
              <td style={{textAlign:'left',padding:'10px 16px',color:'#666'}}>{m.label}</td>
              {data.map(d => {
                const val = d[m.key];
                return (
                  <td key={d.report_period}>
                    {m.color ? <span className={val >= 0 ? 'ft-text-up' : 'ft-text-down'}>{m.fmt(val)}</span> : m.fmt(val)}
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

// ---- Peer Compare ----
function FTPeers({ peers, target }: { peers: Peer[]; target: typeof MOCK_STOCK }) {
  const all: (Peer & { isTarget: boolean })[] = [
    { ...target, revenue_yoy: MOCK_FINANCIAL[0].revenue_yoy, isTarget: true },
    ...peers.map(p => ({ ...p, isTarget: false })),
  ];
  return (
    <div className="ft-overflow-x ft-p-4">
      <table className="ft-table ft-table-mono">
        <thead>
          <tr style={{borderBottom:'2px solid #F2E8DE'}}>
            <th style={{padding:'8px 16px 8px 16px',textAlign:'left'}}>公司</th>
            <th>现价</th><th>PE</th><th>ROE</th><th>营收增速</th><th>市值</th>
          </tr>
        </thead>
        <tbody>
          {all.map(p => (
            <tr key={p.code} style={{background: p.isTarget ? '#FDF6EC' : undefined}}>
              <td style={{textAlign:'left',padding:'10px 16px',fontWeight: p.isTarget ? 600 : 400}}>
                {p.name}
                <span style={{color:'#999',fontSize:12,fontFamily:'monospace',marginLeft:6}}>{p.code}</span>
                {p.isTarget && <span style={{marginLeft:8,fontSize:10,background:'#990F3D',color:'#FFF',padding:'1px 6px',fontWeight:600}}>当前</span>}
              </td>
              <td>{p.price.toFixed(2)}</td>
              <td>{p.pe_ttm.toFixed(1)}</td>
              <td>{p.roe.toFixed(1)}%</td>
              <td><span className={p.revenue_yoy >= 0 ? 'ft-text-up' : 'ft-text-down'}>{formatPct(p.revenue_yoy)}</span></td>
              <td>{p.market_cap}亿</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---- Main ----
export default function StockDetailClient({ code }: { code: string }) {
  const [tab, setTab] = useState('signals');
  const stock = MOCK_STOCK;
  const isUp = stock.price_change_pct >= 0;
  const highPri = MOCK_SIGNALS.filter(s => s.push_score >= 80);

  return (
    <div className="ft-min-h-screen ft-bg-cream">
      {/* Header */}
      <header className="ft-sticky-top ft-bg-white ft-border-b">
        <div className="ft-container ft-flex ft-items-center ft-gap-3 ft-h-12">
          <a href="/" className="ft-transition" style={{color:'#999'}}>
            <ArrowLeft style={{width:16,height:16}} />
          </a>
          <span className="ft-h3">{stock.name}</span>
          <span className="ft-micro ft-mono">{stock.code}</span>
          <span className="ft-micro">{stock.market}</span>
        </div>
      </header>

      <main className="ft-container ft-py-5" style={{display:'flex',flexDirection:'column',gap:20}}>

        {/* Price Hero */}
        <section>
          <div className="ft-flex ft-justify-between ft-items-baseline ft-mb-1">
            <div className="ft-flex ft-items-baseline ft-gap-3">
              <span style={{fontSize:32,fontWeight:700,fontFamily:'monospace',color:'#333',lineHeight:1}}>
                ¥{stock.price.toFixed(2)}
              </span>
              <span className={`ft-flex ft-items-center ft-gap-1 ${isUp ? 'ft-text-up' : 'ft-text-down'}`}
                style={{fontSize:18,fontWeight:600}}>
                {isUp ? <TrendingUp style={{width:16,height:16}} /> : <TrendingDown style={{width:16,height:16}} />}
                {formatPct(stock.price_change_pct)}
              </span>
            </div>
            <div style={{textAlign:'right'}}>
              <div className="ft-micro" style={{textTransform:'uppercase',letterSpacing:'0.05em',color:'#999'}}>市值</div>
              <div className="ft-h3">{formatCap(stock.market_cap)}</div>
            </div>
          </div>
          <div className="ft-micro" style={{color:'#999'}}>{stock.price_date} 收盘</div>

          {/* Metric Grid */}
          <div className="ft-grid ft-grid-cols-4 ft-border ft-bg-white" style={{marginTop:16}}>
            {[
              { label: 'PE (TTM)', value: stock.pe_ttm.toFixed(1) + 'x', sub: '行业中位 32x' },
              { label: 'PB', value: stock.pb.toFixed(1) + 'x', sub: '行业中位 5.8x' },
              { label: 'ROE', value: stock.roe.toFixed(1) + '%', sub: '行业中位 16%' },
              { label: '营收增速', value: formatPct(MOCK_FINANCIAL[0].revenue_yoy), sub: '行业中位 28%' },
            ].map(m => (
              <div key={m.label} className="ft-metric-box">
                <div className="ft-micro" style={{textTransform:'uppercase',letterSpacing:'0.05em',color:'#999'}}>{m.label}</div>
                <div className="ft-mono" style={{fontSize:16,fontWeight:600,color:'#333',marginTop:2}}>{m.value}</div>
                <div className="ft-micro ft-mt-1" style={{color:'#999'}}>{m.sub}</div>
              </div>
            ))}
          </div>

          {/* Tags */}
          <div className="ft-flex ft-gap-2 ft-wrap ft-mt-3">
            {stock.concepts.map(c => <span key={c} className="ft-tag">{c}</span>)}
          </div>
        </section>

        {/* Chart */}
        <section className="ft-bg-white ft-border">
          <div className="ft-flex ft-justify-between ft-items-center ft-px-4" style={{paddingTop:12,paddingBottom:4}}>
            <span className="ft-h3">K线走势 · 60日</span>
            <div className="ft-flex ft-items-center ft-gap-4 ft-micro" style={{color:'#999'}}>
              <span className="ft-flex ft-items-center ft-gap-1">
                <span style={{display:'inline-block',width:16,height:2,background:'#0F839C'}} />
                MA20
              </span>
              <span className="ft-flex ft-items-center ft-gap-1">
                <span style={{display:'inline-block',width:16,height:0,borderTop:'2px dashed #FF883E'}} />
                MA60
              </span>
            </div>
          </div>
          <div style={{padding:'0 8px 8px'}}>
            <FTChart prices={MOCK_PRICES} />
          </div>
        </section>

        {/* Key Signals Banner */}
        {highPri.length > 0 && (
          <section className="ft-border-claret" style={{background:'#FDF6EC'}}>
            <div className="ft-flex ft-items-center ft-gap-2 ft-px-4 ft-py-2 ft-border-b"
              style={{borderColor:'#990F3D'}}>
              <Target style={{width:14,height:14,color:'#990F3D'}} />
              <span className="ft-h3 ft-text-claret">今日关键信号</span>
              <span className="ft-micro ft-text-claret ft-ml-auto">{highPri.length}条高优</span>
            </div>
            <div>
              {highPri.map(s => (
                <div key={s.id} className="ft-flex ft-items-start ft-gap-3 ft-px-4 ft-py-2 ft-border-b">
                  <span className={`ft-shrink-0 ${s.direction === 'bullish' ? 'ft-text-up' : 'ft-text-down'}`}
                    style={{fontSize:14,fontWeight:700,marginTop:2}}>
                    {s.direction === 'bullish' ? '▲' : '▼'}
                  </span>
                  <span className="ft-body">{s.description}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Tabs */}
        <section className="ft-bg-white ft-border">
          <FTTabBar active={tab} onChange={setTab} />
          <div style={{minHeight:300}}>
            {tab === 'signals' && MOCK_SIGNALS.map(s => <FTSignal key={s.id} signal={s} />)}
            {tab === 'news' && MOCK_NEWS.map(n => <FTNews key={n.id} item={n} />)}
            {tab === 'financial' && <FTFinancialTable data={MOCK_FINANCIAL} />}
            {tab === 'peers' && <FTPeers peers={MOCK_PEERS} target={stock} />}
          </div>
        </section>

      </main>

      <footer className="ft-border-t ft-mt-6">
        <div className="ft-container ft-py-4 ft-micro" style={{color:'#999'}}>
          {stock.name} · {stock.industry_sw1} · {stock.industry_sw2}
        </div>
      </footer>
    </div>
  );
}
