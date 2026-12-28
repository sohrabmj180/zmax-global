import json
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

NERKHARA_URL = "https://nerkhara.com/api/v1/latest.json"
WALLEX_URL = "https://api.wallex.ir/v1/markets"
GOLD_SILVER_URL = "https://goldprice.earth/api/price"
REQUIRED = {"xau", "gold-18k", "usdt", "btc", "brent", "xag"}
WALLEX_PAIRS = {
    "btc": ("BTCUSDT", "USDT"),
    "usdt": ("USDTTMN", "IRT"),
}

def get_json(url, source):
    request = urllib.request.Request(
        url,
        headers={
            "User-Agent": "ZMAX-Global-MarketFeed/2.1 (market data display)",
            "Accept": "application/json",
        },
    )
    with urllib.request.urlopen(request, timeout=20) as response:
        if response.status != 200:
            raise RuntimeError(f"{source} returned HTTP {response.status}")
        return json.loads(response.read().decode("utf-8"))

def positive_number(value):
    try:
        number = float(value)
        return number if number > 0 else None
    except (TypeError, ValueError):
        return None

now = datetime.now(timezone.utc).isoformat(timespec="seconds")

# NerkhAra remains fallback for all six instruments and primary source for local 18K gold and Brent.
payload = get_json(NERKHARA_URL, "NerkhAra")
items = payload.get("items")
if not isinstance(items, list):
    raise RuntimeError("Invalid NerkhAra response: items is not a list")

by_id = {item.get("id"): dict(item) for item in items if isinstance(item, dict)}
missing = REQUIRED - set(by_id)
if missing:
    raise RuntimeError("NerkhAra is missing required items: " + ", ".join(sorted(missing)))

for item_id in REQUIRED:
    if positive_number(by_id[item_id].get("price")) is None or not by_id[item_id].get("updated_utc"):
        raise RuntimeError(f"NerkhAra item {item_id} has no valid price or timestamp")
    by_id[item_id]["source"] = "NerkhAra"

# GoldPrice.Earth is a keyless public endpoint for global XAU and XAG spot prices.
try:
    metals = get_json(GOLD_SILVER_URL, "GoldPrice.Earth")
    quote_time = metals.get("updated")
    quote_is_stale = bool(metals.get("stale"))
    quote_age_ok = False
    if quote_time:
        try:
            parsed_quote_time = datetime.fromisoformat(quote_time.replace("Z", "+00:00"))
            quote_age_ok = (datetime.now(timezone.utc) - parsed_quote_time).total_seconds() <= 900
        except (TypeError, ValueError):
            quote_age_ok = False
    gold = positive_number(metals.get("spot_usd_oz"))
    silver = positive_number(metals.get("silver_usd_oz"))
    if quote_time and quote_age_ok and not quote_is_stale and gold and silver:
        for item_id, price, label in (
            ("xau", gold, "Gold spot USD/troy oz"),
            ("xag", silver, "Silver spot USD/troy oz"),
        ):
            by_id[item_id]["price"] = price
            by_id[item_id]["unit"] = "USD"
            by_id[item_id]["updated_utc"] = quote_time
            by_id[item_id]["stale"] = False
            by_id[item_id]["source"] = "GoldPrice.Earth"
            by_id[item_id]["page"] = {"en": "https://goldprice.earth/api/price"}
            by_id[item_id]["source_label"] = label
        print("GoldPrice.Earth prices applied: XAU and XAG at", quote_time)
    else:
        print("GoldPrice.Earth quote invalid, stale, or older than 15 minutes; retaining NerkhAra fallback")
except Exception as exc:
    print("GoldPrice.Earth unavailable; retaining NerkhAra fallback:", str(exc))

# Wallex public market data endpoints do not require an API key.
wallex_applied = []
try:
    wallex_payload = get_json(WALLEX_URL, "Wallex")
    result = wallex_payload.get("result", {})
    symbols = result.get("symbols", {}) if isinstance(result, dict) else {}
    if isinstance(symbols, list):
        symbols = {x.get("symbol"): x for x in symbols if isinstance(x, dict)}
    if not isinstance(symbols, dict):
        raise RuntimeError("Unexpected Wallex markets response: symbols missing")

    for item_id, (pair, unit) in WALLEX_PAIRS.items():
        market = symbols.get(pair)
        if not isinstance(market, dict):
            continue
        stats = market.get("stats") if isinstance(market.get("stats"), dict) else {}
        price = positive_number(stats.get("lastPrice") or market.get("lastPrice"))
        if price is None:
            continue
        by_id[item_id]["price"] = price
        by_id[item_id]["unit"] = unit
        by_id[item_id]["updated_utc"] = now
        by_id[item_id]["stale"] = False
        by_id[item_id]["change_pct"] = None
        by_id[item_id]["source"] = "Wallex"
        by_id[item_id]["wallex_symbol"] = pair
        wallex_applied.append(item_id)
    print("Wallex prices applied:", ", ".join(wallex_applied) if wallex_applied else "no matching pairs")
except Exception as exc:
    print("Wallex unavailable; retaining NerkhAra fallback:", str(exc))

output = {
    "api": "zmax-market-feed/v3",
    "source": "Wallex + GoldPrice.Earth + NerkhAra fallback",
    "generated_utc": payload.get("generated_utc"),
    "fetched_utc": now,
    "items": [by_id[item_id] for item_id in sorted(REQUIRED)],
}
Path("market-data.json").write_text(
    json.dumps(output, ensure_ascii=False, separators=(",", ":")) + "\n",
    encoding="utf-8",
)
print("Published market feed:", ", ".join(sorted(REQUIRED)))
