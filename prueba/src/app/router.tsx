import type { ComponentType } from 'react'
import { createBrowserRouter } from 'react-router'
import Layout from './Layout'
import RouteError, { NotFound } from './RouteError'
import { PageProof } from '@/components/states'

/** Route-level code splitting: each page ships in its own chunk. */
const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({ Component: (await load()).default })

export const router = createBrowserRouter([
  {
    path: '/',
    Component: Layout,
    ErrorBoundary: RouteError,
    HydrateFallback: PageProof,
    children: [
      { index: true, lazy: page(() => import('@/features/home/HomePage')) },
      { path: 'players', lazy: page(() => import('@/features/players/PlayersPage')) },
      { path: 'players/:name', lazy: page(() => import('@/features/players/PlayerPage')) },
      { path: 'teams', lazy: page(() => import('@/features/teams/TeamsPage')) },
      { path: 'teams/:slug', lazy: page(() => import('@/features/teams/TeamPage')) },
      { path: 'matches', lazy: page(() => import('@/features/matches/MatchesPage')) },
      { path: 'matches/:id', lazy: page(() => import('@/features/matches/MatchPage')) },
      { path: 'compare', lazy: page(() => import('@/features/compare/ComparePage')) },
      { path: '*', Component: NotFound },
    ],
  },
])
