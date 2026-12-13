"""Database side of the ingest job: reads what is stored and writes a refresh in one transaction."""
from __future__ import annotations

from datetime import datetime, timezone

import psycopg
from psycopg.rows import dict_row

PLAYER_COLUMNS = ("season", "source_id", "name", "nation", "pos", "age", "mp", "starts", "min", "ninetys",
                  "gls", "ast", "pk", "crdy", "crdr", "xg", "npxg", "xag", "prgc", "prgp", "team", "creativity")
TEAM_COLUMNS = ("season", "name", "age", "mp", "starts", "min", "ninetys", "gls", "ast", "pk", "crdy", "crdr",
                "xg", "npxg", "xag", "prgc", "prgp")
MATCH_COLUMNS = ("season", "source_id", "wk", "day", "date", "time_match", "home", "xg_home", "score",
                 "xg_away", "away", "venue", "result", "status")
GAMEWEEK_COLUMNS = ("season", "player_source_id", "gw", "fixture_id", "team", "appearances", "minutes", "starts",
                    "goals", "assists", "xg", "xa", "yellow", "red")


def _upsert(table: str, columns: tuple, conflict: tuple) -> str:
    updates = ", ".join(f"{column} = EXCLUDED.{column}" for column in columns if column not in conflict)
    return (f"INSERT INTO csvs.{table} ({', '.join(columns)}) "
            f"VALUES ({', '.join(f'%({column})s' for column in columns)}) "
            f"ON CONFLICT ({', '.join(conflict)}) DO UPDATE SET {updates}")


def _with_season(rows: list[dict], season: str) -> list[dict]:
    return [{**row, "season": season} for row in rows]


def stored_gameweek_rows(conn: psycopg.Connection, season: str) -> list[dict]:
    with conn.cursor(row_factory=dict_row) as cur:
        cur.execute(f"SELECT {', '.join(GAMEWEEK_COLUMNS)} FROM csvs.player_gameweek WHERE season = %s", (season,))
        return cur.fetchall()


def last_fingerprint(conn: psycopg.Connection, season: str) -> str | None:
    row = conn.execute(
        "SELECT fingerprint FROM csvs.ingest_run WHERE season = %s AND status IN ('ok', 'unchanged') "
        "ORDER BY id DESC LIMIT 1", (season,)).fetchone()
    return row[0] if row else None


def ensure_season(conn: psycopg.Connection, season: str, label: str) -> None:
    conn.execute("INSERT INTO csvs.season (code, label, source) VALUES (%s, %s, 'fpl') ON CONFLICT (code) DO NOTHING",
                 (season, label))


def mark_checked(conn: psycopg.Connection, season: str, gameweek: int | None, now: datetime) -> None:
    """The season is current and its data was confirmed fresh at `now`."""
    conn.execute("UPDATE csvs.season SET is_current = FALSE WHERE is_current AND code <> %s", (season,))
    conn.execute("UPDATE csvs.season SET is_current = TRUE, gameweek = %s, last_updated = %s WHERE code = %s",
                 (gameweek, now, season))


def record_run(conn: psycopg.Connection, season: str, started: datetime, status: str, *, fingerprint=None,
               players=None, matches=None, error=None) -> None:
    conn.execute(
        "INSERT INTO csvs.ingest_run (season, started_at, finished_at, status, fingerprint, players, matches, error) "
        "VALUES (%s, %s, %s, %s, %s, %s, %s, %s)",
        (season, started, datetime.now(timezone.utc), status, fingerprint, players, matches, error))


def write_refresh(conn: psycopg.Connection, season: str, gameweeks: list[int], gameweek_rows: list[dict],
                  players: list[dict], teams: list[dict], matches: list[dict]) -> None:
    """Replace the fetched gameweeks and upsert players, teams and matches, then recompute z-scores."""
    with conn.cursor() as cur:
        cur.execute("DELETE FROM csvs.player_gameweek WHERE season = %s AND gw = ANY(%s)", (season, gameweeks))
        if gameweek_rows:
            cur.executemany(_upsert("player_gameweek", GAMEWEEK_COLUMNS, ("season", "player_source_id", "gw")),
                            _with_season(gameweek_rows, season))
        cur.executemany(_upsert("players_data", PLAYER_COLUMNS, ("season", "source_id")), _with_season(players, season))
        cur.executemany(_upsert("teams_data", TEAM_COLUMNS, ("season", "name")), _with_season(teams, season))
        cur.executemany(_upsert("matches", MATCH_COLUMNS, ("season", "source_id")), _with_season(matches, season))
        # Same formula as DataBase/import.sql, per season. FPL seasons have no progressive passes,
        # so their playmaker score uses the creativity z-score instead.
        cur.execute("""
            WITH stats AS (
                SELECT AVG(prgp) AS mean_pp, STDDEV(prgp) AS std_pp,
                       AVG(ast) AS mean_ast, STDDEV(ast) AS std_ast,
                       AVG(xag) AS mean_xag, STDDEV(xag) AS std_xag,
                       AVG(gls) AS mean_gls, STDDEV(gls) AS std_gls,
                       AVG(xg) AS mean_xg, STDDEV(xg) AS std_xg,
                       AVG(creativity) AS mean_cr, STDDEV(creativity) AS std_cr
                FROM csvs.players_data WHERE season = %(season)s
            )
            UPDATE csvs.players_data SET
                z_progressive_passes = (prgp - stats.mean_pp) / NULLIF(stats.std_pp, 0),
                z_assists = (ast - stats.mean_ast) / NULLIF(stats.std_ast, 0),
                z_xag = (xag - stats.mean_xag) / NULLIF(stats.std_xag, 0),
                z_goals = (gls - stats.mean_gls) / NULLIF(stats.std_gls, 0),
                z_xg = (xg - stats.mean_xg) / NULLIF(stats.std_xg, 0),
                z_creativity = (creativity - stats.mean_cr) / NULLIF(stats.std_cr, 0)
            FROM stats
            WHERE season = %(season)s
        """, {"season": season})
