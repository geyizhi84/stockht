import { Hono } from 'hono';

type Bindings = { DB: D1Database };

export const signalsRoutes = new Hono<{ Bindings: Bindings }>();

// Get pending signals (for push)
signalsRoutes.get('/pending', async (c) => {
  const { DB } = c.env;
  const minScore = parseInt(c.req.query('min_score') || '60');
  const signals = await DB.prepare(`
    SELECT sg.*, s.code, s.name, s.price
    FROM signals sg
    JOIN stocks s ON sg.stock_id = s.id
    WHERE sg.pushed = 0 AND sg.push_score >= ?
    ORDER BY sg.push_score DESC
  `).bind(minScore).all();
  return c.json(signals);
});

// Mark as pushed
signalsRoutes.post('/:id/push', async (c) => {
  const id = c.req.param('id');
  const { DB } = c.env;
  await DB.prepare(
    "UPDATE signals SET pushed = 1, pushed_at = datetime('now') WHERE id = ?"
  ).bind(id).run();
  return c.json({ success: true });
});

// Get signal history for a stock
signalsRoutes.get('/stock/:code', async (c) => {
  const code = c.req.param('code');
  const { DB } = c.env;
  const signals = await DB.prepare(`
    SELECT sg.* FROM signals sg
    JOIN stocks s ON sg.stock_id = s.id
    WHERE s.code = ?
    ORDER BY sg.signal_date DESC, sg.push_score DESC
    LIMIT 30
  `).bind(code).all();
  return c.json(signals);
});

// Get today's premarket briefing
signalsRoutes.get('/briefing', async (c) => {
  const { DB } = c.env;
  
  // Today's signals for watchlist stocks
  const briefing = await DB.prepare(`
    SELECT 
      s.code, s.name, s.price, s.price_change_pct,
      sg.signal_type, sg.direction, sg.description, sg.push_score,
      (SELECT title FROM news_items n WHERE n.stock_id = s.id 
       AND n.publish_date >= date('now', '-2 days') AND n.priority >= 80 
       ORDER BY n.priority DESC LIMIT 1) as top_news
    FROM signals sg
    JOIN stocks s ON sg.stock_id = s.id
    JOIN watchlist w ON w.stock_id = s.id
    WHERE sg.signal_date = date('now', '-1 day')
    ORDER BY sg.push_score DESC
  `).all();

  return c.json({
    date: new Date().toISOString().split('T')[0],
    items: briefing.results,
  });
});
