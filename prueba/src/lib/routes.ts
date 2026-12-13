export const paths = {
  home: '/',
  players: '/players',
  player: (name: string) => `/players/${encodeURIComponent(name)}`,
  teams: '/teams',
  team: (slug: string) => `/teams/${encodeURIComponent(slug)}`,
  matches: '/matches',
  matchweek: (wk: number) => `/matches?wk=${wk}`,
  match: (id: number) => `/matches/${id}`,
  compare: '/compare',
  comparePlayers: (p1?: string, p2?: string) => {
    const params = new URLSearchParams()
    if (p1) params.set('p1', p1)
    if (p2) params.set('p2', p2)
    const query = params.toString()
    return `/compare${query ? `?${query}` : ''}`
  },
} as const
