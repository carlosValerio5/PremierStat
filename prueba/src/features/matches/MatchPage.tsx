import { ArrowRight } from 'lucide-react'
import { Link, useParams } from 'react-router'
import type { Match } from '@/api/types'
import { useAllMatches } from '@/api/queries'
import { ActualExpectedKey, FactList, PageHead, Section } from '@/components/page'
import { BarRows } from '@/components/charts'
import { EmptyNotice, WhenReady } from '@/components/states'
import { ResultRow } from './ResultRow'
import { clubByShort } from '@/lib/clubs'
import { fmtDec, fmtInt, fmtKickoff, fmtLongDate } from '@/lib/format'
import { paths } from '@/lib/routes'
import { useSeason } from '@/lib/season'
import { parseScore } from '@/lib/standings'

export default function MatchPage() {
  const { id } = useParams()
  const matches = useAllMatches()
  const { label } = useSeason()
  return (
    <WhenReady queries={[matches]} what="this match">
      {() => {
        const all = matches.data ?? []
        const match = all.find((m) => String(m.match_id) === id)
        return match ? (
          <MatchReport match={match} all={all} />
        ) : (
          <div className="pt-8">
            <EmptyNotice title="No such match">
              <p>
                There’s no match with that number in {label}.{' '}
                <Link to={paths.matches} className="font-sans underline hover:text-red">
                  Browse by matchweek
                </Link>
                .
              </p>
            </EmptyNotice>
          </div>
        )
      }}
    </WhenReady>
  )
}

/** One-line verdict comparing the score with the chances each side created. */
function xgVerdict(match: Match & { xg_home: number; xg_away: number }, home: number, away: number): string {
  const xgDiff = match.xg_home - match.xg_away
  const winner = home > away ? match.home : away > home ? match.away : null
  const xgFavourite = Math.abs(xgDiff) < 0.4 ? null : xgDiff > 0 ? match.home : match.away

  if (!xgFavourite) {
    return winner
      ? `The chances were almost even (${match.xg_home.toFixed(1)} to ${match.xg_away.toFixed(1)} xG); ${winner} took theirs.`
      : `A fair draw: the chances were almost even, ${match.xg_home.toFixed(1)} to ${match.xg_away.toFixed(1)} xG.`
  }
  if (winner === xgFavourite) return `${winner} won and deserved it on expected goals, too.`
  if (!winner) return `${xgFavourite} created the better chances but had to settle for a draw.`
  return `Against the run of play: ${xgFavourite} created more, ${winner} won.`
}

const hasXg = (match: Match): match is Match & { xg_home: number; xg_away: number } =>
  match.xg_home !== null && match.xg_away !== null

function MatchReport({ match, all }: { match: Match; all: Match[] }) {
  const score = parseScore(match.score)
  const finished = match.status === 'finished'
  const home = clubByShort(match.home)
  const away = clubByShort(match.away)
  const sameWeek = all.filter((m) => m.wk === match.wk && m.match_id !== match.match_id)

  return (
    <>
      <PageHead
        title={
          <>
            {match.home} {score ? `${score[0]}–${score[1]}` : 'v'} {match.away}
          </>
        }
        deck={
          <p>
            {fmtLongDate(match.date)}, {fmtKickoff(match.time)}
            {match.venue ? ` at ${match.venue}` : ''}.{' '}
            {match.status === 'live' && 'In play: the score updates every few minutes. '}
            {match.status === 'scheduled' && 'Not played yet. '}
            {finished && score && hasXg(match) && xgVerdict(match, score[0], score[1])}
          </p>
        }
      />

      <div className="grid gap-x-10 gap-y-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          {score && hasXg(match) && (
            <Section id="xg" title="Goals against chances" deck="Solid bars are goals; outlines are expected goals from the chances each side created.">
              <ActualExpectedKey actual="Goals" expected="Expected goals (xG)" />
              <div className="mt-3">
                <BarRows
                  labelWidth="10rem"
                  rows={[
                    { key: 'home', label: match.home, href: paths.team(home.slug), actual: score[0], expected: match.xg_home, description: `${score[0]} goals from ${fmtDec(match.xg_home)} xG` },
                    { key: 'away', label: match.away, href: paths.team(away.slug), actual: score[1], expected: match.xg_away, description: `${score[1]} goals from ${fmtDec(match.xg_away)} xG` },
                  ]}
                />
              </div>
            </Section>
          )}

          <Section id="week" title={`The rest of matchweek ${match.wk}`}>
            <ul className="max-w-3xl">
              {sameWeek.map((m) => (
                <ResultRow key={m.match_id} match={m} />
              ))}
            </ul>
          </Section>
        </div>

        <aside className="min-w-0 lg:border-l lg:border-hair lg:pl-8">
          <h2 className="font-display text-3xl">Match facts</h2>
          <FactList
            className="mt-2 border-t border-rule"
            facts={[
              { label: 'Matchweek', value: match.wk },
              { label: 'Kick-off', value: `${match.day} ${fmtKickoff(match.time)}` },
              ...(match.venue ? [{ label: 'Venue', value: match.venue }] : []),
              ...(match.attendance ? [{ label: 'Attendance', value: fmtInt(match.attendance) }] : []),
              ...(match.referee ? [{ label: 'Referee', value: match.referee }] : []),
              ...(score
                ? [
                    { label: `${home.code} xG`, value: fmtDec(match.xg_home) },
                    { label: `${away.code} xG`, value: fmtDec(match.xg_away) },
                  ]
                : []),
            ]}
          />
          <ul className="agate mt-8 space-y-2 text-sm font-semibold uppercase tracking-[0.06em]">
            <li>
              <Link to={paths.team(home.slug)} className="hover:text-red">
                {home.name} season<ArrowRight aria-hidden className="ml-1 inline size-3.5 align-[-0.1em]" strokeWidth={2.5} />
              </Link>
            </li>
            <li>
              <Link to={paths.team(away.slug)} className="hover:text-red">
                {away.name} season<ArrowRight aria-hidden className="ml-1 inline size-3.5 align-[-0.1em]" strokeWidth={2.5} />
              </Link>
            </li>
            <li>
              <Link to={paths.matchweek(match.wk)} className="hover:text-red">
                Matchweek {match.wk}<ArrowRight aria-hidden className="ml-1 inline size-3.5 align-[-0.1em]" strokeWidth={2.5} />
              </Link>
            </li>
          </ul>
        </aside>
      </div>
    </>
  )
}
