import { useEffect, useMemo, useRef } from 'react'
import { useSearchParams } from 'react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Match } from '@/api/types'
import { useAllMatches } from '@/api/queries'
import { PageHead } from '@/components/page'
import { WhenReady } from '@/components/states'
import { ResultRow } from './ResultRow'
import { clubBySlug, clubByShort, clubsIn } from '@/lib/clubs'
import { fmtDate, fmtInt } from '@/lib/format'
import { useSeason } from '@/lib/season'
import { parseScore } from '@/lib/standings'
import { useStoredState } from '@/lib/useStoredState'

const WEEKS = 38
const isWeek = (value: unknown): value is number => Number.isInteger(value) && Number(value) >= 1 && Number(value) <= WEEKS

export default function MatchesPage() {
  // Played and upcoming: a matchweek in progress shows its results and the games still to come
  const matches = useAllMatches()
  return (
    <WhenReady queries={[matches]} what="the results">
      {() => <Results matches={matches.data ?? []} />}
    </WhenReady>
  )
}

function Results({ matches }: { matches: Match[] }) {
  const [params, setParams] = useSearchParams()
  const [storedWeek, storeWeek] = useStoredState<number>('ps:matchweek', 1, isWeek)
  const { isLive, season } = useSeason()
  const fromUrl = Number(params.get('wk'))
  // A season in progress opens on the current gameweek; a finished one where the reader left off
  const liveWeek = isLive && isWeek(season?.gameweek) ? season.gameweek : null
  const week = isWeek(fromUrl) ? fromUrl : (liveWeek ?? storedWeek)
  const club = params.get('club') ?? ''
  const clubs = useMemo(() => clubsIn(matches.map((m) => clubByShort(m.home).slug)), [matches])

  const setWeek = (wk: number) => {
    const next = Math.min(WEEKS, Math.max(1, wk))
    storeWeek(next)
    const p = new URLSearchParams(params)
    p.set('wk', String(next))
    p.delete('club')
    setParams(p, { replace: true, preventScrollReset: true })
  }

  const setClub = (slug: string) => {
    const p = new URLSearchParams(params)
    if (slug) p.set('club', slug)
    else p.delete('club')
    setParams(p, { replace: true, preventScrollReset: true })
  }

  const shown = useMemo(() => {
    if (club) {
      const short = clubBySlug(club).short
      return matches.filter((m) => m.home === short || m.away === short)
    }
    return matches.filter((m) => m.wk === week)
  }, [matches, week, club])

  const played = shown.filter((m) => m.status === 'finished')
  const goals = played.reduce((sum, m) => {
    const s = parseScore(m.score)
    return sum + (s ? s[0] + s[1] : 0)
  }, 0)
  const toPlay = shown.length - played.length
  const first = shown[0]
  const last = shown[shown.length - 1]

  return (
    <>
      <PageHead
        title={club ? `${clubBySlug(club).name}’s season` : `Matchweek ${week}`}
        deck={
          first && last ? (
            <p>
              {club
                ? `All ${shown.length} league matches, ${fmtDate(first.date)} to ${fmtDate(last.date)}.`
                : `${fmtDate(first.date)}${first.date !== last.date ? ` to ${fmtDate(last.date)}` : ''}.`}{' '}
              {played.length > 0 && `${fmtInt(goals)} goals in ${played.length} ${played.length === 1 ? 'match' : 'matches'}. `}
              {toPlay > 0 && `${toPlay} still to play. `}
              Open any score for the match report.
            </p>
          ) : null
        }
      />

      <div className="sticky top-0 z-30 -mx-4 bg-paper/95 px-4 backdrop-blur-[2px] sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <div className="flex flex-col gap-3 border-y-2 border-rule py-2 md:flex-row md:items-center">
          <WeekRail week={club ? null : week} onChange={setWeek} />
          <label className="agate flex shrink-0 items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-[0.06em]">Club</span>
            <select
              value={club}
              onChange={(event) => setClub(event.target.value)}
              className="border-2 border-ink bg-paper px-2 py-1 font-semibold"
            >
              <option value="">By matchweek</option>
              {clubs.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <ul className="mt-6 lg:grid lg:grid-cols-2 lg:gap-x-12" key={club || week}>
        {shown.map((match, i) => (
          <ResultRow
            key={match.match_id}
            match={match}
            index={i}
            showDate={Boolean(club)}
            heading={club ? `Matchweek ${match.wk}` : undefined}
          />
        ))}
      </ul>
    </>
  )
}

/** The 38-step matchweek rail: snaps to a week, arrow keys step through, scrolls the chosen week into view. */
function WeekRail({ week, onChange }: { week: number | null; onChange: (wk: number) => void }) {
  const railRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (week === null) return
    const rail = railRef.current
    const button = rail?.querySelector<HTMLElement>(`[data-week="${week}"]`)
    if (rail && button) {
      rail.scrollTo({ left: button.offsetLeft - rail.clientWidth / 2 + button.offsetWidth / 2, behavior: 'smooth' })
    }
  }, [week])

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (week === null) return
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      onChange(week + 1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      onChange(week - 1)
    }
  }

  return (
    <div className="flex min-w-0 flex-1 items-center gap-1">
      <button
        type="button"
        onClick={() => week !== null && onChange(week - 1)}
        disabled={week === null || week <= 1}
        className="shrink-0 p-1 hover:text-red disabled:opacity-30"
        aria-label="Previous matchweek"
      >
        <ChevronLeft aria-hidden className="size-6" strokeWidth={2.5} />
      </button>
      <div
        ref={railRef}
        role="group"
        aria-label="Matchweek"
        onKeyDown={onKeyDown}
        className="fade-edges relative flex min-w-0 flex-1 snap-x snap-mandatory gap-0.5 overflow-x-auto scroll-smooth [scrollbar-width:none]"
      >
        {Array.from({ length: WEEKS }, (_, i) => i + 1).map((wk) => {
          const active = wk === week
          return (
            <button
              key={wk}
              type="button"
              data-week={wk}
              aria-pressed={active}
              aria-label={`Matchweek ${wk}`}
              onClick={() => onChange(wk)}
              className={`font-display relative min-w-[2.75rem] shrink-0 snap-center pt-2 pb-1.5 text-2xl transition-colors ${
                active ? 'bg-ink text-paper' : 'hover:bg-paper-2'
              }`}
            >
              {wk}
              {active && <span aria-hidden className="absolute inset-x-1 -bottom-0.5 h-1 bg-red" />}
            </button>
          )
        })}
      </div>
      <button
        type="button"
        onClick={() => week !== null && onChange(week + 1)}
        disabled={week === null || week >= WEEKS}
        className="shrink-0 p-1 hover:text-red disabled:opacity-30"
        aria-label="Next matchweek"
      >
        <ChevronRight aria-hidden className="size-6" strokeWidth={2.5} />
      </button>
    </div>
  )
}
