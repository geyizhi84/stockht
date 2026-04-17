-- StockHT D1 Database Schema
-- 主库: stockht-db (SQLite)

-- ============ 标的 & 别名 ============

CREATE TABLE IF NOT EXISTS stocks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,           -- "300308"
    name TEXT NOT NULL,                   -- "中际旭创"
    market TEXT NOT NULL,                 -- "SZ"
    aliases TEXT DEFAULT '[]',            -- JSON: ["旭创","中际","CPO","光模块"]
    industry_sw1 TEXT,                    -- 申万一级
    industry_sw2 TEXT,                    -- 申万二级
    concepts TEXT DEFAULT '[]',           -- JSON: ["CPO概念","光模块","AI算力"]
    
    -- 最新快照
    price REAL,
    price_change_pct REAL,
    pe_ttm REAL,
    pb REAL,
    roe REAL,
    market_cap REAL,                      -- 亿
    price_date TEXT,                      -- YYYY-MM-DD
    
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_stocks_code ON stocks(code);
CREATE INDEX idx_stocks_industry ON stocks(industry_sw2);

-- ============ OHLC行情 ============

CREATE TABLE IF NOT EXISTS daily_prices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    stock_id INTEGER NOT NULL,
    date TEXT NOT NULL,                   -- YYYY-MM-DD
    open REAL,
    high REAL,
    low REAL,
    close REAL,
    volume REAL,
    turnover REAL,                        -- 成交额(亿)
    
    UNIQUE(stock_id, date)
);

CREATE INDEX idx_prices_stock_date ON daily_prices(stock_id, date);

-- ============ 基本面快照 ============

CREATE TABLE IF NOT EXISTS financial_snapshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    stock_id INTEGER NOT NULL,
    report_period TEXT,                   -- "2025Q4"
    publish_date TEXT,
    
    revenue REAL,
    revenue_yoy REAL,
    net_profit REAL,
    net_profit_yoy REAL,
    gross_margin REAL,
    net_margin REAL,
    eps REAL,
    roe REAL,
    roa REAL,
    total_debt_ratio REAL,
    operating_cf REAL,
    free_cf REAL,
    
    pe_ttm REAL,
    pe_forward REAL,
    pb REAL,
    ps REAL,
    ev_ebitda REAL,
    dividend_yield REAL,
    
    created_at TEXT DEFAULT (datetime('now')),
    UNIQUE(stock_id, report_period)
);

-- ============ 基本面变化 ============

CREATE TABLE IF NOT EXISTS financial_changes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    stock_id INTEGER NOT NULL,
    metric TEXT NOT NULL,                 -- "pe_ttm", "net_profit_yoy"
    old_value REAL,
    new_value REAL,
    change_pct REAL,
    change_abs REAL,
    context TEXT,                         -- 自然语言描述
    importance INTEGER DEFAULT 50,        -- 1-100
    period_type TEXT DEFAULT 'daily',     -- "daily" / "quarterly"
    
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_changes_stock ON financial_changes(stock_id, created_at DESC);

-- ============ 资讯条目 ============

CREATE TABLE IF NOT EXISTS news_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    stock_id INTEGER NOT NULL,
    source TEXT,                          -- "cninfo" / "eastmoney" / ...
    priority INTEGER,                     -- S=100, A=80, B=50, C=30
    news_type TEXT,                       -- "announcement" / "news" / "research" / "capital_flow"
    title TEXT,
    summary TEXT,
    url TEXT,
    publish_date TEXT,
    
    -- 结构化(可选)
    sentiment INTEGER,                    -- -1 bearish, 0 neutral, 1 bullish
    event_tags TEXT DEFAULT '[]',         -- JSON: ["业绩超预期","MDI涨价"]
    
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_news_stock_date ON news_items(stock_id, publish_date DESC);
CREATE INDEX idx_news_type ON news_items(news_type, publish_date DESC);

-- ============ 技术信号 ============

CREATE TABLE IF NOT EXISTS signals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    stock_id INTEGER NOT NULL,
    signal_date TEXT NOT NULL,            -- 计算日期
    signal_type TEXT NOT NULL,            -- "ma_cross" / "rsi_oversold" / "volume_break" / "support_near" / "resistance_near" / "event_price_cross"
    direction TEXT,                       -- "bullish" / "bearish" / "neutral"
    
    -- 信号详情
    metric_name TEXT,                     -- "20日均线"
    metric_value REAL,
    current_price REAL,
    distance_pct REAL,                    -- 距关键位百分比
    description TEXT,                     -- 自然语言描述
    
    -- 推送评分
    push_score INTEGER DEFAULT 0,         -- 0-200
    
    pushed INTEGER DEFAULT 0,             -- 0未推/1已推
    pushed_at TEXT,
    
    created_at TEXT DEFAULT (datetime('now')),
    UNIQUE(stock_id, signal_date, signal_type)
);

CREATE INDEX idx_signals_date ON signals(signal_date DESC);
CREATE INDEX idx_signals_push ON signals(push_score DESC) WHERE pushed = 0;

-- ============ Watchlist ============

CREATE TABLE IF NOT EXISTS watchlist (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    stock_id INTEGER NOT NULL UNIQUE,
    added_at TEXT DEFAULT (datetime('now')),
    alert_sensitivity TEXT DEFAULT 'normal',  -- "low" / "normal" / "high"
    FOREIGN KEY (stock_id) REFERENCES stocks(id)
);

-- ============ 采集日志 ============

CREATE TABLE IF NOT EXISTS collect_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    collect_date TEXT NOT NULL,
    source TEXT,
    items_collected INTEGER DEFAULT 0,
    items_after_dedup INTEGER DEFAULT 0,
    errors TEXT DEFAULT '[]',
    duration_sec REAL,
    created_at TEXT DEFAULT (datetime('now'))
);

-- ============ 预置数据: 中际旭创 ============

INSERT OR IGNORE INTO stocks (code, name, market, aliases, industry_sw1, industry_sw2, concepts,
    price, price_change_pct, pe_ttm, pb, roe, market_cap, price_date)
VALUES (
    '300308', '中际旭创', 'SZ',
    '["中际旭创","300308","旭创","中际","CPO","光模块","InnoLight","AI算力","800G"]',
    '通信', '通信设备',
    '["CPO概念","光模块","AI算力","英伟达概念","数据中心","5G","液冷服务器"]',
    135.82, 2.35, 28.5, 8.2, 22.3, 1625.0, '2026-04-16'
);
