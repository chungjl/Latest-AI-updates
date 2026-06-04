from __future__ import annotations

import json
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from backend.db import init_db
from backend.repository import upsert_sources


def main() -> None:
    init_db()
    sources = json.loads((ROOT / "sources.json").read_text(encoding="utf-8"))
    upsert_sources(sources)
    print(f"Database initialized and {len(sources)} sources imported.")


if __name__ == "__main__":
    main()
