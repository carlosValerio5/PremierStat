import { queryOptions, useQuery } from '@tanstack/react-query'
import { useSeason } from '@/lib/season'
import { getJson } from './client'
import type { Match, PlayedMatch, Player, Team, TeamComparison } from './types'

/**
 * Every dataset is keyed by season. `season` is the API's `season` parameter: undefined means the
 * current season, which the ingest job refreshes through the day, so it is refetched every few
 * minutes while the page is open. Past seasons never change and are fetched once per visit.
 */
const freshness = (season: string | undefined) =>
  season === undefined
    ? { staleTime: 5 * 60_000, refetchInterval: 5 * 60_000, refetchOnWindowFocus: true }
    : { staleTime: Infinity, gcTime: Infinity }

const key = (season: string | undefined) => season ?? 'current'

export const playersQuery = (season?: string) =>
  queryOptions({
    queryKey: ['players', key(season)],
    queryFn: ({ signal }) => getJson<Player[]>('/api/v1/player', { season }, signal),
    ...freshness(season),
  })

export const topPlaymakersQuery = (season?: string) =>
  queryOptions({
    queryKey: ['players', key(season), 'top-playmakers'],
    queryFn: ({ signal }) => getJson<Player[]>('/api/v1/player/top-playmakers', { season }, signal),
    ...freshness(season),
  })

export const teamsQuery = (season?: string) =>
  queryOptions({
    queryKey: ['teams', key(season)],
    queryFn: ({ signal }) => getJson<Team[]>('/api/v1/team', { season }, signal),
    ...freshness(season),
  })

/** Every fixture of the season, played or not, in matchweek and kick-off order. */
export const matchesQuery = (season?: string) =>
  queryOptions({
    queryKey: ['matches', key(season)],
    queryFn: ({ signal }) =>
      getJson<Match[]>('/api/v1/match/all', { pattern: '', season }, signal).then((matches) =>
        [...matches].sort(
          (a, b) => (a.wk ?? 99) - (b.wk ?? 99) || a.date.localeCompare(b.date) || a.time.localeCompare(b.time),
        ),
      ),
    ...freshness(season),
  })

const isPlayed = (match: Match): match is PlayedMatch =>
  match.status === 'finished' && match.score !== null && match.result !== null
const playedOnly = (matches: Match[]): PlayedMatch[] => matches.filter(isPlayed)
const notPlayed = (matches: Match[]): Match[] => matches.filter((match) => !isPlayed(match))

export const usePlayers = () => useQuery(playersQuery(useSeason().param))
export const useTopPlaymakers = () => useQuery(topPlaymakersQuery(useSeason().param))
export const useTeams = () => useQuery(teamsQuery(useSeason().param))
/** Finished matches only: results, tables and season figures are built from these. */
export const useMatches = () => useQuery({ ...matchesQuery(useSeason().param), select: playedOnly })
/** Every fixture, played or not (match pages link to upcoming ones too). */
export const useAllMatches = () => useQuery(matchesQuery(useSeason().param))
/** Matches being played now and still to come. */
export const useFixtures = () => useQuery({ ...matchesQuery(useSeason().param), select: notPlayed })

export function useTeamComparison(team1: string | null, team2: string | null) {
  const { param: season } = useSeason()
  return useQuery({
    queryKey: ['compare', 'teams', key(season), team1, team2],
    queryFn: ({ signal }) =>
      getJson<TeamComparison[]>('/api/v1/compare', { team1, team2, season }, signal).then((rows) =>
        rows.length === 2 ? rows : null,
      ),
    enabled: Boolean(team1 && team2),
    ...freshness(season),
  })
}
