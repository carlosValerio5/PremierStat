"""A tiny synthetic league in the shape of the FPL API payloads (no real player data).

Gameweek 1: Arsenal 2–1 Man City, Spurs 0–0 Hull City.
Gameweek 2: Man City 1–3 Spurs; Arsenal and Hull City play each other twice (a double gameweek).
Gameweek 3 (current): Hull City v Man City not started yet; one fixture postponed with no date.
"""
from __future__ import annotations

import copy

TEAMS = [
    {"id": 1, "name": "Arsenal", "short_name": "ARS"},
    {"id": 2, "name": "Man City", "short_name": "MCI"},
    {"id": 3, "name": "Spurs", "short_name": "TOT"},
    {"id": 4, "name": "Hull City", "short_name": "HUL"},
]

REGIONS = [
    {"id": 1, "name": "England", "iso_code_short": "EN", "iso_code_long": "ENG"},
    {"id": 2, "name": "France", "iso_code_short": "FR", "iso_code_long": "FRA"},
]


def element(id, team, element_type, first, second, *, known="", minutes=0, starts=0, goals=0, assists=0,
            xg="0.00", xa="0.00", yellow=0, red=0, creativity="0.0", region=1, birth="2000-06-15"):
    return {"id": id, "team": team, "element_type": element_type, "first_name": first, "second_name": second,
            "known_name": known, "minutes": minutes, "starts": starts, "goals_scored": goals, "assists": assists,
            "expected_goals": xg, "expected_assists": xa, "yellow_cards": yellow, "red_cards": red,
            "creativity": creativity, "region": region, "birth_date": birth, "now_cost": 55}


def fixture(id, event, home, away, kickoff, *, score=None, started=False, finished=False):
    home_goals, away_goals = score if score else (None, None)
    return {"id": id, "event": event, "team_h": home, "team_a": away, "kickoff_time": kickoff,
            "team_h_score": home_goals, "team_a_score": away_goals, "started": started,
            "finished": finished, "finished_provisional": finished}


def live_entry(id, fixtures_minutes: dict[int, int], *, goals=0, assists=0, xg="0.00", xa="0.00", starts=1):
    minutes = sum(fixtures_minutes.values())
    explain = [{"fixture": fid, "stats": [{"identifier": "minutes", "points": 2, "value": mins}]}
               for fid, mins in fixtures_minutes.items()]
    return {"id": id, "stats": {"minutes": minutes, "starts": starts, "goals_scored": goals, "assists": assists,
                                "expected_goals": xg, "expected_assists": xa, "yellow_cards": 0, "red_cards": 0},
            "explain": explain}


def league():
    """bootstrap, fixtures, regions and live payloads for the synthetic league."""
    bootstrap = {
        "events": [
            {"id": 1, "deadline_time": "2026-08-21T17:30:00Z", "finished": True, "is_current": False},
            {"id": 2, "deadline_time": "2026-08-28T17:30:00Z", "finished": True, "is_current": False},
            {"id": 3, "deadline_time": "2026-09-04T17:30:00Z", "finished": False, "is_current": True},
        ],
        "teams": TEAMS,
        "elements": [
            element(1, 1, 3, "Alex", "Test", minutes=270, starts=3, goals=2, assists=1, xg="1.30", xa="0.90",
                    creativity="120.5", birth="2001-09-05"),
            element(2, 2, 4, "Ben", "Sample", known="Benny", minutes=180, starts=2, goals=1, xg="1.90",
                    creativity="40.0", region=2, birth="1995-01-01"),
            element(3, 3, 2, "Danilo", "Santos", known="Danilo", minutes=180, starts=2, xg="0.30", creativity="10.0"),
            element(4, 2, 2, "Danilo", "Pereira", known="Danilo", minutes=0),          # never played
            element(5, 4, 1, "Carl", "Keeper", minutes=270, starts=3, creativity="0.0", region=None, birth=None),
            element(6, 1, 5, "Mikel", "Coach"),                                       # not a player
        ],
    }
    fixtures = [
        fixture(1, 1, 1, 2, "2026-08-22T14:00:00Z", score=(2, 1), started=True, finished=True),
        fixture(2, 1, 3, 4, "2026-08-23T15:30:00Z", score=(0, 0), started=True, finished=True),
        fixture(3, 2, 2, 3, "2026-08-29T11:30:00Z", score=(1, 3), started=True, finished=True),
        fixture(4, 2, 1, 4, "2026-08-30T14:00:00Z", score=(1, 0), started=True, finished=True),
        fixture(5, 2, 4, 1, "2026-09-01T19:00:00Z", score=(2, 2), started=True, finished=True),
        fixture(6, 3, 4, 2, "2026-09-05T14:00:00Z"),
        fixture(7, 3, 1, 3, None),                                                     # postponed
    ]
    lives = {
        1: {"elements": [live_entry(1, {1: 90}, goals=1, xg="0.50"), live_entry(2, {1: 90}, goals=1, xg="1.20"),
                         live_entry(3, {2: 90}, xg="0.10"), live_entry(5, {2: 90}),
                         live_entry(4, {1: 0}, starts=0)]},
        2: {"elements": [live_entry(1, {4: 90, 5: 90}, goals=1, xg="0.80", starts=2),
                         live_entry(2, {3: 90}, xg="0.70"), live_entry(3, {3: 90}, xg="0.20"),
                         live_entry(5, {4: 90, 5: 90}, starts=2)]},
        3: {"elements": []},
    }
    return bootstrap, fixtures, REGIONS, lives


class FakeClient:
    """Stands in for FplClient; counts live() calls."""

    def __init__(self):
        self.bootstrap_data, self.fixtures_data, self.regions_data, self.lives = league()
        self.live_calls: list[int] = []

    def bootstrap(self):
        return copy.deepcopy(self.bootstrap_data)

    def fixtures(self):
        return copy.deepcopy(self.fixtures_data)

    def regions(self):
        return copy.deepcopy(self.regions_data)

    def live(self, gameweek):
        self.live_calls.append(gameweek)
        return copy.deepcopy(self.lives[gameweek])
