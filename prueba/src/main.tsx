import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router/dom'
import { matchesQuery, playersQuery } from '@/api/queries'
import { router } from '@/app/router'
import SeasonProvider from '@/app/SeasonProvider'
import '@/styles/index.css'

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 2, refetchOnWindowFocus: false } },
})

// Most pages and the masthead search read these two datasets: start them right away
// (for the current season, which is what almost every visit shows).
void queryClient.prefetchQuery(playersQuery())
void queryClient.prefetchQuery(matchesQuery())

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <SeasonProvider>
        <RouterProvider router={router} />
      </SeasonProvider>
    </QueryClientProvider>
  </StrictMode>,
)
