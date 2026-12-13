-- Seasons: every row now belongs to a season, so the app can carry the current season
-- (refreshed by the FPL ingest job in DataScraping/ingest) next to the 2023/24 archive.
-- Runs on top of a database loaded by DataBase/import.sql.

CREATE TABLE csvs.season (
    code         TEXT PRIMARY KEY,            -- '2023-24'
    label        TEXT NOT NULL,               -- '2023/24'
    source       TEXT NOT NULL,               -- 'fbref' | 'fpl'
    is_current   BOOLEAN NOT NULL DEFAULT FALSE,
    gameweek     INT,                         -- latest gameweek with data
    last_updated TIMESTAMPTZ                  -- last successful ingest
);

-- 2026-27 only becomes the current season once the ingest job has loaded it,
-- so the API never defaults to an empty season.
INSERT INTO csvs.season (code, label, source, is_current, gameweek) VALUES
    ('2023-24', '2023/24', 'fbref', TRUE, 38),
    ('2026-27', '2026/27', 'fpl', FALSE, NULL);

CREATE UNIQUE INDEX season_single_current ON csvs.season (is_current) WHERE is_current;

CREATE FUNCTION csvs.current_season() RETURNS TEXT
    LANGUAGE sql STABLE
AS $$ SELECT code FROM csvs.season WHERE is_current LIMIT 1 $$;


-- Players: surrogate key, unique per season by name (the API looks players up by name)
-- and by FPL element id (the ingest job upserts on it).
ALTER TABLE csvs.players_data DROP CONSTRAINT IF EXISTS player_pk;
ALTER TABLE csvs.players_data
    ADD COLUMN id BIGSERIAL PRIMARY KEY,
    ADD COLUMN season TEXT NOT NULL DEFAULT '2023-24' REFERENCES csvs.season (code),
    ADD COLUMN source_id INT,
    ADD COLUMN creativity DOUBLE PRECISION,
    ADD COLUMN z_creativity DOUBLE PRECISION;
ALTER TABLE csvs.players_data ALTER COLUMN name SET NOT NULL;
ALTER TABLE csvs.players_data ALTER COLUMN season SET DEFAULT csvs.current_season();
ALTER TABLE csvs.players_data
    ADD CONSTRAINT player_season_name UNIQUE (season, name),
    ADD CONSTRAINT player_season_source UNIQUE (season, source_id);


-- Teams: same shape. Season totals are rebuilt from players_data by the ingest job.
ALTER TABLE csvs.teams_data DROP CONSTRAINT IF EXISTS team_pk;
ALTER TABLE csvs.teams_data
    ADD COLUMN id BIGSERIAL PRIMARY KEY,
    ADD COLUMN season TEXT NOT NULL DEFAULT '2023-24' REFERENCES csvs.season (code);
ALTER TABLE csvs.teams_data ALTER COLUMN name SET NOT NULL;
ALTER TABLE csvs.teams_data ALTER COLUMN season SET DEFAULT csvs.current_season();
ALTER TABLE csvs.teams_data ADD CONSTRAINT team_season_name UNIQUE (season, name);


-- Matches: match_id stays the key so existing /match/:id links keep working;
-- new matches take ids from a sequence that starts after the 2023/24 ones.
ALTER TABLE csvs.matches
    ADD COLUMN season TEXT NOT NULL DEFAULT '2023-24' REFERENCES csvs.season (code),
    ADD COLUMN source_id INT,
    ADD COLUMN status TEXT NOT NULL DEFAULT 'finished'
        CONSTRAINT match_status CHECK (status IN ('scheduled', 'live', 'finished'));
ALTER TABLE csvs.matches ALTER COLUMN season SET DEFAULT csvs.current_season();
ALTER TABLE csvs.matches ADD CONSTRAINT match_season_source UNIQUE (season, source_id);

CREATE SEQUENCE csvs.matches_match_id_seq OWNED BY csvs.matches.match_id;
SELECT setval('csvs.matches_match_id_seq', COALESCE((SELECT MAX(match_id) FROM csvs.matches), 0) + 1, FALSE);
ALTER TABLE csvs.matches ALTER COLUMN match_id SET DEFAULT nextval('csvs.matches_match_id_seq');

CREATE INDEX players_data_season ON csvs.players_data (season);
CREATE INDEX matches_season ON csvs.matches (season);


-- Per-player, per-gameweek stats from FPL's event/{gw}/live feed. Appearances (MP) and
-- each side's match xG are derived from it.
CREATE TABLE csvs.player_gameweek (
    season           TEXT NOT NULL REFERENCES csvs.season (code),
    player_source_id INT  NOT NULL,
    gw               INT  NOT NULL,
    fixture_id       INT,                     -- NULL when the player's team played twice that gameweek
    team             TEXT NOT NULL,
    appearances      INT  NOT NULL,
    minutes          INT  NOT NULL,
    starts           INT  NOT NULL,
    goals            INT  NOT NULL,
    assists          INT  NOT NULL,
    xg               DOUBLE PRECISION NOT NULL,
    xa               DOUBLE PRECISION NOT NULL,
    yellow           INT  NOT NULL,
    red              INT  NOT NULL,
    PRIMARY KEY (season, player_source_id, gw)
);


-- One row per ingest run, for "last updated" and for spotting failures.
CREATE TABLE csvs.ingest_run (
    id          BIGSERIAL PRIMARY KEY,
    season      TEXT NOT NULL,
    started_at  TIMESTAMPTZ NOT NULL,
    finished_at TIMESTAMPTZ,
    status      TEXT NOT NULL,                -- 'ok' | 'unchanged' | 'failed'
    fingerprint TEXT,                         -- hash of the source data, to skip unchanged runs
    players     INT,
    matches     INT,
    error       TEXT
);
