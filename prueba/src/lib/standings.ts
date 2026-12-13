import type { Match } from '@/api/types'
import { clubByShort, type Club } from './clubs'

export type Outcome = 'W' | 'D' | 'L'

export interface StandingRow {
  position: number
  club: Club
  played: number
  won: number
  drawn: number
  lost: number
  goalsFor: number
  goalsAgainst: number
  goalDifference: number
  points: number
  /** Points taken off by the league (already subtracted from `points`) */
  deducted: number
  xgFor: number
  xgAgainst: number
  /** Every result in matchweek order */
  results: Outcome[]
}

/**
 * Points deductions the results alone can't show, by season code and fixture name.
 * 2023/24: Everton −8 (two financial breaches), Nottingham Forest −4.
 */
export const POINT_DEDUCTIONS: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  '2023-24': {
    Everton: 8,
    "Nott'ham Forest": 4,
  },
}

export const pointDeductions = (season: string | undefined): Readonly<Record<string, number>> =>
  (season && POINT_DEDUCTIONS[season]) || {}

/** "2–1" (en dash, hyphen or minus) → [2, 1]; null when unplayed or malformed */
export function parseScore(score: string | null | undefined): [number, number] | null {
  const match = score?.match(/^\s*(\d+)\s*[–\-−]\s*(\d+)\s*$/)
  if (!match) return null
  return [Number(match[1]), Number(match[2])]
}

/** The match from one side's point of view */
export function outcomeFor(match: Match, short: string): Outcome | null {
  const score = parseScore(match.score)
  if (!score) return null
  const [home, away] = score
  const isHome = match.home === short
  if (!isHome && match.away !== short) return null
  if (home === away) return 'D'
  return (home > away) === isHome ? 'W' : 'L'
}

/** Builds the league table from results: points, then goal difference, then goals scored. */
export function computeStandings(
  matches: readonly Match[],
  deductions: Readonly<Record<string, number>> = {},
): StandingRow[] {
  const table = new Map<string, Omit<StandingRow, 'position'>>()

  const rowFor = (short: string) => {
    let row = table.get(short)
    if (!row) {
      row = {
        club: clubByShort(short),
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDifference: 0,
        points: -(deductions[short] ?? 0),
        deducted: deductions[short] ?? 0,
        xgFor: 0,
        xgAgainst: 0,
        results: [],
      }
      table.set(short, row)
    }
    return row
  }

  const ordered = [...matches].sort((a, b) => a.wk - b.wk || a.date.localeCompare(b.date))
  for (const match of ordered) {
    const score = parseScore(match.score)
    if (!score) continue
    const [homeGoals, awayGoals] = score
    const sides = [
      { row: rowFor(match.home), gf: homeGoals, ga: awayGoals, xgf: match.xg_home, xga: match.xg_away },
      { row: rowFor(match.away), gf: awayGoals, ga: homeGoals, xgf: match.xg_away, xga: match.xg_home },
    ]
    for (const { row, gf, ga, xgf, xga } of sides) {
      row.played += 1
      row.goalsFor += gf
      row.goalsAgainst += ga
      row.goalDifference = row.goalsFor - row.goalsAgainst
      row.xgFor += xgf ?? 0
      row.xgAgainst += xga ?? 0
      if (gf > ga) {
        row.won += 1
        row.points += 3
        row.results.push('W')
      } else if (gf === ga) {
        row.drawn += 1
        row.points += 1
        row.results.push('D')
      } else {
        row.lost += 1
        row.results.push('L')
      }
    }
  }

  return [...table.values()]
    .sort(
      (a, b) =>
        b.points - a.points ||
        b.goalDifference - a.goalDifference ||
        b.goalsFor - a.goalsFor ||
        a.club.name.localeCompare(b.club.name),
    )
    .map((row, index) => ({ ...row, position: index + 1 }))
}

export interface SeasonFigures {
  matches: number
  goals: number
  goalsPerMatch: number
  homeWins: number
  awayWins: number
  draws: number
  averageAttendance: number
  biggestCrowd: Match | null
  biggestWin: Match | null
}

export function seasonFigures(matches: readonly Match[]): SeasonFigures {
  let goals = 0
  let homeWins = 0
  let awayWins = 0
  let draws = 0
  let attendanceTotal = 0
  let attendanceCount = 0
  let biggestCrowd: Match | null = null
  let biggestWin: Match | null = null
  let biggestMargin = -1
  let played = 0

  for (const match of matches) {
    const score = parseScore(match.score)
    if (!score) continue
    played += 1
    goals += score[0] + score[1]
    if (match.result === 'H') homeWins += 1
    else if (match.result === 'A') awayWins += 1
    else draws += 1
    if (match.attendance) {
      attendanceTotal += match.attendance
      attendanceCount += 1
      if (!biggestCrowd || match.attendance > (biggestCrowd.attendance ?? 0)) biggestCrowd = match
    }
    const margin = Math.abs(score[0] - score[1])
    if (margin > biggestMargin) {
      biggestMargin = margin
      biggestWin = match
    }
  }

  return {
    matches: played,
    goals,
    goalsPerMatch: played ? goals / played : 0,
    homeWins,
    awayWins,
    draws,
    averageAttendance: attendanceCount ? attendanceTotal / attendanceCount : 0,
    biggestCrowd,
    biggestWin,
  }
}
