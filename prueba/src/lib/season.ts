import { createContext, useContext } from 'react'
import { queryOptions } from '@tanstack/react-query'
import { getJson } from '@/api/client'
import type { Season } from '@/api/types'

/** The seasons the API holds; refetched often so "updated … ago" stays true. */
export const seasonsQuery = queryOptions({
  queryKey: ['seasons'],
  queryFn: ({ signal }) => getJson<Season[]>('/api/v1/season', undefined, signal),
  staleTime: 60_000,
  refetchInterval: 5 * 60_000,
  refetchOnWindowFocus: true,
})

export interface SeasonContextValue {
  /** Value for the API's `season` parameter; undefined means the current season. */
  param: string | undefined
  /** The current season is refreshed through the day; past seasons never change. */
  isLive: boolean
  /** The season being shown, once /season has answered */
  season: Season | undefined
  seasons: readonly Season[]
  /** "2026/27", or '' until known */
  label: string
  /** FBref seasons also have penalties, npxG, progressive actions, attendance and referees. */
  fullStats: boolean
  select: (code: string) => void
}

export const SeasonContext = createContext<SeasonContextValue | null>(null)

export function useSeason(): SeasonContextValue {
  const value = useContext(SeasonContext)
  if (!value) throw new Error('useSeason must be used inside <SeasonProvider>')
  return value
}
