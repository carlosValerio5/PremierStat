import unittest
from datetime import date, time

from ingest import transform
from ingest.clubs import club_for
from ingest.tests.fakes import league


class SeasonTest(unittest.TestCase):
    def setUp(self):
        self.bootstrap, *_ = league()

    def test_season_from_first_deadline(self):
        self.assertEqual(transform.season_code(self.bootstrap), "2026-27")
        self.assertEqual(transform.season_label("2026-27"), "2026/27")

    def test_gameweeks_to_fetch(self):
        self.assertEqual(transform.current_gameweek(self.bootstrap), 3)
        self.assertEqual(transform.gameweeks_to_fetch(self.bootstrap, full=True), [1, 2, 3])
        self.assertEqual(transform.gameweeks_to_fetch(self.bootstrap, full=False), [2, 3])


class LookupTest(unittest.TestCase):
    def test_clubs_use_the_app_naming(self):
        self.assertEqual(club_for("Man City").slug, "Manchester-City")
        self.assertEqual(club_for("Man City").short, "Manchester City")
        self.assertEqual(club_for("Spurs").short, "Tottenham")
        self.assertEqual(club_for("Nott'm Forest").short, "Nott'ham Forest")
        self.assertEqual(club_for("Hull City").slug, "Hull-City")
        unknown = club_for("Made Up Rovers", "MUR")
        self.assertEqual((unknown.slug, unknown.short, unknown.code), ("Made-Up-Rovers", "Made Up Rovers", "MUR"))

    def test_nation_matches_fbref_style(self):
        regions = {1: {"iso_code_short": "EN", "iso_code_long": "ENG"},
                   2: {"iso_code_short": "FR", "iso_code_long": "FRA"},
                   3: {"iso_code_short": "S1", "iso_code_long": "SCO"},
                   4: {"iso_code_short": "DE", "iso_code_long": "DEU"}}
        self.assertEqual(transform.nation(1, regions), "eng ENG")
        self.assertEqual(transform.nation(2, regions), "fr FRA")
        self.assertEqual(transform.nation(3, regions), "sco SCO")
        self.assertEqual(transform.nation(4, regions), "de GER")          # FIFA code, as FBref wrote it
        self.assertIsNone(transform.nation(None, regions))

    def test_age(self):
        self.assertEqual(transform.age_on("2001-09-05", date(2026, 9, 4)), 24)
        self.assertEqual(transform.age_on("2001-09-05", date(2026, 9, 5)), 25)
        self.assertIsNone(transform.age_on(None, date(2026, 9, 5)))

    def test_duplicate_names_get_the_club_code(self):
        bootstrap, *_ = league()
        names = transform.player_names(transform.players_only(bootstrap), transform.clubs_by_team_id(bootstrap))
        self.assertEqual(names[2], "Benny")          # known_name wins
        self.assertEqual(names[1], "Alex Test")
        self.assertEqual(names[3], "Danilo (TOT)")
        self.assertEqual(names[4], "Danilo (MCI)")


class RowsTest(unittest.TestCase):
    def setUp(self):
        self.bootstrap, self.fixtures, self.regions, self.lives = league()
        self.players_fpl = transform.players_only(self.bootstrap)
        self.clubs = transform.clubs_by_team_id(self.bootstrap)
        self.gw_rows = [row for gw, live in self.lives.items()
                        for row in transform.gameweek_rows(live, gw, self.players_fpl, self.fixtures, self.clubs)]

    def test_gameweek_rows(self):
        by_key = {(row["player_source_id"], row["gw"]): row for row in self.gw_rows}
        self.assertNotIn((4, 1), by_key)                       # 0 minutes: no row
        self.assertEqual(by_key[(1, 1)]["fixture_id"], 1)
        self.assertEqual(by_key[(1, 1)]["team"], "Arsenal")
        self.assertIsNone(by_key[(1, 2)]["fixture_id"])        # double gameweek
        self.assertEqual(by_key[(1, 2)]["appearances"], 2)
        self.assertEqual(transform.appearances_by_player(self.gw_rows)[1], 3)

    def test_match_xg_is_summed_and_left_out_for_double_gameweeks(self):
        xg = transform.xg_by_fixture_side(self.gw_rows)
        matches = {m["source_id"]: m for m in transform.match_rows(self.fixtures, self.clubs, xg)}
        self.assertEqual((matches[1]["xg_home"], matches[1]["xg_away"]), (0.5, 1.2))
        self.assertIsNone(matches[4]["xg_home"])
        self.assertIsNone(matches[5]["xg_away"])

    def test_match_rows(self):
        matches = {m["source_id"]: m for m in transform.match_rows(self.fixtures, self.clubs, {})}
        self.assertNotIn(7, matches)                           # postponed, no kick-off time
        first = matches[1]
        self.assertEqual(first["score"], "2–1")                # en dash, as in the 2023/24 data
        self.assertEqual(first["result"], "H")
        self.assertEqual((first["home"], first["away"]), ("Arsenal", "Manchester City"))
        self.assertEqual(first["venue"], "Emirates Stadium")
        # 14:00 UTC is 15:00 in London during British Summer Time
        self.assertEqual((first["day"], first["date"], first["time_match"]), ("Sat", date(2026, 8, 22), time(15, 0)))
        self.assertEqual(matches[2]["result"], "T")
        self.assertEqual(matches[3]["result"], "A")
        upcoming = matches[6]
        self.assertEqual((upcoming["status"], upcoming["score"], upcoming["result"]), ("scheduled", None, None))

    def test_live_match_has_a_score_but_no_result(self):
        fixtures = [dict(self.fixtures[0], finished=False, finished_provisional=False)]
        [row] = transform.match_rows(fixtures, self.clubs, {})
        self.assertEqual((row["status"], row["score"], row["result"]), ("live", "2–1", None))

    def test_player_rows(self):
        appearances = transform.appearances_by_player(self.gw_rows)
        players = {p["source_id"]: p for p in transform.player_rows(self.bootstrap, self.regions, appearances,
                                                                    date(2026, 9, 4))}
        self.assertEqual(sorted(players), [1, 2, 3, 5])        # played, and a player
        alex = players[1]
        self.assertEqual(alex["pos"], "MF")
        self.assertEqual(alex["nation"], "eng ENG")
        self.assertEqual(alex["age"], 24)
        self.assertEqual(alex["mp"], 3)
        self.assertEqual((alex["min"], alex["ninetys"]), (270.0, 3.0))
        self.assertEqual((alex["xg"], alex["xag"], alex["creativity"]), (1.3, 0.9, 120.5))
        self.assertEqual(alex["team"], "Arsenal")
        self.assertIsNone(alex["prgp"])
        self.assertEqual(players[2]["nation"], "fr FRA")
        self.assertIsNone(players[5]["nation"])
        self.assertIsNone(players[5]["age"])

    def test_team_rows(self):
        appearances = transform.appearances_by_player(self.gw_rows)
        players = transform.player_rows(self.bootstrap, self.regions, appearances, date(2026, 9, 4))
        matches = transform.match_rows(self.fixtures, self.clubs, {})
        teams = {t["name"]: t for t in transform.team_rows(players, matches, self.clubs)}
        self.assertEqual(sorted(teams), ["Arsenal", "Hull-City", "Manchester-City", "Tottenham-Hotspur"])
        self.assertEqual(teams["Arsenal"]["mp"], 3)
        self.assertEqual(teams["Arsenal"]["min"], 270.0)
        self.assertEqual(teams["Arsenal"]["gls"], 2)
        self.assertEqual(teams["Manchester-City"]["mp"], 2)
        self.assertIsNone(teams["Hull-City"]["age"])           # only player has no birth date


class FingerprintTest(unittest.TestCase):
    def test_ignores_fantasy_only_fields(self):
        bootstrap, fixtures, _, lives = league()
        before = transform.fingerprint(bootstrap, fixtures, lives)
        bootstrap["elements"][0]["now_cost"] = 99
        self.assertEqual(transform.fingerprint(bootstrap, fixtures, lives), before)
        fixtures[5]["team_h_score"] = 1
        self.assertNotEqual(transform.fingerprint(bootstrap, fixtures, lives), before)


if __name__ == "__main__":
    unittest.main()
