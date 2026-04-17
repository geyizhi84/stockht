import { Hono } from 'hono';

type Bindings = { DB: D1Database };

export const watchlistRoutes = new Hono<{ Bindings: Bindings }>();

// Get watchlist with full data
watchlistRoutes.get('/', async (c) => {
  const { DB } = c.env;
  const items = await DB.prepare(`
    SELECT 
      s.*,
      w.added_at,
      w.alert_sensitivity,
      (SELECT COUNT(*) FROM news_items n WHERE n.stock_id = s.id AND n.publish_date >= date('now', '-7 days')) as news_count_7d,
      (SELECT COUNT(*) FROM signals sg WHERE sg.stock_id = s.id AND sg.signal_date = date('now', '-1 day') AND sg.push_score >= 80) as active_signals
    FROM watchlist w
    JOIN stocks s ON w.stock_id = s.id
    ORDER BY w.added_at DESC
  `).all();
  return c.json(items);
});

// Add to watchlist
watchlistRoutes.post('/', async (c) => {
  const { code } = await c.req.json();
  if (!code) return c.json({ error: 'code required' }, 400);
  
  const { DB } = c.env;
  
  // Check stock exists
  const stock = await DB.prepare('SELECT id FROM stocks WHERE code = ?').bind(code).first();
  if (!stock) return c.json({ error: 'stock not found' }, 404);
  
  try {
    await DB.prepare('INSERT INTO watchlist (stock_id) VALUES (?)').bind(stock.id).run();
    return c.json({ success: true, code });
  } catch {
    return c.json({ error: 'already in watchlist' }, 409);
  }
});

// Remove from watchlist
watchlistRoutes.delete('/:code', async (c) => {
  const code = c.req.param('code');
  const { DB } = c.env;
  await DB.prepare(`
    DELETE FROM watchlist WHERE stock_id = (SELECT id FROM stocks WHERE code = ?)
  `).bind(code).run();
  return c.json({ success: true });
});

// Update alert sensitivity
watchlistRoutes.patch('/:code', async (c) => {
  const code = c.req.param('code');
  const { sensitivity } = await c.req.json();
  const { DB } = c.env;
  await DB.prepare(`
    UPDATE watchlist SET alert_sensitivity = ? WHERE stock_id = (SELECT id FROM stocks WHERE code = ?)
  `).bind(sensitivity, code).run();
  return c.json({ success: true });
});
