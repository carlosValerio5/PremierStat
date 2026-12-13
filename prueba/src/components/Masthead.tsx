import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import PlayerSearch from './PlayerSearch'
import ThemeToggle from './ThemeToggle'
import { paths } from '@/lib/routes'

const SECTIONS = [
  { to: paths.players, label: 'Players' },
  { to: paths.teams, label: 'Teams' },
  { to: paths.matches, label: 'Matches' },
  { to: paths.compare, label: 'Compare' },
] as const

export default function Masthead() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const isFront = pathname === '/'

  return (
    <header className="mx-auto w-full max-w-[90rem] px-4 pt-3 sm:px-6 lg:px-10">
      <div className="agate flex items-center justify-between gap-4 pb-2 text-[0.8125rem] uppercase tracking-[0.06em] text-ink-2">
        <p className="whitespace-nowrap">
          <span className="only-final">Final edition</span>
          <span className="only-night">Night final</span> <span aria-hidden>·</span> Season 2023/24
          <span className="hidden sm:inline">
            {' '}
            <span aria-hidden>·</span> 38 matchweeks <span aria-hidden>·</span> 380 matches
          </span>
        </p>
        <ThemeToggle />
      </div>

      <div
        className={
          isFront
            ? 'flex flex-col gap-4 border-t-4 border-rule py-3 xl:flex-row xl:items-end xl:justify-between'
            : 'flex flex-col gap-3 border-t-4 border-rule py-2 sm:flex-row sm:items-center sm:justify-between'
        }
      >
        <Link
          to={paths.home}
          viewTransition
          className={`font-display block leading-[0.8] hover:text-red ${
            isFront ? 'text-[clamp(4rem,14.5vw,11.5rem)] tracking-[-0.01em]' : 'text-5xl sm:text-6xl'
          }`}
          aria-label="PremierStat front page"
        >
          PremierStat
        </Link>
        <div className={isFront ? 'w-full md:max-w-md xl:mb-3 xl:max-w-sm' : 'w-full sm:max-w-xs'}>
          <PlayerSearch
            label="Find a player"
            placeholder="Find a player, e.g. Saka"
            onSelect={(player) => navigate(paths.player(player.name), { viewTransition: true })}
          />
        </div>
      </div>

      <nav aria-label="Sections" className="border-y border-rule">
        <ul className="-mx-1 flex gap-1.5 overflow-x-auto sm:gap-4">
          {SECTIONS.map((section) => (
            <li key={section.to}>
              <NavLink
                to={section.to}
                viewTransition
                className={({ isActive }) =>
                  `font-display relative block px-1 pt-2.5 pb-2 text-[1.3rem] transition-colors hover:text-red sm:text-[1.75rem] ${
                    isActive
                      ? 'text-red after:absolute after:inset-x-1 after:bottom-0 after:h-1 after:bg-red'
                      : ''
                  }`
                }
              >
                {section.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
