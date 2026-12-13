import type { CSSProperties, ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { PlayerComparison, TeamComparison } from '@/api/types'
import { usePlayers, useTeamComparison, useTeams } from '@/api/queries'
import PlayerSearch from '@/components/PlayerSearch'
import { PageHead } from '@/components/page'
import { EmptyNotice, ErrorNotice, Proof } from '@/components/states'
import { clubBySlug, clubsIn, isKnownClub } from '@/lib/clubs'
import { fmtDec, nationCode, surname } from '@/lib/format'
import { positionLabel, suggestedPairs, toComparison } from '@/lib/players'
import { paths } from '@/lib/routes'
import { useSeason } from '@/lib/season'

interface Stat<T> {
  label: string
  /** null when the season has no such stat (FPL seasons: npxG, penalties, progressive actions) */
  get: (row: T) => number | null
  digits?: number
  /** Cards and similar: the smaller number wins */
  lowerIsBetter?: boolean
  /** Age and similar: no winner */
  neutral?: boolean
}

interface StatGroup<T> {
  title: string
  stats: Stat<T>[]
}

const PLAYER_GROUPS: StatGroup<PlayerComparison>[] = [
  {
    title: 'Output',
    stats: [
      { label: 'Goals', get: (p) => p.gls, digits: 0 },
      { label: 'Assists', get: (p) => p.ast, digits: 0 },
      { label: 'Expected goals', get: (p) => p.xg },
      { label: 'Non-penalty xG', get: (p) => p.npxg },
      { label: 'Expected assists', get: (p) => p.xag },
    ],
  },
  {
    title: 'Per 90 minutes',
    stats: [
      { label: 'Goals', get: (p) => p.glsPerNinety, digits: 2 },
      { label: 'Assists', get: (p) => p.astPerNinety, digits: 2 },
      { label: 'Expected goals', get: (p) => p.xgPerNinety, digits: 2 },
      { label: 'Non-penalty xG', get: (p) => p.npxgPerNinety, digits: 2 },
      { label: 'Expected assists', get: (p) => p.xagPerNinety, digits: 2 },
    ],
  },
  {
    title: 'Moving the ball',
    stats: [
      { label: 'Progressive passes', get: (p) => p.progressivePasses, digits: 0 },
      { label: 'Progressive carries', get: (p) => p.progressiveCarries, digits: 0 },
      { label: 'Prog. passes per 90', get: (p) => p.progressivePassesPerNinety },
      { label: 'Prog. carries per 90', get: (p) => p.progressiveCarriesPerNinety },
    ],
  },
  {
    title: 'Finishing',
    stats: [
      { label: 'Goals per xG', get: (p) => p.goalEfficiency, digits: 2 },
      { label: 'Assists per xAG', get: (p) => p.assistEfficiency, digits: 2 },
    ],
  },
]

const TEAM_GROUPS: StatGroup<TeamComparison>[] = [
  {
    title: 'Output',
    stats: [
      { label: 'Goals', get: (t) => t.goals, digits: 0 },
      { label: 'Assists', get: (t) => t.assists, digits: 0 },
      { label: 'Penalties scored', get: (t) => t.penaltyKicks, digits: 0 },
      { label: 'Expected goals', get: (t) => t.expectedGoals },
      { label: 'Non-penalty xG', get: (t) => t.nonPenaltyXG },
      { label: 'Expected assists', get: (t) => t.expectedAssistedGls },
    ],
  },
  {
    title: 'Per 90 minutes',
    stats: [
      { label: 'Goals', get: (t) => t.glsPerNinety, digits: 2 },
      { label: 'Assists', get: (t) => t.assistsPerNinety, digits: 2 },
      { label: 'Expected goals', get: (t) => t.xGPerNinety, digits: 2 },
      { label: 'Non-penalty xG', get: (t) => t.npxgPerNinety, digits: 2 },
      { label: 'Expected assists', get: (t) => t.xagPerNinety, digits: 2 },
    ],
  },
  {
    title: 'Moving the ball',
    stats: [
      { label: 'Progressive passes', get: (t) => t.progressivePasses, digits: 0 },
      { label: 'Progressive carries', get: (t) => t.progressiveCarries, digits: 0 },
    ],
  },
  {
    title: 'Finishing',
    stats: [
      { label: 'Goals per xG', get: (t) => t.efficiencyGls, digits: 2 },
      { label: 'Assists per xAG', get: (t) => t.efficiencyAst, digits: 2 },
    ],
  },
  {
    title: 'Discipline',
    stats: [
      { label: 'Yellow cards', get: (t) => t.cardYellow, digits: 0, lowerIsBetter: true },
      { label: 'Red cards', get: (t) => t.cardRed, digits: 0, lowerIsBetter: true },
      { label: 'Average age', get: (t) => t.age, neutral: true },
    ],
  },
]

type Mode = 'players' | 'teams'

export default function ComparePage() {
  const [params, setParams] = useSearchParams()
  const mode: Mode = params.get('mode') === 'teams' ? 'teams' : 'players'

  const set = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { replace: true, preventScrollReset: true })
  }

  return (
    <>
      <PageHead
        title="Head to head"
        deck={<p>Two names, every number side by side. The better figure on each line is printed in red. Share the page and the comparison travels with the link.</p>}
        aside={
          <div className="flex" role="group" aria-label="Compare">
            {(['players', 'teams'] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => set({ mode: m === 'teams' ? 'teams' : null })}
                className={`font-display border-2 border-ink px-5 pt-2 pb-1.5 text-2xl first:border-r-0 ${
                  mode === m ? 'bg-ink text-paper' : 'hover:bg-paper-2'
                }`}
              >
                {m === 'players' ? 'Players' : 'Clubs'}
              </button>
            ))}
          </div>
        }
      />
      {mode === 'players' ? <PlayerCompare params={params} set={set} /> : <TeamCompare params={params} set={set} />}
    </>
  )
}

type Setter = (changes: Record<string, string | null>) => void

function PlayerCompare({ params, set }: { params: URLSearchParams; set: Setter }) {
  const p1 = params.get('p1')
  const p2 = params.get('p2')
  const players = usePlayers()
  const { label, season } = useSeason()
  const suggestions = suggestedPairs(season?.code, players.data)
  const a = players.data?.find((p) => p.name === p1)
  const b = players.data?.find((p) => p.name === p2)
  const rows: [PlayerComparison, PlayerComparison] | null = a && b ? [toComparison(a), toComparison(b)] : null

  return (
    <>
      <Pickers
        left={
          <PlayerSearch key={`a-${p1}`} label="First player" placeholder="First player" keepSelection defaultValue={p1 ?? ''} onSelect={(p) => set({ p1: p.name })} />
        }
        right={
          <PlayerSearch key={`b-${p2}`} label="Second player" placeholder="Second player" keepSelection defaultValue={p2 ?? ''} onSelect={(p) => set({ p2: p.name })} />
        }
      />
      {!p1 || !p2 ? (
        <div className="mt-10">
          <EmptyNotice title="Pick two players">
            <p>Or start with an argument people are already having:</p>
            <ul className="mt-4 flex flex-wrap gap-3 font-sans">
              {suggestions.map(([a, b]) => (
                <li key={a}>
                  <Link to={paths.comparePlayers(a, b)} className="font-display block border-2 border-ink px-4 pt-2 pb-1.5 text-2xl text-ink hover:bg-ink hover:text-paper">
                    {surname(a)} <span className="text-red">v</span> {surname(b)}
                  </Link>
                </li>
              ))}
            </ul>
          </EmptyNotice>
        </div>
      ) : p1 === p2 ? (
        <div className="mt-10">
          <EmptyNotice title="Same player twice">Choose someone else for the second slot.</EmptyNotice>
        </div>
      ) : players.isError ? (
        <div className="mt-10">
          <ErrorNotice error={players.error} what="the players" onRetry={() => void players.refetch()} />
        </div>
      ) : !players.data ? (
        <Proof lines={12} className="mt-10" />
      ) : !rows ? (
        <div className="mt-10">
          <EmptyNotice title="Couldn’t find both">
            {!a ? `“${p1}”` : `“${p2}”`} isn’t in the {label} data. Pick the players from the search lists.
          </EmptyNotice>
        </div>
      ) : (
        <HeadToHead
          names={[rows[0].playerName, rows[1].playerName]}
          hrefs={[paths.player(rows[0].playerName), paths.player(rows[1].playerName)]}
          profiles={
            rows.map((p) =>
              [positionLabel(p.position), clubBySlug(p.teamName).name, p.nation && nationCode(p.nation), p.age, `${p.matchesPlayed} apps`]
                .filter((part) => part !== null && part !== '')
                .join(' · '),
            ) as [string, string]
          }
          rows={rows}
          groups={PLAYER_GROUPS}
        />
      )}
    </>
  )
}

function ClubSelect({ label, value, onChange }: { label: string; value: string; onChange: (slug: string) => void }) {
  const teams = useTeams()
  const clubs = clubsIn((teams.data ?? []).map((t) => t.name))
  return (
    <label className="agate flex items-center gap-2">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full border-b-2 border-rule bg-paper py-2 font-serif text-lg outline-none focus:border-red">
        <option value="">{label}</option>
        {clubs.map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.name}
          </option>
        ))}
      </select>
    </label>
  )
}

function TeamCompare({ params, set }: { params: URLSearchParams; set: Setter }) {
  const t1 = params.get('t1')
  const t2 = params.get('t2')
  const valid1 = t1 && isKnownClub(t1) ? t1 : null
  const valid2 = t2 && isKnownClub(t2) ? t2 : null
  const comparison = useTeamComparison(valid1, valid2)

  return (
    <>
      <Pickers
        left={<ClubSelect label="First club" value={valid1 ?? ''} onChange={(slug) => set({ t1: slug })} />}
        right={<ClubSelect label="Second club" value={valid2 ?? ''} onChange={(slug) => set({ t2: slug })} />}
      />
      {!valid1 || !valid2 ? (
        <div className="mt-10">
          <EmptyNotice title="Pick two clubs">Choose both clubs above to see their seasons side by side.</EmptyNotice>
        </div>
      ) : valid1 === valid2 ? (
        <div className="mt-10">
          <EmptyNotice title="Same club twice">Choose a different second club.</EmptyNotice>
        </div>
      ) : comparison.isError ? (
        <div className="mt-10">
          <ErrorNotice error={comparison.error} what="the comparison" onRetry={() => void comparison.refetch()} />
        </div>
      ) : !comparison.data ? (
        <Proof lines={12} className="mt-10" />
      ) : (
        <HeadToHead
          names={[clubBySlug(valid1).name, clubBySlug(valid2).name]}
          hrefs={[paths.team(valid1), paths.team(valid2)]}
          rows={[comparison.data[0]!, comparison.data[1]!]}
          groups={TEAM_GROUPS}
        />
      )}
    </>
  )
}

function Pickers({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <div className="grid items-end gap-4 border-y-2 border-rule py-4 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
      {left}
      <span aria-hidden className="font-display hidden text-4xl text-red md:block">
        v
      </span>
      {right}
    </div>
  )
}

function HeadToHead<T>({
  names,
  hrefs,
  profiles,
  rows,
  groups,
}: {
  names: [string, string]
  hrefs: [string, string]
  profiles?: [string, string]
  rows: [T, T]
  groups: StatGroup<T>[]
}) {
  let index = 0
  return (
    <article className="mt-8" aria-label={`${names[0]} against ${names[1]}`}>
      <header className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-4">
        {[0, 1].map((side) => (
          <div key={side} className={`min-w-0 ${side === 1 ? 'order-3 text-right' : ''}`}>
            <h2 className="font-display text-[clamp(2.5rem,6vw,5rem)] break-words">
              <Link to={hrefs[side]!} className="hover:text-red">
                {names[side]}
              </Link>
            </h2>
            {profiles && <p className="agate mt-1 text-sm text-ink-2">{profiles[side]}</p>}
          </div>
        ))}
        <span className="font-display order-2 text-5xl text-red">v</span>
      </header>

      {groups
        .map((group) => ({
          ...group,
          // Leave out lines the season has no data for, and groups left empty
          stats: group.stats.filter((stat) => stat.get(rows[0]) !== null && stat.get(rows[1]) !== null),
        }))
        .filter((group) => group.stats.length > 0)
        .map((group) => (
        <section key={group.title} className="mt-8">
          <h3 className="agate border-b-2 border-rule pb-1 text-center text-xs font-bold uppercase tracking-[0.08em]">{group.title}</h3>
          <ol>
            {group.stats.map((stat) => {
              const a = stat.get(rows[0]) ?? 0
              const b = stat.get(rows[1]) ?? 0
              const max = Math.max(Math.abs(a), Math.abs(b)) || 1
              const winner = stat.neutral || a === b ? 0 : (a > b) !== Boolean(stat.lowerIsBetter) ? 1 : 2
              const digits = stat.digits ?? 1
              const i = index++
              const value = (v: number, side: 1 | 2) => (
                <span className={`text-lg ${winner === side ? 'font-bold text-red' : ''}`}>{fmtDec(v, digits)}</span>
              )
              return (
                <li
                  key={stat.label}
                  className="agate grid grid-cols-[minmax(0,1fr)_minmax(7rem,11rem)_minmax(0,1fr)] items-center gap-3 border-b border-hair py-1.5"
                >
                  <div className="flex items-center justify-end gap-3">
                    {value(a, 1)}
                    <div className="h-3 w-full max-w-64" aria-hidden>
                      <div
                        className="animate-ink-rev ml-auto h-full"
                        style={{ width: `${(Math.abs(a) / max) * 100}%`, background: winner === 1 ? 'var(--red)' : 'var(--ink)', '--i': i } as CSSProperties}
                      />
                    </div>
                  </div>
                  <p className="text-center text-sm font-semibold">{stat.label}</p>
                  <div className="flex items-center gap-3">
                    <div className="h-3 w-full max-w-64" aria-hidden>
                      <div
                        className="animate-ink h-full"
                        style={{ width: `${(Math.abs(b) / max) * 100}%`, background: winner === 2 ? 'var(--red)' : 'var(--ink)', '--i': i } as CSSProperties}
                      />
                    </div>
                    {value(b, 2)}
                  </div>
                </li>
              )
            })}
          </ol>
        </section>
      ))}
    </article>
  )
}
