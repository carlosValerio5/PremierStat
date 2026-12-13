import { useMemo } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import type { Player } from '@/api/types'
import { usePlayers } from '@/api/queries'
import { ActualExpectedKey, FactList, PageHead, Section, Stamp } from '@/components/page'
import { BarRows, DivergingRows } from '@/components/charts'
import PlayerSearch from '@/components/PlayerSearch'
import { EmptyNotice, WhenReady } from '@/components/states'
import { clubBySlug } from '@/lib/clubs'
import { fmtDec, fmtInt, fmtSigned, nationCode, ordinal, plural, surname } from '@/lib/format'
import {
  classifyPlayer,
  per90,
  percentileRank,
  POSITION_NAMES,
  positionLabel,
  primaryPosition,
} from '@/lib/players'
import { paths } from '@/lib/routes'
import { useSeason } from '@/lib/season'

/** Minutes needed to count in percentile comparisons (ten full matches). */
const PEER_MINUTES = 900

interface Metric {
  id: string
  label: string
  get: (p: Player) => number
  digits: number
  /** FBref seasons have progressive actions; FPL seasons have the creativity index instead */
  only?: 'full' | 'fpl'
}

const PER90_METRICS: Metric[] = [
  { id: 'gls', label: 'Goals', get: (p) => per90(p.gls, p.ninetys), digits: 2 },
  { id: 'xg', label: 'Expected goals', get: (p) => per90(p.xg, p.ninetys), digits: 2 },
  { id: 'ast', label: 'Assists', get: (p) => per90(p.ast, p.ninetys), digits: 2 },
  { id: 'xag', label: 'Expected assists', get: (p) => per90(p.xag, p.ninetys), digits: 2 },
  { id: 'prgp', label: 'Progressive passes', get: (p) => per90(p.prgp ?? 0, p.ninetys), digits: 1, only: 'full' },
  { id: 'prgc', label: 'Progressive carries', get: (p) => per90(p.prgc ?? 0, p.ninetys), digits: 1, only: 'full' },
  { id: 'creativity', label: 'FPL creativity', get: (p) => per90(p.creativity ?? 0, p.ninetys), digits: 1, only: 'fpl' },
]

export default function PlayerPage() {
  const { name = '' } = useParams()
  const players = usePlayers()
  const { label } = useSeason()
  return (
    <WhenReady queries={[players]} what="this player">
      {() => {
        const player = players.data?.find((p) => p.name === name)
        return player ? (
          <PlayerStory player={player} all={players.data ?? []} />
        ) : (
          <div className="pt-8">
            <EmptyNotice title={`No “${name}” in ${label}`}>
              <p>That name isn’t in this season’s squads. Search for the player instead:</p>
              <div className="mt-4 max-w-sm font-sans">
                <SearchToPlayer />
              </div>
            </EmptyNotice>
          </div>
        )
      }}
    </WhenReady>
  )
}

function SearchToPlayer() {
  const navigate = useNavigate()
  return <PlayerSearch label="Search players" placeholder="Player name" onSelect={(p) => navigate(paths.player(p.name))} />
}

function PlayerStory({ player, all }: { player: Player; all: Player[] }) {
  const navigate = useNavigate()
  const club = clubBySlug(player.team)
  const position = primaryPosition(player.pos)
  const verdict = classifyPlayer(player)
  const { label, fullStats, isLive } = useSeason()
  const metrics = PER90_METRICS.filter((m) => !m.only || (m.only === 'full') === fullStats)

  const peers = useMemo(
    () => all.filter((p) => primaryPosition(p.pos) === position && p.min >= PEER_MINUTES),
    [all, position],
  )
  const teammates = useMemo(
    () => all.filter((p) => p.team === player.team && p.name !== player.name).sort((a, b) => b.min - a.min).slice(0, 8),
    [all, player],
  )

  const percentileRows = metrics.map((metric) => {
    const value = metric.get(player)
    const pct = percentileRank(peers.map(metric.get), value)
    return {
      key: metric.id,
      label: `${metric.label} per 90`,
      value: pct - 50,
      display: (
        <>
          {fmtDec(value, metric.digits)}
          <span className="ml-1.5 font-normal text-ink-2">{ordinal(Math.round(pct))}</span>
        </>
      ),
      description: `${fmtDec(value, metric.digits)} per 90 minutes, better than ${Math.round(pct)}% of ${POSITION_NAMES[position].many}`,
    }
  })

  const zRows = [
    { key: 'zGoals', label: 'Goals', value: player.zGoals },
    { key: 'zXg', label: 'Expected goals', value: player.zXg },
    { key: 'zAssists', label: 'Assists', value: player.zAssists },
    { key: 'zXag', label: 'Expected assists', value: player.zXag },
    player.zProgressivePasses !== null
      ? { key: 'zProg', label: 'Progressive passes', value: player.zProgressivePasses }
      : { key: 'zCreativity', label: 'FPL creativity', value: player.zCreativity },
  ]
    .filter((row): row is { key: string; label: string; value: number } => row.value !== null)
    .map((row) => ({
    ...row,
    display: fmtSigned(row.value),
    description: `${fmtSigned(row.value)} standard deviations from the league average`,
  }))

  return (
    <>
      <PageHead
        title={player.name}
        deck={
          <p>
            {positionLabel(player.pos)} for{' '}
            <Link to={paths.team(club.slug)} className="font-semibold underline decoration-1 hover:text-red">
              {club.name}
            </Link>
            {player.age !== null && `, aged ${player.age}`}
            {player.nation && `, ${nationCode(player.nation)}`}. {plural(player.mp, 'appearance')} and{' '}
            {fmtInt(player.min)} minutes in {label}
            {isLive && ' so far'}.
          </p>
        }
        aside={
          <div className="max-w-xs">
            <Stamp>{verdict.verdict}</Stamp>
            <p className="mt-3 font-serif text-base leading-snug text-ink-2">{verdict.reason}</p>
          </div>
        }
      />

      <dl className="mb-10 grid grid-cols-2 gap-x-6 gap-y-4 border-y-2 border-rule py-4 sm:grid-cols-4">
        {[
          { label: 'Goals', value: String(player.gls), expected: false },
          { label: 'Expected goals', value: player.xg.toFixed(1), expected: true },
          { label: 'Assists', value: String(player.ast), expected: false },
          { label: 'Expected assists', value: player.xag.toFixed(1), expected: true },
        ].map((figure) => (
          <div key={figure.label} className="flex flex-col-reverse">
            <dt className="agate mt-1 text-xs font-bold uppercase tracking-[0.06em] text-ink-2">{figure.label}</dt>
            <dd className={`font-display text-[clamp(3.5rem,7vw,5.5rem)] ${figure.expected ? 'outline-type' : ''}`}>
              {figure.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-x-10 gap-y-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          <Section
            id="expectation"
            title="Against expectation"
            deck="Solid bars are what happened; outlines are what the chances were worth."
          >
            <ActualExpectedKey actual="Actual" expected="Expected" />
            <div className="mt-3">
              <BarRows
                labelWidth="10rem"
                rows={[
                  { key: 'gls', label: 'Goals', actual: player.gls, expected: player.xg, description: `${player.gls} goals from ${player.xg.toFixed(1)} xG` },
                  ...(player.pk !== null && player.npxg !== null
                    ? [
                        {
                          key: 'npg',
                          label: 'Non-penalty goals',
                          actual: player.gls - player.pk,
                          expected: player.npxg,
                          description: `${player.gls - player.pk} non-penalty goals from ${player.npxg.toFixed(1)} npxG`,
                        },
                      ]
                    : []),
                  { key: 'ast', label: 'Assists', actual: player.ast, expected: player.xag, description: `${player.ast} assists from ${player.xag.toFixed(1)} xAG` },
                ]}
              />
            </div>
          </Section>

          {position !== 'GK' && (
            <Section
              id="peers"
              title={`Against other ${POSITION_NAMES[position].many}`}
              deck={
                <>
                  Per-90 output ranked against the {peers.length} {POSITION_NAMES[position].many} who played at least{' '}
                  {fmtInt(PEER_MINUTES)} minutes. Right of centre is better than the typical{' '}
                  {POSITION_NAMES[position].one.toLowerCase()}.
                  {player.min < PEER_MINUTES && ` With ${fmtInt(player.min)} minutes, read these with care.`}
                </>
              }
            >
              <DivergingRows
                rows={percentileRows}
                step={12.5}
                domain={50}
                labelWidth="12rem"
                underLabel="Below median"
                overLabel="Above median"
              />
            </Section>
          )}

          <Section
            id="league"
            title="Against the whole league"
            deck="Z-scores from the PremierStat pipeline: how many standard deviations from the average Premier League player. Zero is average; beyond +2 is exceptional."
          >
            <DivergingRows rows={zRows} step={1} domain={4} labelWidth="12rem" underLabel="Below average" overLabel="Above average" />
          </Section>
        </div>

        <aside className="min-w-0 lg:border-l lg:border-hair lg:pl-8">
          <h2 className="font-display text-3xl">Season line</h2>
          <FactList
            className="mt-2 border-t border-rule"
            facts={[
              { label: 'Appearances', value: player.mp, note: `${player.starts} starts` },
              { label: 'Minutes', value: fmtInt(player.min) },
              { label: 'Goals', value: player.gls, note: player.pk ? `${player.pk} pen.` : undefined },
              { label: 'Expected goals', value: fmtDec(player.xg) },
              ...(player.npxg !== null ? [{ label: 'Non-penalty xG', value: fmtDec(player.npxg) }] : []),
              { label: 'Assists', value: player.ast },
              { label: 'Expected assists', value: fmtDec(player.xag) },
              ...(player.prgp !== null ? [{ label: 'Progressive passes', value: player.prgp }] : []),
              ...(player.prgc !== null ? [{ label: 'Progressive carries', value: player.prgc }] : []),
              ...(player.creativity !== null ? [{ label: 'FPL creativity', value: fmtDec(player.creativity) }] : []),
              { label: 'Yellow cards', value: player.crdy },
              { label: 'Red cards', value: player.crdr },
            ]}
          />

          <h2 className="font-display mt-10 text-3xl">Compare {surname(player.name)}</h2>
          <p className="mt-1 font-serif text-ink-2">Pick a second player to put side by side.</p>
          <div className="mt-3">
            <PlayerSearch
              label={`Compare ${player.name} with`}
              placeholder="Second player"
              onSelect={(other) => navigate(paths.comparePlayers(player.name, other.name), { viewTransition: true })}
            />
          </div>

          {teammates.length > 0 && (
            <>
              <h2 className="font-display mt-10 text-3xl">{club.short} teammates</h2>
              <ul className="agate mt-2 border-t border-rule">
                {teammates.map((mate) => (
                  <li key={mate.name} className="flex items-baseline justify-between gap-3 border-b border-hair py-1.5">
                    <Link to={paths.player(mate.name)} viewTransition className="truncate font-semibold hover:text-red hover:underline">
                      {mate.name}
                    </Link>
                    <span className="shrink-0 text-sm text-ink-2">
                      {primaryPosition(mate.pos)} · {fmtInt(mate.min)}′
                    </span>
                  </li>
                ))}
              </ul>
              <Link
                to={paths.team(club.slug)}
                className="agate mt-2 inline-block text-sm font-semibold uppercase tracking-[0.06em] hover:text-red"
              >
                Full {club.short} squad<ArrowRight aria-hidden className="ml-1 inline size-3.5 align-[-0.1em]" strokeWidth={2.5} />
              </Link>
            </>
          )}
        </aside>
      </div>
    </>
  )
}
