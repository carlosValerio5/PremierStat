import { useMemo } from 'react'
import { Link } from 'react-router'
import type { Team } from '@/api/types'
import { useMatches, useTeams } from '@/api/queries'
import DataTable, { type Column } from '@/components/DataTable'
import { FormStrip } from '@/components/charts'
import { rampVar } from '@/lib/ramp'
import { PageHead, Section } from '@/components/page'
import { WhenReady } from '@/components/states'
import { clubBySlug } from '@/lib/clubs'
import { fmtDec, fmtSigned } from '@/lib/format'
import { paths } from '@/lib/routes'
import { computeStandings, type StandingRow } from '@/lib/standings'

const tableColumns: Column<StandingRow>[] = [
  { id: 'pos', header: '#', title: 'Position', align: 'right', cell: (r) => <span className="text-ink-2">{r.position}</span>, sortValue: (r) => r.position, descFirst: false },
  {
    id: 'club',
    header: 'Club',
    cell: (r) => (
      <>
        <Link to={paths.team(r.club.slug)} viewTransition className="font-semibold hover:text-red hover:underline">
          {r.club.name}
        </Link>
        {r.deducted > 0 && (
          <span className="ml-1.5 text-xs text-red" title={`${r.deducted} points deducted`}>
            −{r.deducted} pts
          </span>
        )}
      </>
    ),
    sortValue: (r) => r.club.name,
    descFirst: false,
  },
  { id: 'p', header: 'P', title: 'Played', align: 'right', cell: (r) => r.played, hideBelow: 'md' },
  { id: 'w', header: 'W', title: 'Won', align: 'right', cell: (r) => r.won, sortValue: (r) => r.won },
  { id: 'd', header: 'D', title: 'Drawn', align: 'right', cell: (r) => r.drawn, sortValue: (r) => r.drawn },
  { id: 'l', header: 'L', title: 'Lost', align: 'right', cell: (r) => r.lost, sortValue: (r) => r.lost },
  { id: 'gf', header: 'F', title: 'Goals for', align: 'right', cell: (r) => r.goalsFor, sortValue: (r) => r.goalsFor, hideBelow: 'sm' },
  { id: 'ga', header: 'A', title: 'Goals against', align: 'right', cell: (r) => r.goalsAgainst, sortValue: (r) => r.goalsAgainst, hideBelow: 'sm' },
  { id: 'gd', header: 'GD', title: 'Goal difference', align: 'right', cell: (r) => fmtSigned(r.goalDifference, 0), sortValue: (r) => r.goalDifference },
  { id: 'pts', header: 'Pts', title: 'Points', align: 'right', cell: (r) => <strong>{r.points}</strong>, sortValue: (r) => r.points },
  {
    id: 'xgd',
    header: 'xGD',
    title: 'Expected goal difference',
    align: 'right',
    cell: (r) => {
      const xgd = r.xgFor - r.xgAgainst
      return (
        <span className="inline-flex items-center justify-end gap-1.5">
          <span aria-hidden className="inline-block size-2.5" style={{ background: rampVar(xgd, 10) }} />
          {fmtSigned(xgd)}
        </span>
      )
    },
    sortValue: (r) => r.xgFor - r.xgAgainst,
    hideBelow: 'md',
  },
  { id: 'form', header: 'Last five', cell: (r) => <FormStrip results={r.results.slice(-5)} size="sm" />, hideBelow: 'lg' },
]

const statColumns: Column<Team>[] = [
  {
    id: 'club',
    header: 'Club',
    cell: (t) => (
      <Link to={paths.team(t.name)} viewTransition className="font-semibold hover:text-red hover:underline">
        {clubBySlug(t.name).name}
      </Link>
    ),
    sortValue: (t) => clubBySlug(t.name).name,
    descFirst: false,
  },
  { id: 'age', header: 'Age', title: 'Average age', align: 'right', cell: (t) => fmtDec(t.age), sortValue: (t) => t.age, descFirst: false },
  { id: 'gls', header: 'Gls', title: 'Goals', align: 'right', cell: (t) => <strong>{t.gls}</strong>, sortValue: (t) => t.gls },
  { id: 'xg', header: 'xG', title: 'Expected goals', align: 'right', cell: (t) => <span className="text-ink-2">{fmtDec(t.xg)}</span>, sortValue: (t) => t.xg },
  { id: 'npxg', header: 'npxG', title: 'Non-penalty expected goals', align: 'right', cell: (t) => fmtDec(t.npxg), sortValue: (t) => t.npxg, hideBelow: 'md' },
  { id: 'ast', header: 'Ast', title: 'Assists', align: 'right', cell: (t) => <strong>{t.ast}</strong>, sortValue: (t) => t.ast },
  { id: 'xag', header: 'xAG', title: 'Expected assisted goals', align: 'right', cell: (t) => <span className="text-ink-2">{fmtDec(t.xag)}</span>, sortValue: (t) => t.xag, hideBelow: 'sm' },
  { id: 'pk', header: 'PK', title: 'Penalties scored', align: 'right', cell: (t) => t.pk, sortValue: (t) => t.pk, hideBelow: 'md' },
  { id: 'prgp', header: 'PrgP', title: 'Progressive passes', align: 'right', cell: (t) => t.prgp, sortValue: (t) => t.prgp, hideBelow: 'lg' },
  { id: 'prgc', header: 'PrgC', title: 'Progressive carries', align: 'right', cell: (t) => t.prgc, sortValue: (t) => t.prgc, hideBelow: 'lg' },
  { id: 'crdy', header: 'Yel', title: 'Yellow cards', align: 'right', cell: (t) => t.crdy, sortValue: (t) => t.crdy, hideBelow: 'sm' },
  { id: 'crdr', header: 'Red', title: 'Red cards', align: 'right', cell: (t) => t.crdr, sortValue: (t) => t.crdr, hideBelow: 'sm' },
]

export default function TeamsPage() {
  const matches = useMatches()
  const teams = useTeams()
  const standings = useMemo(() => computeStandings(matches.data ?? []), [matches.data])
  const champion = standings[0]

  return (
    <>
      <PageHead
        title="The final table"
        deck={
          champion ? (
            <p>
              {champion.club.name} won the title with {champion.points} points. The table is worked out from all 380 results,
              with Everton’s eight-point and Nottingham Forest’s four-point deductions applied.
            </p>
          ) : (
            <p>Worked out from all 380 results of the 2023/24 season.</p>
          )
        }
      />
      <WhenReady queries={[matches]} what="the table">
        {() => (
          <DataTable
            rows={standings}
            columns={tableColumns}
            rowKey={(r) => r.club.slug}
            caption="2023/24 Premier League final table"
            defaultSort={{ id: 'pos', desc: false }}
            rowClassName={(r) => (r.position === 4 || r.position === 17 ? '!border-b-2 !border-rule' : '')}
            animate
          />
        )}
      </WhenReady>
      <p className="agate mt-3 text-sm text-ink-2">
        Heavy rules mark the Champions League places (top four) and relegation (bottom three). xGD is expected goals for
        minus against: the ramp runs red for clubs that created more than they allowed.
      </p>

      <Section id="team-stats" title="Club numbers" deck="Season totals for every squad. Sort any column.">
        <WhenReady queries={[teams]} what="the club stats">
          {() => (
            <DataTable
              rows={teams.data ?? []}
              columns={statColumns}
              rowKey={(t) => t.name}
              caption="2023/24 club statistics"
              defaultSort={{ id: 'gls', desc: true }}
            />
          )}
        </WhenReady>
      </Section>
    </>
  )
}
