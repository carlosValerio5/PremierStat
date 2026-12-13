import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { SeasonContext, seasonsQuery, type SeasonContextValue } from '@/lib/season'

const STORAGE_KEY = 'premierstat.season'
const SEASON_CODE = /^\d{4}-\d{2}$/

/** `?season=2023-24` in the address wins (shared links), then this tab's last choice. */
function initialChoice(): string | undefined {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get('season')
    if (fromUrl && SEASON_CODE.test(fromUrl)) return fromUrl
    return window.sessionStorage.getItem(STORAGE_KEY) ?? undefined
  } catch {
    return undefined
  }
}

/** Which season the app shows: the current one unless the reader picked another. */
export default function SeasonProvider({ children }: { children: ReactNode }) {
  const seasons = useQuery(seasonsQuery)
  const [choice, setChoice] = useState<string | undefined>(initialChoice)

  const select = useCallback((code: string) => {
    setChoice(code)
    try {
      window.sessionStorage.setItem(STORAGE_KEY, code)
    } catch {
      /* storage blocked: keep the choice for this page view only */
    }
  }, [])

  const value = useMemo<SeasonContextValue>(() => {
    const list = seasons.data ?? []
    const current = list.find((s) => s.current)
    // Until /season answers, trust the choice; afterwards drop codes the API doesn't know.
    const known = !seasons.data || list.some((s) => s.code === choice)
    const param = choice && known && choice !== current?.code ? choice : undefined
    const season = param ? list.find((s) => s.code === param) : current
    return {
      param,
      isLive: param === undefined,
      season,
      seasons: list,
      label: season?.label ?? (param ? param.replace('-', '/') : ''),
      fullStats: season ? season.source !== 'fpl' : param !== undefined,
      select,
    }
  }, [seasons.data, choice, select])

  return <SeasonContext.Provider value={value}>{children}</SeasonContext.Provider>
}
