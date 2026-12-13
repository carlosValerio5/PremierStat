# PremierStat  ⚽
PremierStat is a web-based data analysis tool designed to provide insights and detailed statistics for the Premier League, the top professional football league.

## Visit the WebSite!!!
https://premier-stat.vercel.app/

## Purpose 🏁 
PremierStat was created to offer engaging insights into the Premier League for football fans. While its primary purpose is recreational, it can also serve as a tool for basic data analysis related to football.

## Structure
The project is divided into different directories
- <code>DataBase/</code><br />
DataBase DDL statements to setup the data base structure.

- <code>DataScraping</code><br/>
The 2023/24 season: the original FBref scraper, the notebooks used to clean its data, and the CSVs `DataBase/import.sql` loads.
  - `ingest/`: keeps the **current season** fresh from the official Fantasy Premier League API (see [Live data](#live-data-)).

- <code>premierstats_back</code>/<br/>
BackEnd logic for app's API

- <code>prueba/</code><br/>
Folder with the front end code: React 19 + TypeScript + Vite + Tailwind CSS 4, with TanStack Query for data and visx for charts.
  - `src/api/`: typed API client and cached queries (one fetch per dataset per visit)
  - `src/lib/`: pure logic (league table from results, player classification, percentiles, formatting), unit-tested with Vitest
  - `src/components/`: shared UI (masthead, player search, sortable table, charts, loading/error states)
  - `src/features/`: one folder per section (home, players, teams, matches, compare)
  - `src/styles/index.css`: design tokens for the pink "final" edition and the dark "night" edition

## Setup 💻 
1. Clone the repository
2. Create the database <br/>
   - Create a postgresql database. <br/>
   - Grant all privileges on the database to your user. <br />
   - Run this command from the <code>DataBase</code> directory to setup the data: <br />
   <code>psql -vscriptdir=["absolute path to the dir in which the script is located"] -f import.sql</code><br/>
   - Later schema changes (seasons, the ingest tables) live in `premierstats_back/src/main/resources/db/migration` and are applied by Flyway when the API starts.
3. Go to the premierstats_back folder<br/>
   - Set the spring active profile environment variable:<br/>
   <code>SPRING_PROFILES_ACTIVE</code> = dev or test. (test enables junit testing but needs the database url to be changed manually in the application-test.properties file)<br/>
   - Create an env.properties file in the <code>resources</code> folder and set the following environment variables:<br />
     - <code>DB_HOST</code> = path to your database ej. localhost<br />
     - <code>DB_PORT</code> = the port where your database is running ej. 5432 <br/>
     - <code>DB_USER</code> = the username of the owner of the database.
     - <code>DB_DATABASE</code> = the name of your database.
     - <code>DB_PASSWORD</code> = the password to your database.
   - Start the server 
4. Go to the <code>prueba</code> folder.
  - run the command <code>npm i</code> to install the dependencies (Node 20.19+).
  - The committed <code>.env</code> points <code>VITE_API_URL</code> at the hosted API. To use a local Spring Boot server, create <code>.env.local</code> with
    <code>VITE_API_URL=http://localhost:8080</code> (change the port if yours differs).
  - Start the dev server with <code>npm run dev</code>. It runs on port 5173, the port the API's CORS settings allow.
  - Other scripts: <code>npm test</code> (unit tests), <code>npm run lint</code>, <code>npm run typecheck</code>, <code>npm run build</code>.
5. Enjoy!!!

## Live data 📡
The current season is refreshed automatically from the official Fantasy Premier League API (free, no key):
player season totals (goals, assists, xG, xA, minutes, cards), every fixture and result, and per-gameweek stats
that give each match its xG.

- **Schedule:** `.github/workflows/data-refresh.yml` runs every 20 minutes from 11:00 to 23:59 UTC, so results land within about half an hour of the final whistle, plus a full re-read every night at 03:30 UTC that picks up FPL's corrections. A run with nothing new writes nothing.
- **Where it writes:** straight into the API's PostgreSQL database, in one transaction per run. The API serves it at once; no redeploy needed.
- **Setup:** add a repository secret `INGEST_DATABASE_URL` with a `postgresql://user:password@host:port/database` URL for the production database (the API's JDBC `DB_URL` won't work here). Until it is set, scheduled runs skip with a warning.
- **Run it by hand:**
  ```bash
  cd DataScraping && pip install -r ingest/requirements.txt
  INGEST_DATABASE_URL=postgresql://... python -m ingest.main          # add --full to re-read every gameweek
  python -m unittest discover -s ingest/tests -t .                     # tests; set INGEST_TEST_DATABASE_URL to include the database test
  ```
- **Seasons:** every row carries a season. The API answers for the current season unless a request adds `?season=2023-24`, and `GET /api/v1/season` lists the seasons with when each was last updated. The site has a season switch in the masthead.
- **What FPL doesn't publish:** penalties scored, npxG, progressive carries and passes, attendance and referees. Those stay empty for FPL seasons and the site hides them; the playmaker score uses FPL's creativity index in place of progressive passes.
- GitHub pauses scheduled workflows in a repository with no commits for 60 days; re-enable it from the Actions tab if that happens.

## Comming Soon
**ML Predictions**<br/>
**JWT Authentication**<br/>
