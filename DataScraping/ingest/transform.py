"""Pure functions that turn FPL API payloads into PremierStat rows. No network or database here.

Row shapes match the csvs.* tables (see premierstats_back/src/main/resources/db/migration).
Stats FPL does not publish (penalties scored, npxG, progressive carries and passes, attendance,
referee) are left as None.
"""
from __future__ import annotations

import hashlib
import json
from collections import Counter, defaultdict
from datetime import date, datetime
from zoneinfo import ZoneInfo

from .clubs import Club, club_for

LONDON = ZoneInfo("Europe/London")
POSITIONS = {1: "GK", 2: "DF", 3: "MF", 4: "FW"}
# FBref wrote the home nations as "eng ENG"; FPL's ISO-style codes for them are made up ("EN", "S1").
HOME_NATIONS = {"ENG": "eng", "SCO": "sco", "WAL": "wal", "NIR": "nir"}
# FPL gives ISO 3166 codes; football (and the 2023/24 data) uses FIFA codes where they differ.
ISO_TO_FIFA = {
    "DEU": "GER", "NLD": "NED", "CHE": "SUI", "PRT": "POR", "HRV": "CRO", "DNK": "DEN", "GRC": "GRE",
    "URY": "URU", "PRY": "PAR", "CHL": "CHI", "ZAF": "RSA", "DZA": "ALG", "BGR": "BUL", "CRI": "CRC",
    "HND": "HON", "GTM": "GUA", "ZWE": "ZIM", "ZMB": "ZAM", "AGO": "ANG", "TGO": "TOG", "PHL": "PHI",
    "MYS": "MAS", "SAU": "KSA", "ARE": "UAE", "GMB": "GAM", "MDG": "MAD", "HTI": "HAI", "TTO": "TRI",
    "GRD": "GRN", "VCT": "VIN", "KNA": "SKN", "GNQ": "EQG", "TZA": "TAN", "SDN": "SUD", "NPL": "NEP",
    "VNM": "VIE", "XKX": "KVX", "IRN": "IRN",
}


# --- Season and gameweeks -------------------------------------------------------------------

def season_code(bootstrap: dict) -> str:
    """'2026-27' from the first gameweek's deadline."""
    first = min(bootstrap["events"], key=lambda event: event["id"])
    year = int(first["deadline_time"][:4])
    return f"{year}-{(year + 1) % 100:02d}"


def season_label(code: str) -> str:
    return code.replace("-", "/")


def current_gameweek(bootstrap: dict) -> int | None:
    events = bootstrap["events"]
    current = [event["id"] for event in events if event.get("is_current")]
    if current:
        return current[0]
    finished = [event["id"] for event in events if event.get("finished")]
    return max(finished) if finished else None


def gameweeks_to_fetch(bootstrap: dict, full: bool) -> list[int]:
    """Every gameweek so far for a full run, otherwise the current and previous one
    (the previous one picks up FPL's post-match corrections)."""
    current = current_gameweek(bootstrap)
    if current is None:
        return []
    if full:
        return list(range(1, current + 1))
    return sorted({max(1, current - 1), current})


# --- Lookups --------------------------------------------------------------------------------

def clubs_by_team_id(bootstrap: dict) -> dict[int, Club]:
    return {team["id"]: club_for(team["name"], team.get("short_name", "")) for team in bootstrap["teams"]}


def players_only(bootstrap: dict) -> list[dict]:
    """Elements that are players (FPL has used other element types, e.g. managers)."""
    return [element for element in bootstrap["elements"] if element["element_type"] in POSITIONS]


def nation(region_id: int | None, regions_by_id: dict[int, dict]) -> str | None:
    """FBref-style nation, e.g. 'fr FRA' or 'eng ENG'."""
    region = regions_by_id.get(region_id) if region_id else None
    if not region:
        return None
    long_code = region["iso_code_long"]
    short_code = HOME_NATIONS.get(long_code, region["iso_code_short"].lower())
    return f"{short_code} {ISO_TO_FIFA.get(long_code, long_code)}"


def age_on(birth_date: str | None, today: date) -> int | None:
    if not birth_date:
        return None
    born = date.fromisoformat(birth_date)
    return today.year - born.year - ((today.month, today.day) < (born.month, born.day))


def player_names(players: list[dict], clubs: dict[int, Club]) -> dict[int, str]:
    """Display names, unique within the season (the API looks players up by name).

    FPL's known_name is the common name ('Gabriel Magalhães'); otherwise first + second name.
    Two players with the same name get their club code appended: 'Danilo (NFO)'.
    """
    def base(element: dict) -> str:
        return (element.get("known_name") or f"{element['first_name']} {element['second_name']}").strip()

    counts = Counter(base(element) for element in players)
    names = {}
    for element in players:
        name = base(element)
        if counts[name] > 1:
            name = f"{name} ({clubs[element['team']].code})"
        names[element["id"]] = name
    # Still clashing (same name at the same club): fall back to the FPL id
    clashes = Counter(names.values())
    for element_id, name in names.items():
        if clashes[name] > 1:
            names[element_id] = f"{name} #{element_id}"
    return names


def _float(value) -> float:
    return float(value or 0)


# --- Gameweek rows --------------------------------------------------------------------------

def gameweek_rows(live: dict, gameweek: int, players: list[dict], fixtures: list[dict],
                  clubs: dict[int, Club]) -> list[dict]:
    """One row per player who played in the gameweek.

    fixture_id is set when the player's team played once that gameweek, so the player's xG
    can be credited to that match. Appearances count the fixtures the player got minutes in.
    """
    team_of = {element["id"]: element["team"] for element in players}
    fixtures_by_id = {fixture["id"]: fixture for fixture in fixtures}
    rows = []
    for element in live["elements"]:
        team_id = team_of.get(element["id"])
        stats = element["stats"]
        if team_id is None or not stats.get("minutes"):
            continue

        explain = element.get("explain") or []
        fixture_ids = {entry["fixture"] for entry in explain}
        appearances = sum(
            1 for entry in explain
            if any(stat["identifier"] == "minutes" and stat["value"] > 0 for stat in entry.get("stats", []))
        ) or 1

        fixture_id = None
        if len(fixture_ids) == 1:
            only = fixtures_by_id.get(next(iter(fixture_ids)))
            # A player who changed clubs mid-season may have played this one for his old club
            if only and team_id in (only["team_h"], only["team_a"]):
                fixture_id = only["id"]

        rows.append({
            "player_source_id": element["id"],
            "gw": gameweek,
            "fixture_id": fixture_id,
            "team": clubs[team_id].slug,
            "appearances": appearances,
            "minutes": stats["minutes"],
            "starts": stats.get("starts", 0),
            "goals": stats.get("goals_scored", 0),
            "assists": stats.get("assists", 0),
            "xg": _float(stats.get("expected_goals")),
            "xa": _float(stats.get("expected_assists")),
            "yellow": stats.get("yellow_cards", 0),
            "red": stats.get("red_cards", 0),
        })
    return rows


def appearances_by_player(gameweek_rows_all: list[dict]) -> dict[int, int]:
    totals: dict[int, int] = defaultdict(int)
    for row in gameweek_rows_all:
        totals[row["player_source_id"]] += row["appearances"]
    return dict(totals)


def xg_by_fixture_side(gameweek_rows_all: list[dict]) -> dict[tuple[int, str], float]:
    """Summed player xG per (fixture id, club slug). Teams with two matches in a gameweek have
    no fixture_id on their rows, so their matches get no xG."""
    totals: dict[tuple[int, str], float] = defaultdict(float)
    for row in gameweek_rows_all:
        if row["fixture_id"] is not None:
            totals[(row["fixture_id"], row["team"])] += row["xg"]
    return {key: round(value, 2) for key, value in totals.items()}


# --- Players, matches and teams ---------------------------------------------------------------

def player_rows(bootstrap: dict, regions: list[dict], appearances: dict[int, int], today: date) -> list[dict]:
    """Season totals for every player who has played this season."""
    players = players_only(bootstrap)
    clubs = clubs_by_team_id(bootstrap)
    regions_by_id = {region["id"]: region for region in regions}
    names = player_names(players, clubs)
    rows = []
    for element in players:
        minutes = element["minutes"]
        if not minutes:
            continue
        rows.append({
            "source_id": element["id"],
            "name": names[element["id"]],
            "nation": nation(element.get("region"), regions_by_id),
            "pos": POSITIONS[element["element_type"]],
            "age": age_on(element.get("birth_date"), today),
            "mp": max(appearances.get(element["id"], 0), 1),
            "starts": element["starts"],
            "min": float(minutes),
            "ninetys": round(minutes / 90, 1),
            "gls": element["goals_scored"],
            "ast": element["assists"],
            "pk": None,
            "crdy": element["yellow_cards"],
            "crdr": element["red_cards"],
            "xg": round(_float(element["expected_goals"]), 2),
            "npxg": None,
            "xag": round(_float(element["expected_assists"]), 2),
            "prgc": None,
            "prgp": None,
            "team": clubs[element["team"]].slug,
            "creativity": _float(element.get("creativity")),
        })
    return rows


def match_status(fixture: dict) -> str:
    if fixture.get("finished") or fixture.get("finished_provisional"):
        return "finished"
    if fixture.get("started"):
        return "live"
    return "scheduled"


def match_rows(fixtures: list[dict], clubs: dict[int, Club], xg: dict[tuple[int, str], float]) -> list[dict]:
    """Every scheduled fixture; unscheduled ones (postponed, no kick-off time) are left out."""
    rows = []
    for fixture in fixtures:
        if not fixture.get("kickoff_time"):
            continue
        kickoff = datetime.fromisoformat(fixture["kickoff_time"].replace("Z", "+00:00")).astimezone(LONDON)
        home, away = clubs[fixture["team_h"]], clubs[fixture["team_a"]]
        status = match_status(fixture)
        home_goals, away_goals = fixture.get("team_h_score"), fixture.get("team_a_score")
        has_score = status != "scheduled" and home_goals is not None and away_goals is not None

        result = None
        if status == "finished" and has_score:
            result = "H" if home_goals > away_goals else "A" if away_goals > home_goals else "T"

        rows.append({
            "source_id": fixture["id"],
            "wk": fixture.get("event"),
            "day": kickoff.strftime("%a"),
            "date": kickoff.date(),
            "time_match": kickoff.time().replace(second=0, microsecond=0),
            "home": home.short,
            "away": away.short,
            "score": f"{home_goals}–{away_goals}" if has_score else None,
            "xg_home": xg.get((fixture["id"], home.slug)) if has_score else None,
            "xg_away": xg.get((fixture["id"], away.slug)) if has_score else None,
            "venue": home.stadium or None,
            "result": result,
            "status": status,
        })
    return rows


def team_rows(players: list[dict], matches: list[dict], clubs: dict[int, Club]) -> list[dict]:
    """Club season totals built from the player rows, like FBref's squad totals.

    Age is the minutes-weighted average age; minutes and 90s count the club's finished matches.
    """
    by_team: dict[str, list[dict]] = defaultdict(list)
    for player in players:
        by_team[player["team"]].append(player)

    played: Counter = Counter()
    for match in matches:
        if match["status"] == "finished":
            played[match["home"]] += 1
            played[match["away"]] += 1

    rows = []
    for club in {club.slug: club for club in clubs.values()}.values():
        squad = by_team.get(club.slug, [])
        mp = played[club.short]
        aged = [(player["age"], player["min"]) for player in squad if player["age"] is not None]
        minutes = sum(weight for _, weight in aged)
        rows.append({
            "name": club.slug,
            "age": round(sum(age * weight for age, weight in aged) / minutes, 1) if minutes else None,
            "mp": mp,
            "starts": sum(player["starts"] for player in squad),
            "min": float(mp * 90),
            "ninetys": float(mp),
            "gls": sum(player["gls"] for player in squad),
            "ast": sum(player["ast"] for player in squad),
            "pk": None,
            "crdy": sum(player["crdy"] for player in squad),
            "crdr": sum(player["crdr"] for player in squad),
            "xg": round(sum(player["xg"] for player in squad), 1),
            "npxg": None,
            "xag": round(sum(player["xag"] for player in squad), 1),
            "prgc": None,
            "prgp": None,
        })
    return rows


# --- Change detection -----------------------------------------------------------------------

PLAYER_FIELDS = ("id", "team", "minutes", "starts", "goals_scored", "assists", "expected_goals",
                 "expected_assists", "yellow_cards", "red_cards", "creativity", "known_name",
                 "first_name", "second_name", "element_type", "region", "birth_date")
FIXTURE_FIELDS = ("id", "event", "kickoff_time", "team_h", "team_a", "team_h_score", "team_a_score",
                  "started", "finished", "finished_provisional")
# Bonus points, BPS and ICT keep moving after the final whistle; only these reach the app.
LIVE_FIELDS = ("minutes", "starts", "goals_scored", "assists", "expected_goals", "expected_assists",
               "yellow_cards", "red_cards")


def fingerprint(bootstrap: dict, fixtures: list[dict], lives: dict[int, dict]) -> str:
    """Hash of everything the app shows, so a run with nothing new can skip the database writes.
    Prices, ownership and other fantasy-only fields are left out because they change constantly."""
    material = {
        "players": [{field: element.get(field) for field in PLAYER_FIELDS} for element in bootstrap["elements"]],
        "fixtures": [{field: fixture.get(field) for field in FIXTURE_FIELDS} for fixture in fixtures],
        "live": {gw: sorted((element["id"], [element["stats"].get(field) for field in LIVE_FIELDS],
                             sorted({entry["fixture"] for entry in element.get("explain") or []}))
                            for element in live["elements"]) for gw, live in lives.items()},
    }
    return hashlib.sha256(json.dumps(material, sort_keys=True, default=str).encode()).hexdigest()
