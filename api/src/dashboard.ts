import { Hono } from 'hono';

type Bindings = { DB: D1Database };

export const dashboardRoutes = new Hono<{ Bindings: Bindings }>();

// Stock card - 基本面动态卡片
dashboardRoutes.get('/stock/:code', async (c) => {
  const code = c.req.param('code');
  const { DB } = c.env;

  const stock = await DB.prepare('SELECT * FROM stocks WHERE code = ?').bind(code).first();
  if (!stock) return c.json({ error: 'not found' }, 404);

  // Latest financial snapshot
  const financial = await DB.prepare(
    'SELECT * FROM financial_snapshots WHERE stock_id = ? ORDER BY publish_date DESC LIMIT 1'
  ).bind(stock.id).first();

  // Recent changes (7 days)
  const changes = await DB.prepare(
    `SELECT * FROM financial_changes 
     WHERE stock_id = ? AND created_at >= datetime('now', '-7 days')
     ORDER BY importance DESC LIMIT 10`
  ).bind(stock.id).all();

  // Industry benchmark (同行业中位数)
  const bench = await DB.prepare(`
    SELECT 
      AVG(pe_ttm) as pe_median,
      AVG(pb) as pb_median,
      AVG(roe) as roe_median,
      AVG(revenue_yoy) as revenue_yoy_median,
      AVG(net_profit_yoy) as net_profit_yoy_median
    FROM financial_snapshots fs
    JOIN stocks s ON fs.stock_id = s.id
    WHERE s.industry_sw2 = (SELECT industry_sw2 FROM stocks WHERE id = ?)
      AND fs.publish_date >= (SELECT MAX(publish_date) FROM financial_snapshots WHERE stock_id = ?) - 90
  `).bind(stock.id, stock.id).first();

  // Recent news (7 days)
  const news = await DB.prepare(
    `SELECT id, source, priority, news_type, title, summary, publish_date, sentiment
     FROM news_items 
     WHERE stock_id = ? AND publish_date >= date('now', '-7 days')
     ORDER BY priority DESC, publish_date DESC LIMIT 15`
  ).bind(stock.id).all();

  return c.json({
    stock,
    financial,
    changes: changes.results,
    benchmark: bench,
    news: news.results,
  });
});

// Peer comparison - 横向比较
dashboardRoutes.get('/peers/:code', async (c) => {
  const code = c.req.param('code');
  const { DB } = c.env;

  const stock = await DB.prepare('SELECT * FROM stocks WHERE code = ?').bind(code).first();
  if (!stock) return c.json({ error: 'not found' }, 404);

  // Get latest snapshot per peer
  const peers = await DB.prepare(`
    SELECT 
      s.code, s.name, s.price, s.price_change_pct, s.market_cap,
      fs.pe_ttm, fs.pb, fs.roe, fs.revenue_yoy, fs.net_profit_yoy,
      fs.gross_margin, fs.net_margin, fs.dividend_yield
    FROM stocks s
    LEFT JOIN financial_snapshots fs ON fs.stock_id = s.id 
      AND fs.publish_date = (
        SELECT MAX(publish_date) FROM financial_snapshots WHERE stock_id = s.id
      )
    WHERE s.industry_sw2 = ?
      AND s.code != ?
    ORDER BY s.market_cap DESC
    LIMIT 12
  `).bind(stock.industry_sw2, code).all();

  // Target's own data
  const targetFinancial = await DB.prepare(`
    SELECT pe_ttm, pb, roe, revenue_yoy, net_profit_yoy, gross_margin, net_margin, dividend_yield
    FROM financial_snapshots WHERE stock_id = ? 
    ORDER BY publish_date DESC LIMIT 1
  `).bind(stock.id).first();

  return c.json({
    target: { ...stock, ...targetFinancial },
    peers: peers.results,
  });
});

// Stock detail page data - all layers combined
dashboardRoutes.get('/detail/:code', async (c) => {
  const code = c.req.param('code');
  const { DB } = c.env;

  const stock = await DB.prepare('SELECT * FROM stocks WHERE code = ?').bind(code).first();
  if (!stock) return c.json({ error: 'not found' }, 404);

  // Price history (60 days)
  const prices = await DB.prepare(`
    SELECT date, open, high, low, close, volume, turnover 
    FROM daily_prices 
    WHERE stock_id = ? AND date >= date('now', '-90 days')
    ORDER BY date ASC
  `).bind(stock.id).all();

  // Technical signals (7 days)
  const signals = await DB.prepare(`
    SELECT * FROM signals 
    WHERE stock_id = ? AND signal_date >= date('now', '-7 days')
    ORDER BY push_score DESC
  `).bind(stock.id).all();

  // News (14 days)
  const news = await DB.prepare(`
    SELECT * FROM news_items 
    WHERE stock_id = ? AND publish_date >= date('now', '-14 days')
    ORDER BY priority DESC, publish_date DESC LIMIT 20
  `).bind(stock.id).all();

  // Financial history (4 quarters)
  const finHistory = await DB.prepare(`
    SELECT report_period, revenue, net_profit, revenue_yoy, net_profit_yoy, 
           gross_margin, roe, eps, pe_ttm
    FROM financial_snapshots 
    WHERE stock_id = ? ORDER BY publish_date DESC LIMIT 4
  `).bind(stock.id).all();

  // Peers summary
  const peers = await DB.prepare(`
    SELECT s.code, s.name, s.price, s.pe_ttm, s.roe, s.revenue_yoy
    FROM stocks s WHERE s.industry_sw2 = ? AND s.code != ?
    ORDER BY s.market_cap DESC LIMIT 6
  `).bind(stock.industry_sw2, code).all();

  return c.json({
    stock,
    prices: prices.results,
    signals: signals.results,
    news: news.results,
    financialHistory: finHistory.results,
    peers: peers.results,
  });
});
