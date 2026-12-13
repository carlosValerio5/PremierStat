import { queryOptions, useQuery } from '@tanstack/react-query'
import { getJson } from './client'
import type { Match, Player, Team, TeamComparison } from './types'

/**
 * Season data never changes once scraped, so every dataset is fetched once
 * per visit and shared by every page that needs it.
 */
const SEASON_DATA = { staleTime: Infinity, gcTime: Infinity } as const

export const playersQuery = queryOptions({
  queryKey: ['players'],
  queryFn: ({ signal }) => getJson<Player[]>('/api/v1/player', undefined, signal),
  ...SEASON_DATA,
})

export const topPlaymakersQuery = queryOptions({
  queryKey: ['players', 'top-playmakers'],
  queryFn: ({ signal }) => getJson<Player[]>('/api/v1/player/top-playmakers', undefined, signal),
  ...SEASON_DATA,
})

export const teamsQuery = queryOptions({
  queryKey: ['teams'],
  queryFn: ({ signal }) => getJson<Team[]>('/api/v1/team', undefined, signal),
  ...SEASON_DATA,
})

export const matchesQuery = queryOptions({
  queryKey: ['matches'],
  queryFn: ({ signal }) =>
    getJson<Match[]>('/api/v1/match/all', { pattern: '' }, signal).then((matches) =>
      [...matches].sort((a, b) => a.wk - b.wk || a.date.localeCompare(b.date) || a.time.localeCompare(b.time)),
    ),
  ...SEASON_DATA,
})

export const usePlayers = () => useQuery(playersQuery)
export const useTopPlaymakers = () => useQuery(topPlaymakersQuery)
export const useTeams = () => useQuery(teamsQuery)
export const useMatches = () => useQuery(matchesQuery)

export function useTeamComparison(team1: string | null, team2: string | null) {
  return useQuery({
    queryKey: ['compare', 'teams', team1, team2],
    queryFn: ({ signal }) =>
      getJson<TeamComparison[]>('/api/v1/compare', { team1, team2 }, signal).then((rows) =>
        rows.length === 2 ? rows : null,
      ),
    enabled: Boolean(team1 && team2),
    ...SEASON_DATA,
  })
}
