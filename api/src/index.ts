import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { watchlistRoutes } from './watchlist';
import { dashboardRoutes } from './dashboard';
import { signalsRoutes } from './signals';

type Bindings = {
  DB: D1Database;
  ENVIRONMENT: string;
};

const app = new Hono<{ Bindings: Bindings }>();

app.use('*', cors());

// Health
app.get('/', (c) => c.json({ status: 'ok', service: 'stockht-api', time: new Date().toISOString() }));

// API routes
app.route('/api/watchlist', watchlistRoutes);
app.route('/api/dashboard', dashboardRoutes);
app.route('/api/signals', signalsRoutes);

// Market overview (public)
app.get('/api/market/overview', async (c) => {
  const { DB } = c.env;
  const stocks = await DB.prepare(
    'SELECT code, name, price, price_change_pct, pe_ttm, market_cap FROM stocks ORDER BY market_cap DESC'
  ).all();
  return c.json(stocks);
});

// Search
app.get('/api/search', async (c) => {
  const q = c.req.query('q') || '';
  const { DB } = c.env;
  const results = await DB.prepare(
    `SELECT id, code, name, industry_sw2 FROM stocks 
     WHERE name LIKE ? OR code LIKE ? OR aliases LIKE ? OR concepts LIKE ?
     LIMIT 10`
  ).bind(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`).all();
  return c.json(results);
});

export default app;
