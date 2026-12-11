import json, time, requests
S = requests.Session(); S.headers["User-Agent"] = "paper-bot-sonde/1.0"
def g(url, **p):
    try:
        r = S.get(url, params=p, timeout=15); return r.status_code, r.text
    except Exception as e: return None, repr(e)
now = int(time.time())
for duree, pas in (("5m", 300), ("15m", 900), ("1h", 3600), ("4h", 14400)):
    for a in ("btc", "eth", "sol", "xrp", "doge", "bnb", "hype"):
        t = now // pas * pas
        st, tx = g("https://gamma-api.polymarket.com/markets", slug=f"{a}-updown-{duree}-{t}")
        try: d = json.loads(tx)
        except Exception: d = None
        if d:
            m = d[0]
            keep = {k: m.get(k) for k in ("slug","question","startDate","endDate","eventStartTime","outcomes","outcomePrices","clobTokenIds","feesEnabled","feeSchedule","takerBaseFee","makerBaseFee","orderMinSize","orderPriceMinTickSize","bestBid","bestAsk","spread","volume24hr","liquidityNum","acceptingOrders","negRisk","description","resolutionSource","makerRebatesFeeShareBps","feeType")}
            keep["autres_cles"] = sorted(m.keys())
            print("OK", duree, a, json.dumps(keep)[:3000])
            if a == "btc":
                tok = json.loads(m["clobTokenIds"])[0]
                st2, b = g("https://clob.polymarket.com/book", token_id=tok); print("BOOK", st2, b[:1500])
                print("FEE", g("https://clob.polymarket.com/fee-rate", token_id=tok))
                print("TICK", g("https://clob.polymarket.com/tick-size", token_id=tok))
        else:
            print("ABSENT", duree, a, st, tx[:200])
# marchés résolus récents : vérifier délai de résolution
for k in range(1, 6):
    t = (now // 300 - k) * 300
    st, tx = g("https://gamma-api.polymarket.com/markets", slug=f"btc-updown-5m-{t}")
    try:
        m = json.loads(tx)[0]; print("PASSE", k, m.get("closed"), m.get("outcomePrices"), m.get("umaResolutionStatus"), m.get("closedTime"), m.get("endDate"))
    except Exception as e: print("PASSE", k, st, tx[:200])
# événements avec tag crypto courts
st, tx = g("https://gamma-api.polymarket.com/events", tag_slug="up-or-down", closed="false", limit=50, order="endDate", ascending="true")
print("EVENTS", st, tx[:200])
try:
    for e in json.loads(tx)[:50]: print("  E", e.get("slug"), e.get("endDate"))
except Exception: pass
for nom, url, p in (("coinbase", "https://api.coinbase.com/api/v3/brokerage/market/products/BTC-USD/ticker", {"limit": 1}),
                    ("coinbase_ex", "https://api.exchange.coinbase.com/products/BTC-USD/ticker", {}),
                    ("kraken", "https://api.kraken.com/0/public/Ticker", {"pair": "XBTUSD"}),
                    ("binance", "https://api.binance.com/api/v3/ticker/price", {"symbol": "BTCUSDT"}),
                    ("binanceus", "https://api.binance.us/api/v3/ticker/price", {"symbol": "BTCUSDT"}),
                    ("bybit", "https://api.bybit.com/v5/market/tickers", {"category": "spot", "symbol": "BTCUSDT"}),
                    ("okx", "https://www.okx.com/api/v5/market/ticker", {"instId": "BTC-USDT"})):
    st, tx = g(url, **p); print("SPOT", nom, st, tx[:200])
