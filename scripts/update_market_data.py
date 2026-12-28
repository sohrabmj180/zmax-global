import json
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

NERKHARA_URL = "https://nerkhara.com/api/v1/latest.json"
WALLEX_URL = "https://api.wallex.ir/v1/markets"
REQUIRED = {"xau", "gold-18k", "usdt", "btc", "brent", "xag"}
WALLEX_PAIRS = {
    "btc": ("BTCUSDT", "USDT"),
    "usdt": ("USDTTMN", "IRT"),
}

def get_json(url, source):
    request = urllib.request.Request(
        url,
        headers={
            "User-Agent": "ZMAX-Global-MarketFeed/2.0",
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

# NerkhAra remains the fallback and supplies gold, silver and Brent.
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

# Wallex public market data endpoints do not require an API key.
wallex_ok = False
try:
    wallex_payload = get_json(WALLEX_URL, "Wallex")
    result = wallex_payload.get("result", {})
    symbols = result.get("symbols", {}) if isinstance(result, dict) else {}
    if isinstance(symbols, list):
        symbols = {x.get("symbol"): x for x in symbols if isinstance(x, dict)}
    if not isinstance(symbols, dict):
        raise RuntimeError("Unexpected Wallex markets response: symbols missing")

    applied = []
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
        applied.append(item_id)

    wallex_ok = bool(applied)
    print("Wallex prices applied:", ", ".join(applied) if applied else "no matching pairs")
except Exception as exc:
    print("Wallex unavailable; retaining NerkhAra fallback:", str(exc))

output = {
    "api": "zmax-market-feed/v2",
    "source": "Wallex + NerkhAra fallback" if wallex_ok else "NerkhAra fallback (Wallex unavailable)",
    "generated_utc": payload.get("generated_utc"),
    "fetched_utc": now,
    "items": [by_id[item_id] for item_id in sorted(REQUIRED)],
}
Path("market-data.json").write_text(
    json.dumps(output, ensure_ascii=False, separators=(",", ":")) + "\n",
    encoding="utf-8",
)
print("Published market feed:", ", ".join(sorted(REQUIRED)))
