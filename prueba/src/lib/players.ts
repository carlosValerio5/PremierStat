import type { Player, PlayerComparison } from '@/api/types'

export type Position = 'GK' | 'DF' | 'MF' | 'FW'

export const POSITIONS: readonly Position[] = ['FW', 'MF', 'DF', 'GK']

export const POSITION_NAMES: Record<Position, { one: string; many: string }> = {
  GK: { one: 'Goalkeeper', many: 'goalkeepers' },
  DF: { one: 'Defender', many: 'defenders' },
  MF: { one: 'Midfielder', many: 'midfielders' },
  FW: { one: 'Forward', many: 'forwards' },
}

/** "FW,MF" → "FW" (the first listed position is the main one) */
export function primaryPosition(pos: string): Position {
  const first = pos.split(',')[0]?.trim()
  return first === 'GK' || first === 'DF' || first === 'MF' || first === 'FW' ? first : 'MF'
}

export const playsPosition = (player: Player, position: Position): boolean =>
  player.pos.split(',').some((p) => p.trim() === position)

/** "FW,MF" → "Forward / Midfielder" */
export const positionLabel = (pos: string): string =>
  pos
    .split(',')
    .map((p) => POSITION_NAMES[primaryPosition(p)].one)
    .join(' / ')

/** Goals scored minus expected goals: positive means finishing above the chances. */
export const xgDelta = (player: Pick<Player, 'gls' | 'xg'>): number => player.gls - player.xg
/** Assists minus expected assisted goals */
export const xagDelta = (player: Pick<Player, 'ast' | 'xag'>): number => player.ast - player.xag

export const per90 = (value: number, ninetys: number): number => (ninetys > 0 ? value / ninetys : 0)

/** Share of `values` strictly below `value`, plus half of the ties, as 0–100. */
export function percentileRank(values: readonly number[], value: number): number {
  if (values.length === 0) return 0
  let below = 0
  let equal = 0
  for (const v of values) {
    if (v < value) below += 1
    else if (v === value) equal += 1
  }
  return ((below + equal / 2) / values.length) * 100
}

export type Verdict = 'Overperformer' | 'Underperformer' | 'Regular performance' | 'Aggressive' | 'Controlled' | 'Pacifist' | 'Unrated'

export interface Classification {
  verdict: Verdict
  /** One sentence explaining the verdict with the player's numbers */
  reason: string
}

/** Season averages used by the original PremierStat classifier (from the scraped 2023/24 data). */
const MIDFIELD_AVG = { prgc: 28.335, prgp: 48.43 }
const DEFENDER_AVG = { crdr: 0.154, crdy: 3.367 }

/**
 * The PremierStat verdict, by main position:
 * forwards against their xG/xAG, midfielders against average progression,
 * defenders against average discipline. Goalkeepers are not rated.
 * Seasons without progressive-action data (the FPL feed) judge midfielders like forwards.
 */
export function classifyPlayer(player: Player): Classification {
  const position = primaryPosition(player.pos)
  const g = player.gls
  const a = player.ast

  if (position === 'GK') {
    return { verdict: 'Unrated', reason: 'Goalkeeping stats are not part of this dataset, so keepers are not rated.' }
  }

  const hasProgression = player.prgc !== null && player.prgp !== null

  if (position === 'FW' || (position === 'MF' && !hasProgression)) {
    const beatGoals = g > player.xg
    const beatAssists = a > player.xag
    if (beatGoals || beatAssists) {
      return {
        verdict: 'Overperformer',
        reason: beatGoals
          ? `Scored ${g} from chances worth ${player.xg.toFixed(1)} expected goals.`
          : `Made ${a} assists from chances worth ${player.xag.toFixed(1)} expected.`,
      }
    }
    if (g < player.xg && a < player.xag) {
      return {
        verdict: 'Underperformer',
        reason: `${g} goals from ${player.xg.toFixed(1)} xG and ${a} assists from ${player.xag.toFixed(1)} xAG: below expectation on both.`,
      }
    }
    return { verdict: 'Regular performance', reason: 'Goals and assists landed right on expectation.' }
  }

  if (position === 'MF' && player.prgc !== null && player.prgp !== null) {
    if (player.prgc > MIDFIELD_AVG.prgc || player.prgp > MIDFIELD_AVG.prgp) {
      return {
        verdict: 'Overperformer',
        reason: `${player.prgp} progressive passes and ${player.prgc} carries, above the midfield average of ${Math.round(MIDFIELD_AVG.prgp)} and ${Math.round(MIDFIELD_AVG.prgc)}.`,
      }
    }
    if (player.prgc < MIDFIELD_AVG.prgc && player.prgp < MIDFIELD_AVG.prgp) {
      return {
        verdict: 'Underperformer',
        reason: `Moved the ball forward less than the average midfielder (${player.prgp} progressive passes, ${player.prgc} carries).`,
      }
    }
    return { verdict: 'Regular performance', reason: 'Ball progression right on the midfield average.' }
  }

  if (player.crdr > DEFENDER_AVG.crdr || player.crdy > DEFENDER_AVG.crdy) {
    return {
      verdict: 'Aggressive',
      reason: `${player.crdy} yellow and ${player.crdr} red cards, more than the average defender (${DEFENDER_AVG.crdy.toFixed(1)} yellows).`,
    }
  }
  if (player.crdr < DEFENDER_AVG.crdr && player.crdy < DEFENDER_AVG.crdy) {
    return {
      verdict: 'Pacifist',
      reason: `Only ${player.crdy} yellow ${player.crdy === 1 ? 'card' : 'cards'} all season, below the defensive average.`,
    }
  }
  return { verdict: 'Controlled', reason: 'Disciplinary record right on the defensive average.' }
}

/** Normalises for search: lowercase, no accents ("Ødegaard" → "odegaard"). */
export const searchKey = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/ø/gi, 'o')
    .replace(/æ/gi, 'ae')
    .replace(/ß/g, 'ss')
    .toLowerCase()

export function searchPlayers(players: readonly Player[], query: string, limit = 8): Player[] {
  const q = searchKey(query.trim())
  if (!q) return []
  const scored: { player: Player; score: number }[] = []
  for (const player of players) {
    const key = searchKey(player.name)
    const index = key.indexOf(q)
    if (index === -1) continue
    const wordStart = index === 0 || key[index - 1] === ' ' || key[index - 1] === '-'
    scored.push({ player, score: (index === 0 ? 0 : wordStart ? 1 : 2) * 10_000 - player.min })
  }
  return scored
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map((s) => s.player)
}

function ratio(a: number, b: number): number
function ratio(a: number | null, b: number): number | null
function ratio(a: number | null, b: number): number | null {
  if (a === null) return null
  return b > 0 ? a / b : 0
}

/**
 * The head-to-head row for one player, computed from the exact player record.
 * Same formulas as the API's CompareService, but without its partial-name
 * lookup (which resolves "Rodri" to "Jay Rodriguez").
 */
export function toComparison(player: Player): PlayerComparison {
  const n = player.ninetys
  return {
    playerName: player.name,
    teamName: player.team,
    nation: player.nation,
    position: player.pos,
    age: player.age,
    matchesPlayed: player.mp,
    xg: player.xg,
    npxg: player.npxg,
    gls: player.gls,
    ast: player.ast,
    xag: player.xag,
    goalEfficiency: ratio(player.gls, player.xg),
    assistEfficiency: ratio(player.ast, player.xag),
    progressiveCarries: player.prgc,
    progressivePasses: player.prgp,
    glsPerNinety: ratio(player.gls, n),
    astPerNinety: ratio(player.ast, n),
    xagPerNinety: ratio(player.xag, n),
    xgPerNinety: ratio(player.xg, n),
    npxgPerNinety: ratio(player.npxg, n),
    progressiveCarriesPerNinety: ratio(player.prgc, n),
    progressivePassesPerNinety: ratio(player.prgp, n),
  }
}

/** Arguments people had about 2023/24 */
const SUGGESTIONS_2023_24: [string, string][] = [
  ['Erling Haaland', 'Cole Palmer'],
  ['Bukayo Saka', 'Phil Foden'],
  ['Declan Rice', 'Rodri'],
  ['Martin Ødegaard', 'Bruno Fernandes'],
]

/** For other seasons, pit the leading scorers and creators against each other. */
export function suggestedPairs(season: string | undefined, players: readonly Player[] | undefined): [string, string][] {
  if (season === '2023-24') return SUGGESTIONS_2023_24
  if (!players) return []
  const by = (score: (p: Player) => number) => [...players].sort((a, b) => score(b) - score(a))
  const pairs: [string, string][] = []
  const used = new Set<string>()
  for (const ranked of [by((p) => p.gls), by((p) => p.ast), by((p) => p.xg + p.xag)]) {
    const [first, second] = ranked.filter((p) => !used.has(p.name))
    if (first && second) {
      pairs.push([first.name, second.name])
      used.add(first.name).add(second.name)
    }
  }
  return pairs
}
