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

// --- API routes (data endpoints) ---
app.route('/api/watchlist', watchlistRoutes);
app.route('/api/dashboard', dashboardRoutes);
app.route('/api/signals', signalsRoutes);

app.get('/api/market/overview', async (c) => {
  const { DB } = c.env;
  const stocks = await DB.prepare(
    'SELECT code, name, price, price_change_pct, pe_ttm, market_cap FROM stocks ORDER BY market_cap DESC'
  ).all();
  return c.json(stocks);
});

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

// --- Reverse proxy to stockht.pages.dev for everything else ---
// Serves the frontend HTML/assets so mainland users can access via workers.dev

const PAGES_ORIGIN = 'https://stockht.pages.dev';

// Asset extensions that should be proxied
const ASSET_EXTENSIONS = new Set([
  '.js', '.css', '.woff', '.woff2', '.ttf', '.otf', '.eot',
  '.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico', '.webp',
  '.json', '.webmanifest', '.map',
]);

async function proxyRequest(url: string, method: string, headers: Record<string, string>): Promise<Response> {
  const resp = await fetch(url, { method, headers: { 'User-Agent': headers['user-agent'] || 'stockht-proxy' } });
  
  // Clone response to modify headers
  const newHeaders = new Headers(resp.headers);
  newHeaders.set('Access-Control-Allow-Origin', '*');
  // Remove Cloudflare-specific headers that cause issues
  newHeaders.delete('cf-cache-status');
  newHeaders.delete('cf-ray');
  
  return new Response(resp.body, {
    status: resp.status,
    statusText: resp.statusText,
    headers: newHeaders,
  });
}

// Catch-all: proxy to Pages
app.all('*', async (c) => {
  const path = c.req.path;
  const targetUrl = `${PAGES_ORIGIN}${path}`;
  
  try {
    return await proxyRequest(targetUrl, c.req.method, Object.fromEntries(c.req.raw.headers));
  } catch (e: any) {
    // If the exact path fails, try with trailing slash or index.html for SPA routes
    const ext = path.substring(path.lastIndexOf('.'));
    if (!ASSET_EXTENSIONS.has(ext) && !path.endsWith('/')) {
      // Likely an SPA route — serve index.html
      try {
        return await proxyRequest(`${PAGES_ORIGIN}/index.html`, 'GET', {});
      } catch {}
    }
    return c.json({ error: 'Proxy failed', detail: e.message }, 502);
  }
});

export default app;
