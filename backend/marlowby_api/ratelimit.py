"""A tiny in-memory sliding-window limiter. One process only; a real deployment would use a shared store."""

from __future__ import annotations

import time
from collections import defaultdict, deque

_hits: dict[tuple[str, str], deque[float]] = defaultdict(deque)
_MAX_KEYS = 5000


def _fresh(key: tuple[str, str], window: float) -> deque[float]:
    hits = _hits[key]
    cutoff = time.monotonic() - window
    while hits and hits[0] < cutoff:
        hits.popleft()
    return hits


def blocked(scope: str, key: str, limit: int, window: float) -> bool:
    return len(_fresh((scope, key), window)) >= limit


def record(scope: str, key: str, window: float) -> None:
    if len(_hits) > _MAX_KEYS:  # drop idle keys so the table can't grow without bound
        for k in [k for k, v in _hits.items() if not v or v[-1] < time.monotonic() - window]:
            del _hits[k]
    _fresh((scope, key), window).append(time.monotonic())


def clear(scope: str, key: str) -> None:
    _hits.pop((scope, key), None)


def reset() -> None:
    _hits.clear()
