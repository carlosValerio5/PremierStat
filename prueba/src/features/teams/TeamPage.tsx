import { useMemo } from 'react'
import { Link, useParams } from 'react-router'
import type { Player } from '@/api/types'
import { useFixtures, useMatches, usePlayers, useTeams } from '@/api/queries'
import DataTable, { type Column } from '@/components/DataTable'
import { FormStrip } from '@/components/charts'
import { FactList, PageHead, Section, Stamp } from '@/components/page'
import { EmptyNotice, Proof, WhenReady } from '@/components/states'
import { ResultRow } from '@/features/matches/ResultRow'
import { clubBySlug, isKnownClub } from '@/lib/clubs'
import { fmtDate, fmtDec, fmtInt, fmtSigned, ordinal } from '@/lib/format'
import { paths } from '@/lib/routes'
import { useSeason } from '@/lib/season'
import { computeStandings, pointDeductions } from '@/lib/standings'

const squadColumns: Column<Player>[] = [
  {
    id: 'name',
    header: 'Player',
    cell: (p) => (
      <Link to={paths.player(p.name)} viewTransition className="font-semibold hover:text-red hover:underline">
        {p.name}
      </Link>
    ),
    sortValue: (p) => p.name,
    descFirst: false,
  },
  { id: 'pos', header: 'Pos', title: 'Position', cell: (p) => p.pos.replace(',', '/'), sortValue: (p) => p.pos, descFirst: false },
  { id: 'age', header: 'Age', align: 'right', cell: (p) => p.age, sortValue: (p) => p.age, descFirst: false, hideBelow: 'sm' },
  { id: 'mp', header: 'MP', title: 'Matches played', align: 'right', cell: (p) => p.mp, sortValue: (p) => p.mp },
  { id: 'min', header: 'Min', title: 'Minutes', align: 'right', cell: (p) => fmtInt(p.min), sortValue: (p) => p.min, hideBelow: 'sm' },
  { id: 'gls', header: 'Gls', title: 'Goals', align: 'right', cell: (p) => <strong>{p.gls}</strong>, sortValue: (p) => p.gls },
  { id: 'xg', header: 'xG', title: 'Expected goals', align: 'right', cell: (p) => <span className="text-ink-2">{fmtDec(p.xg)}</span>, sortValue: (p) => p.xg, hideBelow: 'md' },
  { id: 'ast', header: 'Ast', title: 'Assists', align: 'right', cell: (p) => <strong>{p.ast}</strong>, sortValue: (p) => p.ast },
  { id: 'xag', header: 'xAG', title: 'Expected assisted goals', align: 'right', cell: (p) => <span className="text-ink-2">{fmtDec(p.xag)}</span>, sortValue: (p) => p.xag, hideBelow: 'md' },
]

/** How many upcoming fixtures a club page lists */
const UPCOMING = 5

export default function TeamPage() {
  const { slug = '' } = useParams()
  const { label } = useSeason()
  if (!isKnownClub(slug)) {
    return (
      <div className="pt-8">
        <EmptyNotice title="No such club this season">
          <p>
            That club isn’t in the {label} Premier League.{' '}
            <Link to={paths.teams} className="font-sans underline hover:text-red">
              See all twenty clubs
            </Link>
            .
          </p>
        </EmptyNotice>
      </div>
    )
  }
  return <ClubStory slug={slug} />
}

function ClubStory({ slug }: { slug: string }) {
  const club = clubBySlug(slug)
  const matches = useMatches()
  const upcoming = useFixtures()
  const teams = useTeams()
  const players = usePlayers()
  const { label, isLive, season } = useSeason()
  const seasonCode = season?.code

  const standings = useMemo(
    () => computeStandings(matches.data ?? [], pointDeductions(seasonCode)),
    [matches.data, seasonCode],
  )
  const row = standings.find((r) => r.club.slug === slug)
  const fixtures = useMemo(
    () => (matches.data ?? []).filter((m) => m.home === club.short || m.away === club.short),
    [matches.data, club.short],
  )
  const nextFixtures = useMemo(
    () => (upcoming.data ?? []).filter((m) => m.home === club.short || m.away === club.short).slice(0, UPCOMING),
    [upcoming.data, club.short],
  )
  const squad = useMemo(() => (players.data ?? []).filter((p) => p.team === slug), [players.data, slug])
  const stats = teams.data?.find((t) => t.name === slug)
  const topScorer = [...squad].sort((a, b) => b.gls - a.gls)[0]
  const topCreator = [...squad].sort((a, b) => b.ast - a.ast)[0]

  const stamp = row
    ? row.position === 1
      ? isLive
        ? 'Top of the table'
        : 'Champions'
      : row.position >= 18
        ? isLive
          ? 'Bottom three'
          : 'Relegated'
        : row.position <= 4
          ? isLive
            ? 'Top four'
            : 'Champions League'
          : ordinal(row.position)
    : null

  return (
    <>
      <PageHead
        title={club.name}
        deck={
          row ? (
            <p>
              {isLive ? `${ordinal(row.position)} after ${row.played} matches,` : `Finished ${ordinal(row.position)}`} on{' '}
              {row.points} points{row.deducted > 0 ? ` after a ${row.deducted}-point deduction` : ''}:{' '}
              {row.won} wins, {row.drawn} draws, {row.lost} defeats. Scored {row.goalsFor}, conceded {row.goalsAgainst}, from
              chances worth {row.xgFor.toFixed(1)} and {row.xgAgainst.toFixed(1)} expected goals.
            </p>
          ) : (
            <p>The {label} season, match by match.</p>
          )
        }
        aside={stamp && <Stamp tone={row && row.position >= 18 ? 'ink' : 'red'}>{stamp}</Stamp>}
      />

      <div className="grid gap-x-10 gap-y-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          <Section id="season" title="Match by match" deck="Solid squares are wins, outlines draws, faint squares defeats.">
            <WhenReady queries={[matches]} what="the results" fallback={<Proof lines={10} />}>
              {() => (
                <>
                  {row && <FormStrip results={row.results} />}
                  <ol className="mt-5 max-w-3xl border-t border-rule">
                    {fixtures.map((match) => (
                      <ResultRow key={match.match_id} match={match} showDate heading={`Matchweek ${match.wk}`} />
                    ))}
                  </ol>
                  {nextFixtures.length > 0 && (
                    <>
                      <h3 className="font-display mt-8 text-2xl">Coming up</h3>
                      <ol className="mt-2 max-w-3xl border-t border-rule">
                        {nextFixtures.map((match) => (
                          <ResultRow
                            key={match.match_id}
                            match={match}
                            compact
                            heading={`Matchweek ${match.wk} · ${fmtDate(match.date)}`}
                          />
                        ))}
                      </ol>
                    </>
                  )}
                </>
              )}
            </WhenReady>
          </Section>

          <Section id="squad" title="The squad" deck={`Everyone who played for ${club.short} in the league.`}>
            <WhenReady queries={[players]} what="the squad" fallback={<Proof lines={10} />}>
              {() => (
                <DataTable
                  rows={squad}
                  columns={squadColumns}
                  rowKey={(p) => p.name}
                  caption={`${club.name} squad, ${label}`}
                  defaultSort={{ id: 'min', desc: true }}
                />
              )}
            </WhenReady>
          </Section>
        </div>

        <aside className="min-w-0 lg:border-l lg:border-hair lg:pl-8">
          <h2 className="font-display text-3xl">Club line</h2>
          {stats ? (
            <FactList
              className="mt-2 border-t border-rule"
              facts={[
                { label: 'Goals', value: stats.gls, note: `${fmtDec(stats.xg)} xG` },
                { label: 'Assists', value: stats.ast, note: `${fmtDec(stats.xag)} xAG` },
                ...(stats.pk !== null ? [{ label: 'Penalties scored', value: stats.pk }] : []),
                { label: 'Goal difference', value: row ? fmtSigned(row.goalDifference, 0) : '–' },
                ...(stats.prgp !== null ? [{ label: 'Progressive passes', value: fmtInt(stats.prgp) }] : []),
                ...(stats.prgc !== null ? [{ label: 'Progressive carries', value: fmtInt(stats.prgc) }] : []),
                { label: 'Yellow cards', value: stats.crdy },
                { label: 'Red cards', value: stats.crdr },
                { label: 'Average age', value: fmtDec(stats.age) },
                { label: 'Players used', value: squad.length || '–' },
              ]}
            />
          ) : (
            <Proof lines={8} className="mt-3" />
          )}

          {topScorer && topCreator && (
            <>
              <h2 className="font-display mt-10 text-3xl">Leading men</h2>
              <FactList
                className="mt-2 border-t border-rule"
                facts={[
                  {
                    label: 'Top scorer',
                    value: (
                      <Link to={paths.player(topScorer.name)} className="hover:text-red hover:underline">
                        {topScorer.name}
                      </Link>
                    ),
                    note: String(topScorer.gls),
                  },
                  {
                    label: 'Most assists',
                    value: (
                      <Link to={paths.player(topCreator.name)} className="hover:text-red hover:underline">
                        {topCreator.name}
                      </Link>
                    ),
                    note: String(topCreator.ast),
                  },
                ]}
              />
            </>
          )}

          <Link
            to={`${paths.compare}?mode=teams&t1=${encodeURIComponent(slug)}`}
            className="font-display mt-10 block border-2 border-ink px-4 pt-2 pb-1.5 text-center text-2xl hover:bg-ink hover:text-paper"
          >
            Compare {club.short} with…
          </Link>
        </aside>
      </div>
    </>
  )
}
