/** Shapes returned by the PremierStat Spring Boot API (`premierstats_back`).
 *
 * Seasons loaded from FBref (2023/24) have every field. Seasons loaded from the Fantasy Premier
 * League feed (2026/27 on) have no penalties, npxG, progressive actions, attendance or referee,
 * so those come back null. */

export interface Season {
  /** "2026-27"; pass it as the `season` query parameter */
  code: string
  /** "2026/27" */
  label: string
  /** Where the numbers come from: "fbref" (full stats) or "fpl" (refreshed through the season) */
  source: 'fbref' | 'fpl' | string
  /** The season the API serves when no `season` parameter is given */
  current: boolean
  /** Latest gameweek with data */
  gameweek: number | null
  /** ISO timestamp of the last successful refresh; null for seasons loaded once */
  lastUpdated: string | null
}

export interface Player {
  id: number
  season: string
  name: string
  /** e.g. "eng ENG"; the last token is the FIFA code */
  nation: string | null
  /** One or two of GK, DF, MF, FW joined by a comma, e.g. "FW,MF" */
  pos: string
  age: number | null
  mp: number
  starts: number
  min: number
  ninetys: number
  gls: number
  ast: number
  pk: number | null
  crdy: number
  crdr: number
  xg: number
  npxg: number | null
  xag: number
  prgc: number | null
  prgp: number | null
  /** Club slug, e.g. "Manchester-United" */
  team: string
  /** FPL creativity index (FPL seasons only) */
  creativity: number | null
  zProgressivePasses: number | null
  zCreativity: number | null
  zAssists: number
  zXag: number
  zGoals: number
  zXg: number
  playMakerScore: number | null
}

export interface Team {
  id: number
  season: string
  /** Club slug, e.g. "Manchester-United" */
  name: string
  age: number | null
  mp: number
  starts: number
  min: number
  ninetys: number
  gls: number
  ast: number
  pk: number | null
  crdy: number
  crdr: number
  xg: number
  npxg: number | null
  xag: number
  prgc: number | null
  prgp: number | null
}

export type MatchResult = 'H' | 'A' | 'T'
export type MatchStatus = 'scheduled' | 'live' | 'finished'

export interface Match {
  match_id: number
  season: string
  status: MatchStatus
  wk: number
  day: string
  /** ISO date, e.g. "2023-08-11" */
  date: string
  /** "20:00:00" */
  time: string
  /** Short club name as used in fixtures, e.g. "Manchester Utd" */
  home: string
  away: string
  /** null before kick-off, and for a club's two matches in one FPL double gameweek */
  xg_home: number | null
  xg_away: number | null
  /** "2–1" (en dash); null before kick-off */
  score: string | null
  attendance: number | null
  venue: string | null
  referee: string | null
  /** H = home win, A = away win, T = tie; null until the match is finished */
  result: MatchResult | null
}

/** A finished match: score and result are always there. */
export type PlayedMatch = Match & { status: 'finished'; score: string; result: MatchResult }

export interface PlayerComparison {
  playerName: string
  teamName: string
  nation: string | null
  position: string
  age: number | null
  matchesPlayed: number
  xg: number
  npxg: number | null
  gls: number
  ast: number
  xag: number
  goalEfficiency: number
  assistEfficiency: number
  progressiveCarries: number | null
  progressivePasses: number | null
  glsPerNinety: number
  astPerNinety: number
  xagPerNinety: number
  xgPerNinety: number
  npxgPerNinety: number | null
  progressiveCarriesPerNinety: number | null
  progressivePassesPerNinety: number | null
}

export interface TeamComparison {
  name: string
  age: number | null
  goals: number
  assists: number
  penaltyKicks: number | null
  cardYellow: number
  cardRed: number
  expectedGoals: number
  nonPenaltyXG: number | null
  expectedAssistedGls: number
  progressiveCarries: number | null
  progressivePasses: number | null
  glsPerNinety: number
  assistsPerNinety: number
  xGPerNinety: number
  npxgPerNinety: number | null
  xagPerNinety: number
  efficiencyGls: number
  efficiencyAst: number
}
