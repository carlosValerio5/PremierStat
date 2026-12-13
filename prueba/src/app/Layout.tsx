import { Link, Outlet, ScrollRestoration } from 'react-router'
import Masthead from '@/components/Masthead'
import { paths } from '@/lib/routes'

export default function Layout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 bg-ink px-3 py-2 text-paper focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to the stats
      </a>
      <Masthead />
      <main id="main" className="mx-auto w-full max-w-[90rem] flex-1 px-4 pb-24 sm:px-6 lg:px-10">
        <Outlet />
      </main>
      <Colophon />
      <ScrollRestoration getKey={(location) => (location.key === 'default' ? location.pathname : location.key)} />
    </div>
  )
}

function Colophon() {
  return (
    <footer className="mx-auto w-full max-w-[90rem] px-4 pb-10 sm:px-6 lg:px-10">
      <div className="rule-dots" aria-hidden />
      <div className="agate mt-4 grid gap-6 text-sm text-ink-2 sm:grid-cols-[1fr_auto]">
        <p className="max-w-[62ch]">
          <span className="font-display text-xl text-ink not-italic">PremierStat</span>
          <br />
          The Premier League in numbers. 2023/24 was scraped from public FBref data; the current season is refreshed
          through the day from the official Fantasy Premier League feed. Cleaned and analysed by PremierStat, a fan
          project not affiliated with the Premier League or its clubs.
        </p>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-5 gap-y-1 uppercase tracking-wide sm:justify-end">
            <li>
              <Link className="hover:text-ink hover:underline" to={paths.players}>
                Players
              </Link>
            </li>
            <li>
              <Link className="hover:text-ink hover:underline" to={paths.teams}>
                Teams
              </Link>
            </li>
            <li>
              <Link className="hover:text-ink hover:underline" to={paths.matches}>
                Matches
              </Link>
            </li>
            <li>
              <Link className="hover:text-ink hover:underline" to={paths.compare}>
                Compare
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  )
}
