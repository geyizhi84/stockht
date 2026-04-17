"""
StockHT 数据采集引擎
T+1批量采集，每日15:30触发
"""
import asyncio
import json
import logging
import os
import sys
from dataclasses import dataclass, field, asdict
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Optional

import httpx

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(name)s: %(message)s',
    datefmt='%H:%M:%S'
)
log = logging.getLogger("stockht")

BASE_DIR = Path(__file__).parent
DATA_DIR = BASE_DIR / "data"
DATA_DIR.mkdir(exist_ok=True)


# ============================================================
#  Configuration
# ============================================================

@dataclass
class StockInfo:
    code: str
    name: str
    market: str  # "SH" or "SZ"
    aliases: list[str] = field(default_factory=list)
    industry_sw1: str = ""
    industry_sw2: str = ""
    concepts: list[str] = field(default_factory=list)


# 预置标的: 中际旭创
PRESET_STOCKS = [
    StockInfo(
        code="300308", name="中际旭创", market="SZ",
        aliases=["中际旭创", "300308", "旭创", "中际", "CPO", "光模块", "InnoLight", "AI算力", "800G"],
        industry_sw1="通信", industry_sw2="通信设备",
        concepts=["CPO概念", "光模块", "AI算力", "英伟达概念", "数据中心", "5G", "液冷服务器"],
    ),
]


# ============================================================
#  Collect Result
# ============================================================

@dataclass
class CollectItem:
    stock_code: str
    source: str
    priority: int        # S=100, A=80, B=50, C=30
    news_type: str       # "announcement" / "news" / "research" / "capital_flow"
    title: str
    summary: str = ""
    url: str = ""
    publish_date: str = ""
    sentiment: int = 0   # -1, 0, 1
    event_tags: list[str] = field(default_factory=list)


@dataclass
class CollectResult:
    source: str
    priority: int
    items: list[CollectItem] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)
    duration_sec: float = 0


# ============================================================
#  Base Collector
# ============================================================

class BaseCollector:
    PRIORITY_S = 100
    PRIORITY_A = 80
    PRIORITY_B = 50
    PRIORITY_C = 30

    def __init__(self, client: httpx.AsyncClient):
        self.client = client
        self.headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/json,*/*",
            "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
        }

    async def safe_get(self, url: str, params: dict = None, timeout: int = 15, headers: dict = None) -> Optional[httpx.Response]:
        try:
            h = {**self.headers, **(headers or {})}
            resp = await self.client.get(url, params=params, headers=h, timeout=timeout, follow_redirects=True)
            resp.raise_for_status()
            return resp
        except httpx.HTTPStatusError as e:
            log.warning(f"HTTP {e.response.status_code}: {url}")
            return None
        except Exception as e:
            log.error(f"Request failed: {url} | {e}")
            return None

    async def collect(self, stocks: list[StockInfo], since_date: date) -> CollectResult:
        raise NotImplementedError


# ============================================================
#  Announcement Collector (S级 - 巨潮资讯)
# ============================================================

class AnnouncementCollector(BaseCollector):
    """巨潮资讯公告采集 - S级数据源"""

    TARGET_CATEGORIES = {
        "category_ssgs": "公司公告",
        "category_yjkb": "业绩快报",
        "category_yjyg": "业绩预告",
        "category_ddpg": "定期报告",
    }

    def __init__(self, client: httpx.AsyncClient):
        super().__init__(client)
        self.query_url = "http://www.cninfo.com.cn/new/hisAnnouncement/query"
        self.search_url = "http://www.cninfo.com.cn/new/information/topSearch/query"
        self._org_cache: dict[str, str] = {}  # code -> orgId

    async def _get_org_id(self, code: str, market: str) -> Optional[str]:
        if code in self._org_cache:
            return self._org_cache[code]
        
        resp = await self.safe_get(self.search_url, params={"keyWord": code, "maxSecNum": 10, "maxListNum": 5})
        if not resp:
            return None
        
        try:
            data = resp.json()
            for item in data.get("keyBoardList", []):
                if item.get("code") == f"{market}{code}":
                    self._org_cache[code] = item["orgId"]
                    return item["orgId"]
        except:
            pass
        return None

    async def collect(self, stocks: list[StockInfo], since_date: date) -> CollectResult:
        result = CollectResult(source="cninfo", priority=self.PRIORITY_S)
        start = datetime.now()

        for stock in stocks:
            org_id = await self._get_org_id(stock.code, stock.market)
            if not org_id:
                result.errors.append(f"{stock.code}: orgId not found")
                continue

            for cat_code, cat_name in self.TARGET_CATEGORIES.items():
                try:
                    items = await self._fetch(stock, org_id, cat_code, since_date)
                    result.items.extend(items)
                except Exception as e:
                    result.errors.append(f"{stock.code}/{cat_name}: {e}")
                    log.error(f"公告采集失败 {stock.code}/{cat_name}: {e}")

        result.duration_sec = (datetime.now() - start).total_seconds()
        log.info(f"cninfo: {len(result.items)}条公告, {len(result.errors)}个错误, {result.duration_sec:.1f}s")
        return result

    async def _fetch(self, stock: StockInfo, org_id: str, category: str, since_date: date) -> list[CollectItem]:
        items = []
        date_str = f"{since_date.strftime('%Y-%m-%d')}~{date.today().strftime('%Y-%m-%d')}"

        for page in range(1, 5):
            params = {
                "stock": f"{stock.market}{stock.code}",
                "tabName": "fulltext",
                "category": category,
                "pageNum": page,
                "pageSize": 30,
                "column": category,
                "seDate": date_str,
                "searchkey": "",
                "sortName": "",
                "sortType": "",
                "isHLtitle": "true",
            }
            resp = await self.safe_get(self.query_url, params=params)
            if not resp:
                break

            try:
                data = resp.json()
            except:
                break

            anns = data.get("announcements", [])
            if not anns:
                break

            for ann in anns:
                pub = ann.get("announcementTime", "")
                title = ann.get("announcementTitle", "")
                
                # 简单情绪判断
                sentiment = 0
                title_lower = title.lower()
                if any(k in title_lower for k in ["预增", "超预期", "增长", "回购", "增持", "中标"]):
                    sentiment = 1
                elif any(k in title_lower for k in ["预减", "亏损", "减持", "处罚", "退市", "风险"]):
                    sentiment = -1

                items.append(CollectItem(
                    stock_code=stock.code,
                    source="cninfo",
                    priority=self.PRIORITY_S,
                    news_type="announcement",
                    title=title,
                    url=f"http://www.cninfo.com.cn/new/fulltextPage/full?annId={ann.get('announcementId','')}",
                    publish_date=pub,
                    sentiment=sentiment,
                ))

            total = data.get("totalAnnouncement", 0)
            if page * 30 >= total:
                break

        return items


# ============================================================
#  Eastmoney News Collector (B级 - 东方财富)
# ============================================================

class EastmoneyNewsCollector(BaseCollector):
    """东财新闻采集 - B级数据源，用实体别名精准匹配"""

    def __init__(self, client: httpx.AsyncClient):
        super().__init__(client)
        self.search_url = "https://search-api-web.eastmoney.com/search/jsonp"

    async def collect(self, stocks: list[StockInfo], since_date: date) -> CollectResult:
        result = CollectResult(source="eastmoney_news", priority=self.PRIORITY_B)
        start = datetime.now()

        seen_titles: set[str] = set()

        for stock in stocks:
            # 用公司全名搜索(最精准)
            queries = [stock.name] + stock.aliases[:3]

            for query in queries[:2]:  # 每只票最多搜2个关键词
                try:
                    items = await self._search(query, since_date, stock.code)
                    for item in items:
                        if item.title not in seen_titles:
                            seen_titles.add(item.title)
                            result.items.append(item)
                except Exception as e:
                    result.errors.append(f"搜索'{query}': {e}")

        result.duration_sec = (datetime.now() - start).total_seconds()
        log.info(f"eastmoney_news: {len(result.items)}条去重后, {result.duration_sec:.1f}s")
        return result

    async def _search(self, keyword: str, since_date: date, code: str) -> list[CollectItem]:
        items = []
        cutoff = datetime.combine(since_date, datetime.min.time())

        for page in range(1, 3):
            import json
            params = {
                "cb": "jQuery_callback",
                "param": json.dumps({
                    "uid": "", "keyword": keyword,
                    "type": ["cmsArticleWebOld"],
                    "client": "web", "clientType": "web", "clientVersion": "curr",
                    "param": {
                        "cmsArticleWebOld": {
                            "searchScope": "default", "sort": "default",
                            "pageIndex": page, "pageSize": 20,
                            "preTag": "", "postTag": "",
                        }
                    }
                }),
            }

            resp = await self.safe_get(self.search_url, params=params, timeout=10)
            if not resp:
                break

            import re
            text = resp.text
            m = re.search(r'jQuery_callback\((.*)\)', text)
            if not m:
                break

            try:
                data = json.loads(m.group(1))
            except:
                break

            articles = data.get("result", {}).get("cmsArticleWebOld", {}).get("list", [])
            if not articles:
                break

            has_old = False
            for art in articles:
                try:
                    pub_str = art.get("date", "")
                    pub = datetime.strptime(pub_str, "%Y-%m-%d %H:%M:%S")
                    if pub < cutoff:
                        has_old = True
                        break

                    content = art.get("content", "") or ""
                    sentiment = 0
                    if any(k in content for k in ["超预期", "增长", "上涨", "利好", "突破", "新高"]):
                        sentiment = 1
                    elif any(k in content for k in ["不及预期", "下滑", "下跌", "风险", "减持", "利空"]):
                        sentiment = -1

                    items.append(CollectItem(
                        stock_code=code,
                        source="eastmoney",
                        priority=self.PRIORITY_B,
                        news_type="news",
                        title=art.get("title", ""),
                        summary=content[:300],
                        url=art.get("url", ""),
                        publish_date=pub.isoformat(),
                        sentiment=sentiment,
                    ))
                except Exception:
                    continue

            if has_old:
                break

        return items


# ============================================================
#  Eastmoney Research Collector (A级 - 研报)
# ============================================================

class ResearchCollector(BaseCollector):
    """东财研报摘要采集 - A级"""

    def __init__(self, client: httpx.AsyncClient):
        super().__init__(client)
        self.api_url = "https://reportapi.eastmoney.com/report/list"

    async def collect(self, stocks: list[StockInfo], since_date: date) -> CollectResult:
        result = CollectResult(source="eastmoney_research", priority=self.PRIORITY_A)
        start = datetime.now()

        for stock in stocks:
            try:
                items = await self._fetch_reports(stock, since_date)
                result.items.extend(items)
            except Exception as e:
                result.errors.append(f"{stock.code}: {e}")

        result.duration_sec = (datetime.now() - start).total_seconds()
        log.info(f"eastmoney_research: {len(result.items)}条研报, {result.duration_sec:.1f}s")
        return result

    async def _fetch_reports(self, stock: StockInfo, since_date: date) -> list[CollectItem]:
        items = []
        date_str = since_date.strftime("%Y-%m-%d")

        for page in range(1, 4):
            params = {
                "industryCode": "*", "pageSize": "20", "industry": "*",
                "rating": "*", "ratingChange": "", "companyName": "",
                "researcher": "", "pageNo": str(page),
                "code": stock.code, "rcode": "",
                "p": str(page), "pageNum": str(page),
                "qType": "0", "beginDate": date_str,
                "endDate": date.today().strftime("%Y-%m-%d"),
                "scode": f"{stock.market}{stock.code}",
            }
            resp = await self.safe_get(self.api_url, params=params, timeout=10)
            if not resp:
                break

            try:
                data = resp.json()
            except:
                break

            reports = data.get("data", [])
            if not reports:
                break

            for r in reports:
                title = r.get("title", "")
                # 研报情绪: 看评级变化
                sentiment = 0
                rating = r.get("sRatingName", "")
                if rating in ["买入", "强烈推荐", "增持", "推荐"]:
                    sentiment = 1
                elif rating in ["减持", "卖出", "回避"]:
                    sentiment = -1

                # 检测评级变化
                tags = []
                rc = r.get("ratingChange", "")
                if "上调" in rc or "首次" in rc:
                    tags.append("研报上调")
                    sentiment = max(sentiment, 1)
                elif "下调" in rc:
                    tags.append("研报下调")
                    sentiment = min(sentiment, -1)

                items.append(CollectItem(
                    stock_code=stock.code,
                    source="eastmoney",
                    priority=self.PRIORITY_A,
                    news_type="research",
                    title=f"{r.get('orgSName','')}：{title}",
                    summary=r.get("sSummary", "")[:300],
                    url=r.get("infourl", ""),
                    publish_date=r.get("publishDate", ""),
                    sentiment=sentiment,
                    event_tags=tags,
                ))

        return items


# ============================================================
#  Capital Flow Collector (B级 - 资金流)
# ============================================================

class CapitalFlowCollector(BaseCollector):
    """东方财富资金流采集 - B级"""

    def __init__(self, client: httpx.AsyncClient):
        super().__init__(client)
        self.flow_url = "https://push2.eastmoney.com/api/qt/stock/fflow/daykline/get"

    async def collect(self, stocks: list[StockInfo], since_date: date) -> CollectResult:
        result = CollectResult(source="eastmoney_flow", priority=self.PRIORITY_B)
        start = datetime.now()

        for stock in stocks:
            try:
                items = await self._fetch_flow(stock, since_date)
                result.items.extend(items)
            except Exception as e:
                result.errors.append(f"{stock.code}: {e}")

        result.duration_sec = (datetime.now() - start).total_seconds()
        log.info(f"eastmoney_flow: {len(result.items)}条资金流, {result.duration_sec:.1f}s")
        return result

    async def _fetch_flow(self, stock: StockInfo, since_date: date) -> list[CollectItem]:
        secid = f"0.{stock.code}" if stock.market == "SZ" else f"1.{stock.code}"
        
        params = {
            "secid": secid,
            "fields1": "f1,f2,f3,f7",
            "fields2": "f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61,f62,f63",
            "lmt": "10",
            "klt": "101",
            "ut": "b2884a393a59ad64002292a3e90d46a5",
        }
        
        resp = await self.safe_get(self.flow_url, params=params, timeout=10)
        if not resp:
            return []

        try:
            data = resp.json()
            klines = data.get("data", {}).get("klines", [])
        except:
            return []

        items = []
        cutoff = since_date.strftime("%Y-%m-%d")

        for kl in klines[:10]:
            parts = kl.split(",")
            if len(parts) < 12:
                continue
            
            dt = parts[0]
            if dt < cutoff:
                break

            main_in = float(parts[1])   # 主力流入
            main_out = float(parts[2])  # 主力流出
            net = float(parts[6])       # 主力净流入
            super_in = float(parts[7])  # 超大单流入
            super_out = float(parts[8]) # 超大单流出

            # 判断是否值得推送
            tags = []
            sentiment = 0
            if net > 0 and abs(net) > 5000:  # 主力净流入>5000万
                tags.append("主力净流入")
                sentiment = 1
            elif net < 0 and abs(net) > 5000:
                tags.append("主力净流出")
                sentiment = -1

            items.append(CollectItem(
                stock_code=stock.code,
                source="eastmoney",
                priority=self.PRIORITY_B,
                news_type="capital_flow",
                title=f"主力资金流向 {dt}",
                summary=f"主力净流入{net/10000:.1f}亿 (流入{main_in/10000:.1f}亿, 流出{main_out/10000:.1f}亿) | 超大单净流入{(super_in-super_out)/10000:.1f}亿",
                publish_date=dt,
                sentiment=sentiment,
                event_tags=tags,
            ))

        return items


# ============================================================
#  Dedup Pipeline
# ============================================================

class DedupPipeline:
    """去重管线: URL去重 + 标题Jaccard去重"""

    def dedup(self, items: list[CollectItem]) -> list[CollectItem]:
        # Phase 1: URL去重
        url_seen: dict[str, CollectItem] = {}
        for item in items:
            url_key = item.url.split("?")[0].rstrip("/") if item.url else item.title
            if url_key in url_seen:
                if item.priority > url_seen[url_key].priority:
                    url_seen[url_key] = item
            else:
                url_seen[url_key] = item

        url_deduped = list(url_seen.values())

        # Phase 2: 标题去重
        title_deduped: list[CollectItem] = []
        for item in url_deduped:
            is_dup = False
            for existing in title_deduped:
                sim = self._title_similarity(item.title, existing.title)
                if sim > 0.7:
                    is_dup = True
                    if item.priority > existing.priority:
                        title_deduped.remove(existing)
                        title_deduped.append(item)
                    break
            if not is_dup:
                title_deduped.append(item)

        return title_deduped

    @staticmethod
    def _title_similarity(a: str, b: str) -> float:
        set_a, set_b = set(a), set(b)
        union = set_a | set_b
        return len(set_a & set_b) / len(union) if union else 0


# ============================================================
#  Technical Signal Engine (Layer 3)
# ============================================================

@dataclass
class Signal:
    stock_code: str
    signal_date: str
    signal_type: str
    direction: str   # bullish / bearish / neutral
    metric_name: str
    metric_value: float
    current_price: float
    distance_pct: float = 0
    description: str = ""
    push_score: int = 0


class SignalEngine:
    """技术信号引擎 - T+1盘后计算"""

    @staticmethod
    def calc_ma(prices: list[float], period: int) -> float | None:
        if len(prices) < period:
            return None
        return sum(prices[-period:]) / period

    @staticmethod
    def calc_rsi(prices: list[float], period: int = 14) -> float | None:
        if len(prices) < period + 1:
            return None
        deltas = [prices[i] - prices[i-1] for i in range(1, len(prices))]
        recent = deltas[-(period):]
        gains = sum(max(d, 0) for d in recent)
        losses = sum(abs(min(d, 0)) for d in recent)
        if losses == 0:
            return 100
        rs = gains / losses
        return 100 - (100 / (1 + rs))

    @staticmethod
    def calc_atr(prices_high: list[float], prices_low: list[float], prices_close: list[float], period: int = 14) -> float | None:
        n = min(len(prices_high), len(prices_low), len(prices_close))
        if n < period + 1:
            return None
        trs = []
        for i in range(1, n):
            tr = max(
                prices_high[i] - prices_low[i],
                abs(prices_high[i] - prices_close[i-1]),
                abs(prices_low[i] - prices_close[i-1]),
            )
            trs.append(tr)
        return sum(trs[-period:]) / period

    def generate_signals(self, stock_code: str, daily_data: list[dict]) -> list[Signal]:
        """
        输入日线数据, 输出信号列表
        daily_data: [{date, open, high, low, close, volume}, ...]
        """
        if len(daily_data) < 20:
            return []

        closes = [d["close"] for d in daily_data]
        highs = [d["high"] for d in daily_data]
        lows = [d["low"] for d in daily_data]
        volumes = [d["volume"] for d in daily_data]
        current_price = closes[-1]
        today = daily_data[-1]["date"]
        signals: list[Signal] = []

        # MA Crossover
        ma5 = self.calc_ma(closes, 5)
        ma10 = self.calc_ma(closes, 10)
        ma20 = self.calc_ma(closes, 20)
        ma60 = self.calc_ma(closes, 60)

        if ma5 and ma10 and len(closes) >= 10:
            prev_ma5 = self.calc_ma(closes[:-1], 5)
            prev_ma10 = self.calc_ma(closes[:-1], 10)
            if prev_ma5 and prev_ma10:
                if prev_ma5 <= prev_ma10 and ma5 > ma10:
                    signals.append(Signal(
                        stock_code=stock_code, signal_date=today,
                        signal_type="ma_cross_golden", direction="bullish",
                        metric_name="5日上穿10日均线", metric_value=0,
                        current_price=current_price,
                        description=f"短期均线金叉(MA5={ma5:.1f} > MA10={ma10:.1f})，短期趋势偏多",
                        push_score=55,
                    ))
                elif prev_ma5 >= prev_ma10 and ma5 < ma10:
                    signals.append(Signal(
                        stock_code=stock_code, signal_date=today,
                        signal_type="ma_cross_dead", direction="bearish",
                        metric_name="5日下穿10日均线", metric_value=0,
                        current_price=current_price,
                        description=f"短期均线死叉(MA5={ma5:.1f} < MA10={ma10:.1f})，注意短期回调风险",
                        push_score=60,
                    ))

        # Support/Resistance near
        if ma60:
            dist = (current_price - ma60) / ma60 * 100
            if 0 < dist < 5:
                signals.append(Signal(
                    stock_code=stock_code, signal_date=today,
                    signal_type="support_near", direction="bullish",
                    metric_name="60日均线", metric_value=ma60,
                    current_price=current_price, distance_pct=dist,
                    description=f"距60日均线(¥{ma60:.1f})仅{dist:.1f}%，接近支撑区域，关注企稳信号",
                    push_score=75 + int((5 - dist) * 5),
                ))

        if ma20:
            dist = (current_price - ma20) / ma20 * 100
            if -5 < dist < 0:
                signals.append(Signal(
                    stock_code=stock_code, signal_date=today,
                    signal_type="support_break", direction="bearish",
                    metric_name="20日均线", metric_value=ma20,
                    current_price=current_price, distance_pct=abs(dist),
                    description=f"跌破20日均线(¥{ma20:.1f})，关注能否收回",
                    push_score=70,
                ))

        # RSI
        rsi = self.calc_rsi(closes, 14)
        if rsi:
            if rsi < 30:
                signals.append(Signal(
                    stock_code=stock_code, signal_date=today,
                    signal_type="rsi_oversold", direction="bullish",
                    metric_name="RSI(14)", metric_value=rsi,
                    current_price=current_price,
                    description=f"RSI(14)={rsi:.1f}进入超卖区间，短期可能有技术反弹",
                    push_score=65,
                ))
            elif rsi > 70:
                signals.append(Signal(
                    stock_code=stock_code, signal_date=today,
                    signal_type="rsi_overbought", direction="bearish",
                    metric_name="RSI(14)", metric_value=rsi,
                    current_price=current_price,
                    description=f"RSI(14)={rsi:.1f}进入超买区间，注意短期回调风险",
                    push_score=65,
                ))

        # Volume shrink/expansion
        if len(volumes) >= 20:
            avg_vol = sum(volumes[-20:-1]) / 20
            if avg_vol > 0:
                vol_ratio = volumes[-1] / avg_vol
                if vol_ratio < 0.7:
                    signals.append(Signal(
                        stock_code=stock_code, signal_date=today,
                        signal_type="volume_shrink", direction="bullish",
                        metric_name="成交量", metric_value=volumes[-1],
                        current_price=current_price,
                        description=f"成交量较20日均量缩{((1-vol_ratio)*100):.0f}%，卖压减弱，关注变盘方向",
                        push_score=55,
                    ))
                elif vol_ratio > 2.0:
                    signals.append(Signal(
                        stock_code=stock_code, signal_date=today,
                        signal_type="volume_break", direction="neutral",
                        metric_name="成交量", metric_value=volumes[-1],
                        current_price=current_price,
                        description=f"放量{vol_ratio:.1f}倍，较20日均量显著放大，关注方向选择",
                        push_score=70,
                    ))

        # ATR-based support/resistance
        atr = self.calc_atr(highs, lows, closes, 14)
        if atr:
            support = current_price - 1.5 * atr
            resistance = current_price + 1.5 * atr
            # Check recent highs/lows
            recent_high = max(highs[-20:])
            recent_low = min(lows[-20:])
            if current_price > recent_high * 0.97:
                signals.append(Signal(
                    stock_code=stock_code, signal_date=today,
                    signal_type="resistance_near", direction="bearish",
                    metric_name="前高压力位", metric_value=recent_high,
                    current_price=current_price,
                    distance_pct=(recent_high - current_price) / recent_high * 100,
                    description=f"距前高¥{recent_high:.1f}仅{(recent_high-current_price)/recent_high*100:.1f}%，若放量突破则打开上行空间",
                    push_score=68,
                ))

        return signals


# ============================================================
#  Output: Save to JSON
# ============================================================

def save_results(date_str: str, items: list[CollectItem], signals: list[Signal]):
    """保存采集结果到本地JSON（后续可推送到D1）"""
    out_dir = DATA_DIR / date_str
    out_dir.mkdir(parents=True, exist_ok=True)

    with open(out_dir / "news.json", "w", encoding="utf-8") as f:
        json.dump([asdict(i) for i in items], f, ensure_ascii=False, indent=2)

    with open(out_dir / "signals.json", "w", encoding="utf-8") as f:
        json.dump([asdict(s) for s in signals], f, ensure_ascii=False, indent=2)

    log.info(f"Results saved to {out_dir}")


# ============================================================
#  Main Entry
# ============================================================

async def main():
    stocks = PRESET_STOCKS
    since_date = date.today() - timedelta(days=3)  # 采集近3天
    today_str = date.today().strftime("%Y-%m-%d")

    log.info(f"=== StockHT 采集开始 ({today_str}) ===")
    log.info(f"标的: {[s.name + '(' + s.code + ')' for s in stocks]}")

    async with httpx.AsyncClient() as client:
        # Layer 1: Collect
        collectors = [
            AnnouncementCollector(client),
            ResearchCollector(client),
            EastmoneyNewsCollector(client),
            CapitalFlowCollector(client),
        ]

        all_items: list[CollectItem] = []
        for coll in collectors:
            try:
                result = await coll.collect(stocks, since_date)
                all_items.extend(result.items)
                if result.errors:
                    for e in result.errors:
                        log.warning(f"[{result.source}] {e}")
            except Exception as e:
                log.error(f"Collector {coll.__class__.__name__} failed: {e}")

        # Dedup
        dedup = DedupPipeline()
        deduped = dedup.dedup(all_items)
        log.info(f"去重: {len(all_items)} → {len(deduped)}")

        # Save
        save_results(today_str, deduped, [])

    log.info("=== 采集完成 ===")


if __name__ == "__main__":
    asyncio.run(main())
