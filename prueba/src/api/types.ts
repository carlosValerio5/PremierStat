/** Shapes returned by the PremierStat Spring Boot API (`premierstats_back`). */

export interface Player {
  name: string
  /** e.g. "eng ENG"; the last token is the FIFA code */
  nation: string
  /** One or two of GK, DF, MF, FW joined by a comma, e.g. "FW,MF" */
  pos: string
  age: number
  mp: number
  starts: number
  min: number
  ninetys: number
  gls: number
  ast: number
  pk: number
  crdy: number
  crdr: number
  xg: number
  npxg: number
  xag: number
  prgc: number
  prgp: number
  /** Club slug, e.g. "Manchester-United" */
  team: string
  zProgressivePasses: number
  zAssists: number
  zXag: number
  zGoals: number
  zXg: number
  playMakerScore: number | null
}

export interface Team {
  /** Club slug, e.g. "Manchester-United" */
  name: string
  age: number
  mp: number
  starts: number
  min: number
  ninetys: number
  gls: number
  ast: number
  pk: number
  crdy: number
  crdr: number
  xg: number
  npxg: number
  xag: number
  prgc: number
  prgp: number
}

export type MatchResult = 'H' | 'A' | 'T'

export interface Match {
  match_id: number
  wk: number
  day: string
  /** ISO date, e.g. "2023-08-11" */
  date: string
  /** "20:00:00" */
  time: string
  /** Short club name as used in fixtures, e.g. "Manchester Utd" */
  home: string
  away: string
  xg_home: number
  xg_away: number
  /** "2–1" (en dash) */
  score: string
  attendance: number | null
  venue: string
  referee: string
  /** H = home win, A = away win, T = tie */
  result: MatchResult
}

export interface PlayerComparison {
  playerName: string
  teamName: string
  nation: string
  position: string
  age: number
  matchesPlayed: number
  xg: number
  npxg: number
  gls: number
  ast: number
  xag: number
  goalEfficiency: number
  assistEfficiency: number
  progressiveCarries: number
  progressivePasses: number
  glsPerNinety: number
  astPerNinety: number
  xagPerNinety: number
  xgPerNinety: number
  npxgPerNinety: number
  progressiveCarriesPerNinety: number
  progressivePassesPerNinety: number
}

export interface TeamComparison {
  name: string
  age: number
  goals: number
  assists: number
  penaltyKicks: number
  cardYellow: number
  cardRed: number
  expectedGoals: number
  nonPenaltyXG: number
  expectedAssistedGls: number
  progressiveCarries: number
  progressivePasses: number
  glsPerNinety: number
  assistsPerNinety: number
  xGPerNinety: number
  npxgPerNinety: number
  xagPerNinety: number
  efficiencyGls: number
  efficiencyAst: number
}
