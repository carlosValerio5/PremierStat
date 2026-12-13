"""Runs a refresh against a real database.

Set INGEST_TEST_DATABASE_URL to a throwaway database that has DataBase/import.sql and the backend's
Flyway migrations applied; the test is skipped otherwise. It writes a fake 2026-27 season.
"""
import os
import unittest
from datetime import datetime, timezone

from ingest.tests.fakes import FakeClient

URL = os.environ.get("INGEST_TEST_DATABASE_URL")


@unittest.skipUnless(URL, "INGEST_TEST_DATABASE_URL is not set")
class RefreshTest(unittest.TestCase):
    def setUp(self):
        import psycopg
        self.conn = psycopg.connect(URL, autocommit=True)
        for table in ("player_gameweek", "players_data", "teams_data", "matches", "ingest_run"):
            self.conn.execute(f"DELETE FROM csvs.{table} WHERE season = '2026-27'")
        self.conn.execute("UPDATE csvs.season SET is_current = FALSE, last_updated = NULL WHERE code <> '2023-24'")
        self.conn.execute("UPDATE csvs.season SET is_current = TRUE WHERE code = '2023-24'")

    def tearDown(self):
        self.conn.close()

    def scalar(self, sql, *params):
        return self.conn.execute(sql, params).fetchone()[0]

    def test_first_run_backfills_then_unchanged_then_updates(self):
        from ingest.main import refresh
        client = FakeClient()
        now = datetime(2026, 9, 4, 12, tzinfo=timezone.utc)

        summary = refresh(self.conn, client, now=now)
        self.assertEqual(summary["status"], "ok")
        self.assertEqual(client.live_calls, [1, 2, 3])          # nothing stored yet: full backfill
        self.assertEqual(self.scalar("SELECT count(*) FROM csvs.players_data WHERE season = '2026-27'"), 4)
        self.assertEqual(self.scalar("SELECT count(*) FROM csvs.teams_data WHERE season = '2026-27'"), 4)
        self.assertEqual(self.scalar("SELECT count(*) FROM csvs.matches WHERE season = '2026-27'"), 6)
        self.assertEqual(self.scalar("SELECT csvs.current_season()"), "2026-27")
        self.assertEqual(self.scalar("SELECT mp FROM csvs.players_data WHERE season = '2026-27' AND name = 'Alex Test'"), 3)
        self.assertIsNotNone(self.scalar(
            "SELECT z_creativity FROM csvs.players_data WHERE season = '2026-27' AND name = 'Alex Test'"))
        self.assertGreater(self.scalar("SELECT min(match_id) FROM csvs.matches WHERE season = '2026-27'"), 379)
        self.assertEqual(self.scalar("SELECT count(*) FROM csvs.players_data WHERE season = '2023-24'"), 734)

        client.live_calls.clear()
        again = refresh(self.conn, client, now=now)
        self.assertEqual(again["status"], "unchanged")
        self.assertEqual(client.live_calls, [2, 3])             # incremental: current and previous

        # The upcoming match kicks off and ends
        client.fixtures_data[5].update(team_h_score=0, team_a_score=4, started=True, finished_provisional=True)
        third = refresh(self.conn, client, now=now)
        self.assertEqual(third["status"], "ok")
        self.assertEqual(self.scalar("SELECT score FROM csvs.matches WHERE season = '2026-27' AND source_id = 6"), "0–4")
        self.assertEqual(self.scalar("SELECT mp FROM csvs.teams_data WHERE season = '2026-27' AND name = 'Hull-City'"), 4)
        # gameweek rows for gameweek 1 survived the incremental run
        self.assertEqual(self.scalar("SELECT mp FROM csvs.players_data WHERE season = '2026-27' AND name = 'Alex Test'"), 3)
        self.assertEqual(self.scalar("SELECT count(*) FROM csvs.matches WHERE season = '2026-27'"), 6)

        # The nightly full run re-reads every gameweek and writes even with nothing new
        client.live_calls.clear()
        nightly = refresh(self.conn, client, full=True, now=now)
        self.assertEqual((nightly["status"], client.live_calls), ("ok", [1, 2, 3]))
        self.assertEqual(refresh(self.conn, client, now=now)["status"], "unchanged")
        self.assertEqual(self.scalar("SELECT count(*) FROM csvs.ingest_run WHERE season = '2026-27'"), 5)


if __name__ == "__main__":
    unittest.main()
