import { describe, expect, it } from 'vitest'
import type { Match, Player } from '@/api/types'
import { fmtAgo, fmtSigned, nationCode, ordinal, surname } from './format'
import { classifyPlayer, percentileRank, primaryPosition, searchPlayers, toComparison, xgDelta } from './players'
import { rampVar } from './ramp'
import { computeStandings, outcomeFor, parseScore, seasonFigures } from './standings'

const match = (over: Partial<Match>): Match => ({
  match_id: 0,
  season: '2023-24',
  status: 'finished',
  wk: 1,
  day: 'Sat',
  date: '2023-08-12',
  time: '15:00:00',
  home: 'Arsenal',
  away: 'Chelsea',
  xg_home: 1,
  xg_away: 1,
  score: '1–1',
  attendance: 50_000,
  venue: 'Ground',
  referee: 'Ref',
  result: 'T',
  ...over,
})

const player = (over: Partial<Player>): Player => ({
  id: 1,
  season: '2023-24',
  name: 'Test Player',
  nation: 'eng ENG',
  pos: 'FW',
  age: 25,
  mp: 30,
  starts: 28,
  min: 2500,
  ninetys: 27.8,
  gls: 10,
  ast: 5,
  pk: 0,
  crdy: 2,
  crdr: 0,
  xg: 10,
  npxg: 10,
  xag: 5,
  prgc: 30,
  prgp: 40,
  team: 'Arsenal',
  creativity: null,
  zProgressivePasses: 0,
  zCreativity: null,
  zAssists: 0,
  zXag: 0,
  zGoals: 0,
  zXg: 0,
  playMakerScore: null,
  ...over,
})

describe('format', () => {
  it('says how long ago the data was refreshed', () => {
    const now = Date.parse('2026-12-13T22:00:00Z')
    expect(fmtAgo('2026-12-13T21:59:40Z', now)).toBe('just now')
    expect(fmtAgo('2026-12-13T21:48:00Z', now)).toBe('12 min ago')
    expect(fmtAgo('2026-12-13T19:00:00Z', now)).toBe('3 h ago')
    expect(fmtAgo('2026-12-10T19:00:00Z', now)).toBe('on Thu 10 Dec')
  })

  it('signs deltas with a true minus and rounds', () => {
    expect(fmtSigned(2.34)).toBe('+2.3')
    expect(fmtSigned(-1)).toBe('−1.0')
    expect(fmtSigned(0.04)).toBe('0.0')
    expect(fmtSigned(-0.04)).toBe('0.0')
  })

  it('prints ordinals including the teens', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 101].map(ordinal)).toEqual([
      '1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '23rd', '101st',
    ])
  })

  it('extracts nation codes and surnames', () => {
    expect(nationCode('eng ENG')).toBe('ENG')
    expect(nationCode('')).toBe('')
    expect(surname('Erling Haaland')).toBe('Haaland')
    expect(surname('Rodri')).toBe('Rodri')
  })
})

describe('standings', () => {
  it('parses en-dash, hyphen and minus scores', () => {
    expect(parseScore('2–1')).toEqual([2, 1])
    expect(parseScore('0-3')).toEqual([0, 3])
    expect(parseScore('10−0')).toEqual([10, 0])
    expect(parseScore('')).toBeNull()
    expect(parseScore('postponed')).toBeNull()
  })

  it('reads a result from either side', () => {
    const m = match({ home: 'Arsenal', away: 'Chelsea', score: '2–1', result: 'H' })
    expect(outcomeFor(m, 'Arsenal')).toBe('W')
    expect(outcomeFor(m, 'Chelsea')).toBe('L')
    expect(outcomeFor(m, 'Everton')).toBeNull()
  })

  it('ranks by points, then goal difference, and applies deductions', () => {
    const matches = [
      match({ wk: 1, home: 'Arsenal', away: 'Chelsea', score: '2–1', result: 'H', xg_home: 2, xg_away: 0.5 }),
      match({ wk: 2, home: 'Chelsea', away: 'Everton', score: '0–0', result: 'T' }),
      match({ wk: 3, home: 'Everton', away: 'Arsenal', score: '3–0', result: 'H' }),
    ]
    const table = computeStandings(matches, { Everton: 1 })

    expect(table.map((r) => [r.club.short, r.points, r.goalDifference])).toEqual([
      ['Everton', 3, 3], // 4 points minus a 1-point deduction, better GD than Arsenal
      ['Arsenal', 3, -2],
      ['Chelsea', 1, -1],
    ])
    expect(table[0]?.deducted).toBe(1)
    expect(table[1]?.results).toEqual(['W', 'L'])
    expect(table[1]?.xgFor).toBeCloseTo(3)
    expect(table.map((r) => r.position)).toEqual([1, 2, 3])
  })

  it('totals season figures and finds the biggest win', () => {
    const matches = [
      match({ match_id: 1, score: '2–1', result: 'H', attendance: 40_000 }),
      match({ match_id: 2, score: '0–8', result: 'A', attendance: 30_000 }),
      match({ match_id: 3, score: '1–1', result: 'T', attendance: null }),
    ]
    const figures = seasonFigures(matches)
    expect(figures.goals).toBe(13)
    expect(figures.matches).toBe(3)
    expect([figures.homeWins, figures.awayWins, figures.draws]).toEqual([1, 1, 1])
    expect(figures.averageAttendance).toBe(35_000)
    expect(figures.biggestWin?.match_id).toBe(2)
    expect(figures.biggestCrowd?.match_id).toBe(1)
  })
})

describe('players', () => {
  it('takes the first listed position as the main one', () => {
    expect(primaryPosition('FW,MF')).toBe('FW')
    expect(primaryPosition('DF')).toBe('DF')
  })

  it('classifies by position like the original dashboard', () => {
    expect(classifyPlayer(player({ pos: 'FW', gls: 27, xg: 29.2, ast: 5, xag: 4.3 })).verdict).toBe('Overperformer')
    expect(classifyPlayer(player({ pos: 'FW', gls: 5, xg: 8, ast: 1, xag: 3 })).verdict).toBe('Underperformer')
    expect(classifyPlayer(player({ pos: 'GK' })).verdict).toBe('Unrated')
    expect(classifyPlayer(player({ pos: 'MF', prgc: 10, prgp: 100 })).verdict).toBe('Overperformer')
    expect(classifyPlayer(player({ pos: 'MF', prgc: 10, prgp: 10 })).verdict).toBe('Underperformer')
    // No progression data (FPL seasons): judged on goals and assists against expectation
    expect(classifyPlayer(player({ pos: 'MF', prgc: null, prgp: null, gls: 8, xg: 4 })).verdict).toBe('Overperformer')
    expect(classifyPlayer(player({ pos: 'DF', crdy: 6, crdr: 0 })).verdict).toBe('Aggressive')
    expect(classifyPlayer(player({ pos: 'DF', crdy: 1, crdr: 0 })).verdict).toBe('Pacifist')
  })

  it('computes percentile ranks with half credit for ties', () => {
    expect(percentileRank([1, 2, 3, 4], 3)).toBe(62.5)
    expect(percentileRank([1, 2, 3, 4], 0)).toBe(0)
    expect(percentileRank([], 3)).toBe(0)
  })

  it('searches accent-insensitively and ranks name starts first', () => {
    const list = [
      player({ name: 'Jay Rodriguez', min: 1000 }),
      player({ name: 'Rodri', min: 3000 }),
      player({ name: 'Martin Ødegaard', min: 3000 }),
    ]
    expect(searchPlayers(list, 'odeg').map((p) => p.name)).toEqual(['Martin Ødegaard'])
    expect(searchPlayers(list, 'rodri').map((p) => p.name)).toEqual(['Rodri', 'Jay Rodriguez'])
    expect(searchPlayers(list, '   ')).toEqual([])
  })

  it('builds the compare row with the same formulas as the API', () => {
    // Cole Palmer's real 2023/24 line and the API's /compare output for him
    const palmer = player({ name: 'Cole Palmer', gls: 22, ast: 11, xg: 18.2, npxg: 11.1, xag: 11.1, ninetys: 29, prgc: 117, prgp: 197 })
    const row = toComparison(palmer)
    expect(row.glsPerNinety).toBeCloseTo(0.7586206896551724)
    expect(row.goalEfficiency).toBeCloseTo(1.208791208791209)
    expect(row.assistEfficiency).toBeCloseTo(0.990990990990991)
    expect(row.progressiveCarriesPerNinety).toBeCloseTo(4.0344827586206895)
    expect(toComparison(player({ xg: 0, ninetys: 0 })).goalEfficiency).toBe(0)
    expect(xgDelta(palmer)).toBeCloseTo(3.8)
  })
})

describe('ramp', () => {
  it('maps deltas onto the shared diverging ramp', () => {
    expect(rampVar(0.4, 1)).toBe('var(--even)')
    expect(rampVar(1, 1)).toBe('var(--over-1)')
    expect(rampVar(-2, 1)).toBe('var(--under-2)')
    expect(rampVar(9, 1)).toBe('var(--over-3)')
  })
})
