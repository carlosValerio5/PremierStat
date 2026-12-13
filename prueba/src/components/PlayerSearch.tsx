import { useId, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import type { Player } from '@/api/types'
import { usePlayers } from '@/api/queries'
import { clubBySlug } from '@/lib/clubs'
import { primaryPosition, searchPlayers } from '@/lib/players'

interface PlayerSearchProps {
  label: string
  placeholder?: string
  onSelect: (player: Player) => void
  /** Keep the chosen name in the box (compare pickers) instead of clearing it */
  keepSelection?: boolean
  defaultValue?: string
}

/** Accessible combobox over the cached player list: instant, no request per keystroke. */
export default function PlayerSearch({ label, placeholder, onSelect, keepSelection, defaultValue = '' }: PlayerSearchProps) {
  const id = useId()
  const listId = `${id}-list`
  const { data: players = [], isPending, isError } = usePlayers()
  const [query, setQuery] = useState(defaultValue)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const results = useMemo(() => searchPlayers(players, query), [players, query])
  const showList = open && query.trim().length > 0

  const choose = (player: Player) => {
    onSelect(player)
    setQuery(keepSelection ? player.name : '')
    setOpen(false)
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActive((i) => Math.min(i + 1, results.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (event.key === 'Enter') {
      const player = results[active]
      if (showList && player) {
        event.preventDefault()
        choose(player)
      }
    } else if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className="flex items-center gap-2 border-b-2 border-rule bg-transparent focus-within:border-red">
        <Search aria-hidden className="size-5 shrink-0 text-ink-2" strokeWidth={2.25} />
        <input
          id={id}
          type="search"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && results[active] ? `${id}-opt-${active}` : undefined}
          placeholder={placeholder}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setActive(0)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          className="w-full bg-transparent py-2 font-serif text-lg outline-none [&::-webkit-search-cancel-button]:hidden"
        />
      </div>

      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label={`${label} results`}
          className="absolute inset-x-0 top-full z-40 mt-1 max-h-[22rem] overflow-y-auto border-2 border-rule bg-paper shadow-[0_10px_24px_-12px_rgb(0_0_0/0.45)]"
        >
          {isPending && <li className="agate px-3 py-2 text-ink-2">Loading the squad lists…</li>}
          {isError && <li className="agate px-3 py-2 text-red">Player list unavailable right now.</li>}
          {!isPending && !isError && results.length === 0 && (
            <li className="agate px-3 py-2 text-ink-2">No 2023/24 player matches “{query.trim()}”.</li>
          )}
          {results.map((player, index) => (
            <li
              key={player.name}
              id={`${id}-opt-${index}`}
              role="option"
              aria-selected={index === active}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActive(index)}
              onClick={() => choose(player)}
              className={`agate flex cursor-pointer items-baseline justify-between gap-3 border-b border-hair px-3 py-2 last:border-b-0 ${
                index === active ? 'bg-ink text-paper' : ''
              }`}
            >
              <span className="font-semibold">{player.name}</span>
              <span className={`text-xs uppercase tracking-wide ${index === active ? 'text-paper' : 'text-ink-2'}`}>
                {clubBySlug(player.team).code} · {primaryPosition(player.pos)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
