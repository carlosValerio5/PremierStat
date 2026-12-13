import { useMemo } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import type { Match, Player } from '@/api/types'
import { useMatches, usePlayers, useTopPlaymakers } from '@/api/queries'
import { ActualExpectedKey, FactList, Section } from '@/components/page'
import { BarRows, DivergingRows } from '@/components/charts'
import CountUp from '@/components/CountUp'
import XgScatter from '@/components/XgScatter'
import { ErrorNotice, Proof, WhenReady } from '@/components/states'
import { ResultRow } from '@/features/matches/ResultRow'
import { clubBySlug } from '@/lib/clubs'
import { fmtDate, fmtDec, fmtInt, fmtSigned, surname } from '@/lib/format'
import { suggestedPairs, xgDelta, xagDelta } from '@/lib/players'
import { paths } from '@/lib/routes'
import { useSeason } from '@/lib/season'
import { computeStandings, parseScore, pointDeductions, seasonFigures, type StandingRow } from '@/lib/standings'

export default function HomePage() {
  const players = usePlayers()
  const matches = useMatches()
  return (
    <WhenReady queries={[players, matches]} what="the front page">
      {() => <FrontPage players={players.data ?? []} matches={matches.data ?? []} />}
    </WhenReady>
  )
}

function FrontPage({ players, matches }: { players: Player[]; matches: Match[] }) {
  const { isLive, label, season } = useSeason()
  const seasonCode = season?.code
  const standings = useMemo(() => computeStandings(matches, pointDeductions(seasonCode)), [matches, seasonCode])
  const figures = useMemo(() => seasonFigures(matches), [matches])
  const scorers = useMemo(() => [...players].sort((a, b) => b.gls - a.gls || b.xg - a.xg).slice(0, 10), [players])
  const finishers = useMemo(() => players.filter((p) => p.xg >= 3 || p.gls >= 4), [players])
  const finalWeek = useMemo(() => {
    const last = Math.max(...matches.map((m) => m.wk))
    return matches.filter((m) => m.wk === last)
  }, [matches])

  const leader = scorers[0]
  const runnerUp = scorers[1]
  const third = scorers[2]
  const champion = standings[0]
  if (!leader || !champion) return null

  const leaderClub = clubBySlug(leader.team)
  const byDelta = [...finishers].sort((a, b) => xgDelta(b) - xgDelta(a))
  const clinical = byDelta.slice(0, 5)
  const wasteful = byDelta.slice(-5).reverse()

  return (
    <>
      {/* ---------- Front page: results | lead | table ---------- */}
      <div className="grid gap-x-8 gap-y-10 pt-6 md:grid-cols-2 xl:grid-cols-[minmax(14.5rem,16.5rem)_minmax(0,1fr)_minmax(17rem,19.5rem)]">
        <article className="order-first min-w-0 [container-type:inline-size] md:col-span-2 xl:order-none xl:col-span-1 xl:col-start-2 xl:row-start-1">
          <h1
            className="font-display animate-rise leading-[0.8]"
            style={{
              // Set the data-driven surname to fill its column: ~0.5em per extra-condensed capital.
              fontSize: `min(14rem, calc(100cqi / ${(Math.max(surname(leader.name).length, 4) * 0.52).toFixed(2)}))`,
            }}
          >
            {surname(leader.name)}{' '}
            <span className="whitespace-nowrap">
              <CountUp value={leader.gls} />
            </span>
          </h1>
          <p className="animate-rise mt-5 max-w-[56ch] font-serif text-[1.375rem] leading-snug [--i:2]">
            <Link to={paths.player(leader.name)} className="font-semibold underline decoration-1 hover:text-red">
              {leader.name}
            </Link>{' '}
            {isLive ? 'leads the Golden Boot race' : 'takes the Golden Boot'} with {leader.gls} league goals for{' '}
            {leaderClub.name}, from chances worth {leader.xg.toFixed(1)} expected goals.
            {runnerUp && third && (
              <>
                {' '}
                {runnerUp.name} {isLive ? 'has' : 'finished on'} {runnerUp.gls}, {third.name} {third.gls}.
              </>
            )}{' '}
            {isLive
              ? `${champion.club.name} top the table on ${champion.points} points after matchweek ${finalWeek[0]?.wk ?? ''}.`
              : `${champion.club.name} are champions on ${champion.points} points.`}
          </p>

          <div className="mt-8 border-t-2 border-rule pt-4">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="font-display text-4xl">The Golden Boot race</h2>
              <ActualExpectedKey actual="Goals" expected="Expected goals (xG)" />
            </div>
            <div className="mt-4">
              <BarRows
                rows={scorers.map((p) => ({
                  key: p.name,
                  label: p.name,
                  href: paths.player(p.name),
                  actual: p.gls,
                  expected: p.xg,
                  description: `${p.gls} goals from ${p.xg.toFixed(1)} expected`,
                }))}
              />
            </div>
          </div>
        </article>

        <aside className="min-w-0 md:border-r md:border-hair md:pr-6 xl:col-start-1 xl:row-start-1" aria-labelledby="final-day">
          <h2 id="final-day" className="font-display text-3xl">
            {isLive ? 'Latest results' : 'Final day'}
          </h2>
          {finalWeek[0] && (
            <p className="agate text-sm text-ink-2">
              Matchweek {finalWeek[0].wk} · {fmtDate(finalWeek[0].date)}
            </p>
          )}
          <ul className="mt-2 border-t border-rule">
            {finalWeek.map((match) => (
              <ResultRow key={match.match_id} match={match} compact />
            ))}
          </ul>
          <Link
            to={paths.matchweek(finalWeek[0]?.wk ?? 38)}
            className="agate mt-2 inline-block text-sm font-semibold uppercase tracking-[0.06em] hover:text-red"
          >
            Every matchweek<ArrowRight aria-hidden className="ml-1 inline size-3.5 align-[-0.1em]" strokeWidth={2.5} />
          </Link>

          <h2 className="font-display mt-10 text-3xl">Season figures</h2>
          <FactList
            className="mt-2 border-t border-rule text-[0.9375rem]"
            facts={[
              { label: 'Goals', value: <CountUp value={figures.goals} /> },
              { label: 'Per match', value: fmtDec(figures.goalsPerMatch, 2) },
              { label: 'Home wins', value: fmtInt(figures.homeWins) },
              { label: 'Away wins', value: fmtInt(figures.awayWins) },
              { label: 'Draws', value: fmtInt(figures.draws) },
              ...(figures.averageAttendance > 0
                ? [{ label: 'Average crowd', value: <CountUp value={Math.round(figures.averageAttendance)} /> }]
                : []),
              ...(figures.biggestCrowd
                ? [
                    {
                      label: 'Biggest crowd',
                      value: (
                        <Link to={paths.match(figures.biggestCrowd.match_id)} className="hover:text-red hover:underline">
                          {fmtInt(figures.biggestCrowd.attendance)}
                        </Link>
                      ),
                    },
                  ]
                : []),
              ...(figures.biggestWin ? [{ label: 'Biggest win', value: <BiggestWin match={figures.biggestWin} /> }] : []),
            ]}
          />
        </aside>

        <aside className="min-w-0 xl:col-start-3 xl:row-start-1 xl:border-l xl:border-hair xl:pl-6" aria-labelledby="table-title">
          <h2 id="table-title" className="font-display text-3xl">
            {isLive ? 'The table' : 'The final table'}
          </h2>
          <MiniTable rows={standings} caption={`${label} Premier League ${isLive ? 'table' : 'final table'}`} />
          <Link
            to={paths.teams}
            className="agate mt-2 inline-block text-sm font-semibold uppercase tracking-[0.06em] hover:text-red"
          >
            Full table and team stats<ArrowRight aria-hidden className="ml-1 inline size-3.5 align-[-0.1em]" strokeWidth={2.5} />
          </Link>
        </aside>
      </div>

      {/* ---------- Inside pages ---------- */}
      <Section
        id="finishing"
        title="Who beat their chances"
        deck="Every player with three or more expected goals. Above the dashed line scored more than their chances were worth; below it scored fewer."
      >
        <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <XgScatter players={finishers} highlight={[...clinical.slice(0, 3), ...wasteful.slice(0, 3)].map((p) => p.name)} />
          <div className="space-y-8">
            <DeltaList title="Most clinical" players={clinical} />
            <DeltaList title="Most wasteful" players={wasteful} />
          </div>
        </div>
      </Section>

      <Creators />

      <Section id="settle" title="Settle the argument" deck="Put any two players side by side, every number in a column.">
        <ul className="flex flex-wrap gap-3">
          {suggestedPairs(seasonCode, players).map(([a, b]) =>
            a && b ? (
              <li key={`${a}-${b}`}>
                <Link
                  to={paths.comparePlayers(a, b)}
                  viewTransition
                  className="font-display block border-2 border-ink px-4 pt-2 pb-1.5 text-2xl hover:bg-ink hover:text-paper"
                >
                  {surname(a)} <span className="text-red">v</span> {surname(b)}
                </Link>
              </li>
            ) : null,
          )}
        </ul>
      </Section>
    </>
  )
}

function BiggestWin({ match }: { match: Match }) {
  const score = parseScore(match.score)
  return (
    <Link to={paths.match(match.match_id)} className="hover:text-red hover:underline">
      {match.home} {score?.[0]}–{score?.[1]} {match.away}
    </Link>
  )
}

function MiniTable({ rows, caption }: { rows: StandingRow[]; caption: string }) {
  return (
    <table className="agate mt-2 w-full border-t border-rule text-[0.9375rem]">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="border-b border-rule text-xs uppercase tracking-[0.06em] text-ink-2">
          <th scope="col" className="py-1 pr-2 text-left font-semibold">
            <span className="sr-only">Position</span>
          </th>
          <th scope="col" className="py-1 text-left font-semibold">
            Club
          </th>
          <th scope="col" className="py-1 text-right font-semibold" title="Goal difference">
            GD
          </th>
          <th scope="col" className="py-1 pl-3 text-right font-semibold" title="Points">
            Pts
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr
            key={row.club.slug}
            className={`animate-rise border-b ${
              row.position === 4 || row.position === 17 ? 'border-rule' : 'border-hair'
            } ${row.position === 1 ? 'font-bold' : ''}`}
            style={{ '--i': row.position } as React.CSSProperties}
          >
            <td className="py-1 pr-2 text-ink-2">{row.position}</td>
            <th scope="row" className="py-1 text-left font-[inherit]">
              <Link to={paths.team(row.club.slug)} className="hover:text-red hover:underline">
                {row.club.tiny}
              </Link>
              {row.deducted > 0 && (
                <span className="ml-1 text-xs text-red" title={`${row.deducted} points deducted`}>
                  −{row.deducted}
                </span>
              )}
            </th>
            <td className="py-1 text-right">{fmtSigned(row.goalDifference, 0)}</td>
            <td className="py-1 pl-3 text-right font-bold">{row.points}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function DeltaList({ title, players }: { title: string; players: Player[] }) {
  return (
    <div>
      <h3 className="font-display text-3xl">{title}</h3>
      <div className="mt-3">
        <DivergingRows
          step={2}
          domain={10}
          labelWidth="9rem"
          rows={players.map((p) => ({
            key: p.name,
            label: p.name,
            href: paths.player(p.name),
            value: xgDelta(p),
            display: fmtSigned(xgDelta(p)),
            description: `${p.gls} goals from ${p.xg.toFixed(1)} xG`,
          }))}
        />
      </div>
    </div>
  )
}

function Creators() {
  const makers = useTopPlaymakers()
  const { fullStats } = useSeason()
  return (
    <Section
      id="creators"
      title="The creators"
      deck={`PremierStat’s playmaker score blends assists, expected assists and ${
        fullStats ? 'progressive passes' : 'the FPL creativity index'
      }, each measured against the league average.`}
    >
      {makers.isError ? (
        <ErrorNotice error={makers.error} what="the playmakers" onRetry={() => void makers.refetch()} />
      ) : !makers.data ? (
        <Proof lines={5} />
      ) : (
        <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div>
            <ActualExpectedKey actual="Assists" expected="Expected assists (xAG)" />
            <div className="mt-3">
              <BarRows
                rows={[...makers.data]
                  .sort((a, b) => (b.playMakerScore ?? 0) - (a.playMakerScore ?? 0))
                  .map((p) => ({
                    key: p.name,
                    label: p.name,
                    href: paths.player(p.name),
                    actual: p.ast,
                    expected: p.xag,
                    description: `${p.ast} assists from ${p.xag.toFixed(1)} expected`,
                  }))}
              />
            </div>
          </div>
          <FactList
            className="border-t border-rule"
            facts={[...makers.data]
              .sort((a, b) => (b.playMakerScore ?? 0) - (a.playMakerScore ?? 0))
              .map((p) => ({
                label: (
                  <Link to={paths.player(p.name)} className="hover:text-red hover:underline">
                    {p.name}
                  </Link>
                ),
                value: fmtDec(p.playMakerScore ?? 0, 2),
                note: `${p.prgp !== null ? `${p.prgp} prog. passes` : `${fmtDec(p.creativity)} creativity`} · ${fmtSigned(xagDelta(p))} vs xAG`,
              }))}
          />
        </div>
      )}
    </Section>
  )
}
