"""Refresh the current Premier League season from the FPL API into PremierStat's database.

    cd DataScraping
    INGEST_DATABASE_URL=postgresql://user:pass@host:5432/db python -m ingest.main [--full]

A normal run fetches 3 to 5 FPL endpoints and writes only if something changed. --full re-reads
every gameweek so far (the first run of a season does this on its own).
"""
from __future__ import annotations

import argparse
import logging
import os
import sys
from datetime import datetime, timezone

import psycopg

from . import load, transform
from .fpl_client import FplClient

log = logging.getLogger("ingest")


def refresh(conn: psycopg.Connection, client, *, full: bool = False, now: datetime | None = None) -> dict:
    """One refresh. Returns a summary: status is 'ok' (data written) or 'unchanged'."""
    now = now or datetime.now(timezone.utc)
    started = now

    bootstrap = client.bootstrap()
    fixtures = client.fixtures()
    regions = client.regions()
    season = transform.season_code(bootstrap)
    gameweek = transform.current_gameweek(bootstrap)

    stored = load.stored_gameweek_rows(conn, season)
    if not stored:
        full = True  # first run of the season: backfill every gameweek
    gameweeks = transform.gameweeks_to_fetch(bootstrap, full)
    lives = {gw: client.live(gw) for gw in gameweeks}

    # Fingerprint only the incremental window so full and incremental runs compare equal;
    # a full run always writes (it exists to pick up corrections to older gameweeks).
    window = transform.gameweeks_to_fetch(bootstrap, full=False)
    fingerprint = transform.fingerprint(bootstrap, fixtures, {gw: lives[gw] for gw in window if gw in lives})
    with conn.transaction():
        load.ensure_season(conn, season, transform.season_label(season))
        if not full and fingerprint == load.last_fingerprint(conn, season):
            load.mark_checked(conn, season, gameweek, now)
            load.record_run(conn, season, started, "unchanged", fingerprint=fingerprint)
            return {"status": "unchanged", "season": season, "gameweek": gameweek}

        players_fpl = transform.players_only(bootstrap)
        clubs = transform.clubs_by_team_id(bootstrap)
        fetched = [row for gw, live in lives.items()
                   for row in transform.gameweek_rows(live, gw, players_fpl, fixtures, clubs)]
        all_gameweek_rows = [row for row in stored if row["gw"] not in lives] + fetched

        players = transform.player_rows(bootstrap, regions, transform.appearances_by_player(all_gameweek_rows),
                                        now.astimezone(transform.LONDON).date())
        matches = transform.match_rows(fixtures, clubs, transform.xg_by_fixture_side(all_gameweek_rows))
        teams = transform.team_rows(players, matches, clubs)

        load.write_refresh(conn, season, gameweeks, fetched, players, teams, matches)
        load.mark_checked(conn, season, gameweek, now)
        load.record_run(conn, season, started, "ok", fingerprint=fingerprint,
                        players=len(players), matches=len(matches))

    return {"status": "ok", "season": season, "gameweek": gameweek, "gameweeks_fetched": gameweeks,
            "players": len(players), "teams": len(teams), "matches": len(matches),
            "finished": sum(1 for match in matches if match["status"] == "finished")}


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--full", action="store_true", help="re-read every gameweek so far")
    args = parser.parse_args(argv)
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")

    url = os.environ.get("INGEST_DATABASE_URL")
    if not url:
        log.error("Set INGEST_DATABASE_URL to a postgresql:// connection URL.")
        return 2

    started = datetime.now(timezone.utc)
    # autocommit: the reads stay outside the one write transaction that refresh() opens.
    # No server-side prepared statements: the production database may sit behind a transaction
    # pooler (the API turns them off for the same reason; see application-production.properties).
    with psycopg.connect(url, autocommit=True, prepare_threshold=None) as conn:
        try:
            summary = refresh(conn, FplClient(), full=args.full, now=started)
        except Exception as error:
            log.exception("Refresh failed; the previous data is untouched.")
            try:
                with conn.transaction():
                    load.record_run(conn, "unknown", started, "failed", error=f"{type(error).__name__}: {error}"[:2000])
            except Exception:
                log.exception("Could not record the failed run.")
            return 1

    log.info("Refresh %s: %s", summary["status"], summary)
    return 0


if __name__ == "__main__":
    sys.exit(main())
