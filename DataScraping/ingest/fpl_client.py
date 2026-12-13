"""Small client for the public Fantasy Premier League API (no key needed)."""
from __future__ import annotations

import json
import time
import urllib.error
import urllib.request

BASE_URL = "https://fantasy.premierleague.com/api/"
# FPL turns away requests without a browser-like agent.
USER_AGENT = "Mozilla/5.0 (compatible; PremierStat data refresh)"


class FplError(RuntimeError):
    pass


class FplClient:
    def __init__(self, base_url: str = BASE_URL, timeout: float = 20.0, retries: int = 3, backoff: float = 2.0):
        self.base_url = base_url
        self.timeout = timeout
        self.retries = retries
        self.backoff = backoff

    def _get(self, path: str):
        url = self.base_url + path
        last_error: Exception | None = None
        for attempt in range(self.retries):
            try:
                request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
                with urllib.request.urlopen(request, timeout=self.timeout) as response:
                    return json.load(response)
            except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as error:
                last_error = error
                # 4xx other than rate limiting will not get better on retry
                if isinstance(error, urllib.error.HTTPError) and error.code < 500 and error.code != 429:
                    break
                time.sleep(self.backoff * (2 ** attempt))
        raise FplError(f"GET {url} failed: {last_error}")

    def bootstrap(self) -> dict:
        data = self._get("bootstrap-static/")
        _expect(data, dict, ("elements", "teams", "events"), "bootstrap-static")
        return data

    def fixtures(self) -> list:
        data = self._get("fixtures/")
        _expect(data, list, (), "fixtures")
        return data

    def regions(self) -> list:
        data = self._get("regions/")
        _expect(data, list, (), "regions")
        return data

    def live(self, gameweek: int) -> dict:
        data = self._get(f"event/{gameweek}/live/")
        _expect(data, dict, ("elements",), f"event/{gameweek}/live")
        return data


def _expect(data, kind: type, keys: tuple, what: str) -> None:
    """Fail loudly if FPL changes the shape of a payload, instead of loading nonsense."""
    if not isinstance(data, kind):
        raise FplError(f"{what}: expected a {kind.__name__}, got {type(data).__name__}")
    missing = [key for key in keys if key not in data]
    if missing:
        raise FplError(f"{what}: missing {', '.join(missing)}")
