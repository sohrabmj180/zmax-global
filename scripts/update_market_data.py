import json
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

URL = "https://nerkhara.com/api/v1/latest.json"
REQUIRED = {"xau", "gold-18k", "usdt", "btc", "brent", "xag"}

request = urllib.request.Request(
    URL,
    headers={"User-Agent": "ZMAX-Global-MarketFeed/1.0", "Accept": "application/json"},
)
with urllib.request.urlopen(request, timeout=25) as response:
    if response.status != 200:
        raise RuntimeError(f"Market source returned HTTP {response.status}")
    payload = json.loads(response.read().decode("utf-8"))

items = payload.get("items")
if not isinstance(items, list):
    raise RuntimeError("Invalid market source response: items is not a list")

by_id = {item.get("id"): item for item in items if isinstance(item, dict)}
missing = REQUIRED - set(by_id)
if missing:
    raise RuntimeError("Market source is missing required items: " + ", ".join(sorted(missing)))

for item_id in REQUIRED:
    item = by_id[item_id]
    if item.get("price") is None or not item.get("updated_utc"):
        raise RuntimeError(f"Market item {item_id} has no price or update timestamp")

output = {
    "api": "zmax-market-feed/v1",
    "source": "NerkhAra",
    "generated_utc": payload.get("generated_utc"),
    "fetched_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    "items": [by_id[item_id] for item_id in sorted(REQUIRED)],
}
Path("market-data.json").write_text(
    json.dumps(output, ensure_ascii=False, separators=(",", ":")) + "\n",
    encoding="utf-8",
)
print("Updated market feed:", ", ".join(sorted(REQUIRED)))
