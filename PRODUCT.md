# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Football fans who follow the Premier League and want to look back at a season through its numbers: who scored, who created, which teams over- or under-performed their expected goals, and how two players stack up. They arrive casually (from a link, out of curiosity, or to settle an argument) and browse rather than complete a fixed task.

## Product Purpose
PremierStat turns publicly available Premier League data into readable insights. It collects and cleans season data (players, teams, matches), keeps the current season refreshed through the day, serves it from its own API, and presents it as stats, rankings, comparisons and short computed insights. Success means a fan finds an interesting fact or settles a comparison within a minute or two and wants to keep exploring.

## Positioning
The numbers come from the project's own pipeline (scraping, cleaning, z-score normalisation, Spring Boot API), so the site can show derived insights a plain stats table doesn't: xG over- and under-performance, position-relative z-scores, player classifications, and head-to-head comparisons.

## Operating Context
- The frontend (`prueba/`) is React + Vite + Tailwind, deployed automatically to Vercel from `main` (premier-stat.vercel.app).
- The API is Spring Boot on Heroku (`premierstats_back/`), with a PostgreSQL database. 2023/24 was loaded by `DataBase/import.sql` from the CSVs in `DataScraping/`; the current season is written by the ingest job (`DataScraping/ingest/`), which a GitHub Actions schedule runs every 20 minutes through match hours.
- The API allows CORS only from `localhost:5173` and `premier-stat.vercel.app`.
- It's a personal project with no current users, so downtime is acceptable.

## Capabilities and Constraints
- Endpoints: players (filter by name, team, position, nation), top scorers, top playmakers, teams (filter by name), matches (all with a pattern; filter by id, team, venue, date), and compare for players or teams.
- The data covers the 2023-24 season (from FBref, complete) and the current season, 2026-27 (from the official Fantasy Premier League feed, refreshed within about half an hour of each result). A season switch in the masthead moves between them.
- FPL-sourced seasons have no penalties, npxG, progressive actions, attendance or referees; the UI hides those rather than showing gaps, and the playmaker score uses FPL's creativity index instead of progressive passes.
- There are no accounts or auth yet; JWT auth is listed as "coming soon". ML predictions are planned and not built.

## Brand Commitments
The name "PremierStat" is binding. The old logo, orange gradients and Space Grotesk typeface are not.

## Evidence on Hand
- Real data: 734 players, 20 teams and the full 2023-24 match list (scores, xG, attendance, venue, referee) via the API and `DataScraping/*.csv`, plus the 2026-27 season so far (players, every fixture, results and match xG).
- There are no testimonials, user numbers or press. Don't fabricate any.
- There are no photos of players or clubs, and none are licensed for use.

## Product Principles
1. The numbers are the story: every page leads with a real figure or computed insight, not marketing copy.
2. Show the reasoning: say what a derived metric (xG delta, z-score, classification) means where it appears.
3. Be honest about scope: label the season, say when the current season was last updated, and never imply minute-by-minute live data.
4. Make browsing easy: every player, team and match links to the next interesting thing.
