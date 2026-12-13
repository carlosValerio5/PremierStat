import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { Player } from '@/api/types'
import { usePlayers } from '@/api/queries'
import DataTable, { type Column, type SortState } from '@/components/DataTable'
import { PageHead } from '@/components/page'
import { rampVar } from '@/lib/ramp'
import { EmptyNotice, WhenReady } from '@/components/states'
import { clubBySlug, clubsIn } from '@/lib/clubs'
import { fmtDec, fmtInt, fmtSigned, nationCode } from '@/lib/format'
import { playsPosition, POSITION_NAMES, POSITIONS, searchKey, xgDelta, type Position } from '@/lib/players'
import { paths } from '@/lib/routes'
import { useSeason } from '@/lib/season'

const PAGE_SIZE = 40
/** Columns only FBref seasons have data for */
const FULL_STATS_ONLY = new Set(['prgp', 'prgc'])

const columns: Column<Player>[] = [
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
  {
    id: 'club',
    header: 'Club',
    cell: (p) => <abbr title={clubBySlug(p.team).name} className="no-underline">{clubBySlug(p.team).code}</abbr>,
    sortValue: (p) => clubBySlug(p.team).name,
    descFirst: false,
  },
  { id: 'pos', header: 'Pos', title: 'Position', cell: (p) => p.pos.replace(',', '/'), sortValue: (p) => p.pos, descFirst: false },
  { id: 'nation', header: 'Nat', title: 'Nation', cell: (p) => nationCode(p.nation), sortValue: (p) => nationCode(p.nation), descFirst: false, hideBelow: 'lg' },
  { id: 'age', header: 'Age', align: 'right', cell: (p) => p.age, sortValue: (p) => p.age, descFirst: false, hideBelow: 'md' },
  { id: 'mp', header: 'MP', title: 'Matches played', align: 'right', cell: (p) => p.mp, sortValue: (p) => p.mp, hideBelow: 'sm' },
  { id: 'min', header: 'Min', title: 'Minutes', align: 'right', cell: (p) => fmtInt(p.min), sortValue: (p) => p.min, hideBelow: 'md' },
  { id: 'gls', header: 'Gls', title: 'Goals', align: 'right', cell: (p) => <strong>{p.gls}</strong>, sortValue: (p) => p.gls },
  { id: 'xg', header: 'xG', title: 'Expected goals', align: 'right', cell: (p) => <span className="text-ink-2">{fmtDec(p.xg)}</span>, sortValue: (p) => p.xg },
  {
    id: 'delta',
    header: '±xG',
    title: 'Goals minus expected goals',
    align: 'right',
    cell: (p) => <DeltaCell value={xgDelta(p)} />,
    sortValue: (p) => xgDelta(p),
    hideBelow: 'sm',
  },
  { id: 'ast', header: 'Ast', title: 'Assists', align: 'right', cell: (p) => <strong>{p.ast}</strong>, sortValue: (p) => p.ast },
  { id: 'xag', header: 'xAG', title: 'Expected assisted goals', align: 'right', cell: (p) => <span className="text-ink-2">{fmtDec(p.xag)}</span>, sortValue: (p) => p.xag, hideBelow: 'sm' },
  { id: 'prgp', header: 'PrgP', title: 'Progressive passes', align: 'right', cell: (p) => p.prgp, sortValue: (p) => p.prgp, hideBelow: 'lg' },
  { id: 'prgc', header: 'PrgC', title: 'Progressive carries', align: 'right', cell: (p) => p.prgc, sortValue: (p) => p.prgc, hideBelow: 'lg' },
]

function DeltaCell({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center justify-end gap-1.5">
      <span aria-hidden className="inline-block size-2.5" style={{ background: rampVar(value, 2) }} />
      {fmtSigned(value)}
    </span>
  )
}

const isPosition = (value: string | null): value is Position => POSITIONS.includes(value as Position)

export default function PlayersPage() {
  const players = usePlayers()
  const { label, isLive } = useSeason()
  return (
    <>
      <PageHead
        title="Every player"
        deck={
          <p>
            All {players.data ? fmtInt(players.data.length) : ''} players who {isLive ? 'have appeared' : 'appeared'} in
            the {label} Premier League. Sort any column, filter by position or club, or open a player for the full story.
          </p>
        }
      />
      <WhenReady queries={[players]} what="the player list">
        {() => <PlayerTable players={players.data ?? []} />}
      </WhenReady>
    </>
  )
}

function PlayerTable({ players }: { players: Player[] }) {
  const [params, setParams] = useSearchParams()
  const { label, fullStats } = useSeason()
  const clubs = useMemo(() => clubsIn(players.map((p) => p.team)), [players])
  const shownColumns = useMemo(() => (fullStats ? columns : columns.filter((c) => !FULL_STATS_ONLY.has(c.id))), [fullStats])
  const query = params.get('q') ?? ''
  const position = isPosition(params.get('pos')) ? (params.get('pos') as Position) : null
  const club = params.get('club') ?? ''
  const page = Number(params.get('page')) || 1
  const sort: SortState = { id: params.get('sort') ?? 'gls', desc: params.get('dir') !== 'asc' }

  const update = (changes: Record<string, string | null>, resetPage = true) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === '') next.delete(key)
      else next.set(key, value)
    }
    if (resetPage) next.delete('page')
    setParams(next, { replace: true, preventScrollReset: true })
  }

  const filtered = useMemo(() => {
    const q = searchKey(query.trim())
    return players.filter(
      (p) =>
        (!q || searchKey(p.name).includes(q)) &&
        (!position || playsPosition(p, position)) &&
        (!club || p.team === club),
    )
  }, [players, query, position, club])

  return (
    <div>
      <form
        role="search"
        aria-label="Filter players"
        className="agate grid gap-4 border-y-2 border-rule py-3 md:grid-cols-[minmax(0,1fr)_auto_auto] md:items-center"
        onSubmit={(event) => event.preventDefault()}
      >
        <label className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-[0.06em]">Name</span>
          <input
            type="search"
            value={query}
            onChange={(event) => update({ q: event.target.value })}
            placeholder="Filter by name"
            className="w-full border-b-2 border-rule bg-transparent py-1 font-serif text-lg outline-none focus:border-red"
          />
        </label>

        <fieldset className="flex flex-wrap items-center gap-1">
          <legend className="sr-only">Position</legend>
          {[null, ...POSITIONS].map((pos) => {
            const active = pos === position
            return (
              <button
                key={pos ?? 'all'}
                type="button"
                aria-pressed={active}
                onClick={() => update({ pos })}
                title={pos ? POSITION_NAMES[pos].one : 'All positions'}
                className={`border-2 border-ink px-2.5 py-0.5 text-sm font-bold uppercase tracking-[0.06em] ${
                  active ? 'bg-ink text-paper' : 'hover:bg-paper-2'
                }`}
              >
                {pos ?? 'All'}
              </button>
            )
          })}
        </fieldset>

        <label className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-[0.06em]">Club</span>
          <select
            value={club}
            onChange={(event) => update({ club: event.target.value })}
            className="border-2 border-ink bg-paper px-2 py-1 font-semibold"
          >
            <option value="">All clubs</option>
            {clubs.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      </form>

      <p className="agate mt-3 mb-2 text-sm text-ink-2" aria-live="polite">
        {filtered.length === players.length
          ? `${fmtInt(players.length)} players`
          : `${fmtInt(filtered.length)} of ${fmtInt(players.length)} players`}
      </p>

      {filtered.length === 0 ? (
        <EmptyNotice title="No one by that name">
          No {label} player matches those filters. Try a surname only, or clear the position and club.
        </EmptyNotice>
      ) : (
        <DataTable
          rows={filtered}
          columns={shownColumns}
          rowKey={(p) => p.name}
          caption={`${label} Premier League players`}
          sort={sort}
          onSortChange={(next) => update({ sort: next.id, dir: next.desc ? null : 'asc' })}
          page={page}
          pageSize={PAGE_SIZE}
          onPageChange={(next) => {
            update({ page: String(next) }, false)
            document.getElementById('main')?.scrollIntoView({ behavior: 'smooth' })
          }}
        />
      )}
    </div>
  )
}
