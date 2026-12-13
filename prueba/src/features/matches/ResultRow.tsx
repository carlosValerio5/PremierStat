import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router'
import type { Match } from '@/api/types'
import { clubByShort } from '@/lib/clubs'
import { fmtDate, fmtDec, fmtInt, fmtKickoff } from '@/lib/format'
import { paths } from '@/lib/routes'
import { parseScore } from '@/lib/standings'

function Side({ name, won, align, tiny }: { name: string; won: boolean; align: 'left' | 'right'; tiny?: boolean }) {
  const club = clubByShort(name)
  return (
    <Link
      to={paths.team(club.slug)}
      viewTransition
      className={`min-w-0 truncate hover:text-red hover:underline ${align === 'right' ? 'text-right' : ''} ${
        won ? 'font-bold' : ''
      }`}
    >
      {tiny ? club.tiny : name}
    </Link>
  )
}

/**
 * One result as the results paper prints it: home, score, away, with the
 * expected-goals line underneath in agate.
 */
export function ResultRow({
  match,
  compact,
  showDate,
  heading,
  index,
}: {
  match: Match
  compact?: boolean
  showDate?: boolean
  /** Small label printed above the result (e.g. the matchweek) */
  heading?: ReactNode
  /** Position in the list, for the staggered "press run" entrance */
  index?: number
}) {
  const score = parseScore(match.score)
  const homeWon = match.result === 'H'
  const awayWon = match.result === 'A'
  const live = match.status === 'live'
  const details = [
    match.venue,
    match.attendance ? fmtInt(match.attendance) : null,
    match.referee ? `Ref: ${match.referee}` : null,
  ].filter(Boolean)

  return (
    <li
      className={`border-b border-hair py-2.5 last:border-b-0 ${index !== undefined ? 'animate-rise' : ''}`}
      style={index !== undefined ? ({ '--i': Math.min(index, 20) } as CSSProperties) : undefined}
    >
      {heading && <p className="agate mb-1 text-xs font-bold uppercase tracking-[0.06em] text-ink-2">{heading}</p>}
      <div className={`agate grid items-baseline gap-x-2 ${compact ? 'grid-cols-[1fr_auto_1fr] text-[0.875rem]' : 'grid-cols-[1fr_auto_1fr] text-lg'}`}>
        <Side name={match.home} won={homeWon} align="right" tiny={compact} />
        <Link
          to={paths.match(match.match_id)}
          viewTransition
          className={`font-display bg-ink px-2 pt-1 pb-0.5 text-center text-paper hover:bg-red ${compact ? 'min-w-[3.25rem] text-xl' : 'min-w-[4.5rem] text-3xl'}`}
          aria-label={`Match report: ${match.home} ${score ? `${score[0]}–${score[1]}` : 'v'} ${match.away}${live ? ', in play' : ''}`}
        >
          {score ? `${score[0]}–${score[1]}` : 'v'}
          {live && <span className="block font-sans text-[0.625rem] font-bold uppercase tracking-[0.08em]">Live</span>}
        </Link>
        <Side name={match.away} won={awayWon} align="left" tiny={compact} />
      </div>
      {!compact && (
        <p className="agate mt-1 grid grid-cols-[1fr_auto_1fr] gap-x-2 text-sm text-ink-2">
          {/* No xG before kick-off: just say when it starts */}
          <span className="text-right">
            {score && (
              <>
                xG <span className="font-semibold text-ink">{fmtDec(match.xg_home)}</span>
              </>
            )}
          </span>
          <span className="min-w-[4.5rem] text-center">
            {showDate ? fmtDate(match.date) : fmtKickoff(match.time)}
            {showDate && !score && ` · ${fmtKickoff(match.time)}`}
          </span>
          <span>
            {score && (
              <>
                <span className="font-semibold text-ink">{fmtDec(match.xg_away)}</span> xG
              </>
            )}
          </span>
        </p>
      )}
      {!compact && details.length > 0 && (
        <p className="agate mt-0.5 text-center text-xs text-ink-2">{details.join(' · ')}</p>
      )}
    </li>
  )
}
