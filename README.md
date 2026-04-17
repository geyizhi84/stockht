# StockHT - 投研情报中枢

T+1 批量采集 + A股全覆盖 + 四层情报架构

## 架构

```
用户 Watchlist
    ↓
[Layer 1] 数据采集引擎 (Python, 每日15:30)
    ├─ 巨潮公告 (S级)
    ├─ 财报/快报 (A级)
    ├─ 研报摘要 (A级)
    ├─ 新闻聚合 (B级, 东方财富)
    └─ 资金流/北向 (B级)
    ↓
[Layer 2] 基本面动态面板
    ├─ 个股卡片 (变化驱动, 非静态展示)
    ├─ 横向比较矩阵 (同行业/同概念)
    └─ 研报观点聚合
    ↓
[Layer 3] 关键价位信号 (T+1盘后算, 次日盘前推)
    ├─ 技术信号 (均线/RSI/量价)
    ├─ 价位计算 (支撑/压力/筹码)
    └─ 事件×价位交叉信号
    ↓
[Layer 4] 推送引擎 (Telegram Bot)
    ├─ 优先级排序 (事件×价位×关注度)
    ├─ 08:30 盘前简报
    └─ 收盘后总结 (可选)
```

## 技术栈

- **前端**: Next.js 15 + Tailwind + shadcn/ui
- **API**: Cloudflare Workers + Hono
- **数据库**: D1 (SQLite) + KV (缓存)
- **采集**: Python (采集脚本, GitHub Actions定时)
- **部署**: Cloudflare Pages + Workers

## 预置示例

中际旭创 (300308) - CPO/光模块龙头

## Quick Start

```bash
# 前端
cd web && pnpm install && pnpm dev

# API
cd api && pnpm install && pnpm dev

# 采集
cd collector && pip install -r requirements.txt
python main.py --stock 300308
```

## Deploy

```bash
# Pages
cd web && pnpm build && npx wrangler pages deploy .vercel/output/static --project-name=stockht

# Workers
cd api && npx wrangler deploy
```

## License

MIT
