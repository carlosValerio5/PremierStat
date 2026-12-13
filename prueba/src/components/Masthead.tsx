import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import PlayerSearch from './PlayerSearch'
import ThemeToggle from './ThemeToggle'
import { fmtAgo } from '@/lib/format'
import { paths } from '@/lib/routes'
import { useSeason } from '@/lib/season'

const SECTIONS = [
  { to: paths.players, label: 'Players' },
  { to: paths.teams, label: 'Teams' },
  { to: paths.matches, label: 'Matches' },
  { to: paths.compare, label: 'Compare' },
] as const

/** "Season 2026/27" with a picker for the other seasons the API holds. */
function SeasonSwitch({
  label,
  current,
  seasons,
  onChange,
}: {
  label: string
  current: string | undefined
  seasons: readonly { code: string; label: string }[]
  onChange: (code: string) => void
}) {
  if (seasons.length < 2 || !current) return <span>Season {label}</span>
  return (
    <label className="inline-flex items-center gap-1">
      <span>Season</span>
      <select
        value={current}
        onChange={(event) => onChange(event.target.value)}
        className="cursor-pointer border-b border-ink-2 bg-transparent pr-0.5 font-semibold tracking-[0.06em] uppercase hover:text-red focus:outline-2 focus:outline-red"
        aria-label="Season"
      >
        {seasons.map((s) => (
          <option key={s.code} value={s.code}>
            {s.label}
          </option>
        ))}
      </select>
    </label>
  )
}

export default function Masthead() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const isFront = pathname === '/'
  const { season, seasons, label, isLive, select } = useSeason()

  return (
    <header className="mx-auto w-full max-w-[90rem] px-4 pt-3 sm:px-6 lg:px-10">
      <div className="agate flex items-center justify-between gap-4 pb-2 text-[0.8125rem] uppercase tracking-[0.06em] text-ink-2">
        <p className="flex min-w-0 items-center gap-x-1.5 whitespace-nowrap">
          <span className="only-final">Final edition</span>
          <span className="only-night">Night final</span> <span aria-hidden>·</span>
          <SeasonSwitch label={label} current={season?.code} seasons={seasons} onChange={select} />
          {isLive && season?.gameweek ? (
            <span className="hidden sm:inline">
              <span aria-hidden>·</span> Gameweek {season.gameweek}
            </span>
          ) : (
            <span className="hidden sm:inline">
              <span aria-hidden>·</span> 38 matchweeks <span aria-hidden>·</span> 380 matches
            </span>
          )}
          {isLive && season?.lastUpdated && (
            <span className="hidden truncate md:inline" title={new Date(season.lastUpdated).toLocaleString('en-GB')}>
              <span aria-hidden>·</span> Updated {fmtAgo(season.lastUpdated)}
            </span>
          )}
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
