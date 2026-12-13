import { useState } from 'react'
import { flushSync } from 'react-dom'
import { Moon, Sun } from 'lucide-react'

type Edition = 'final' | 'night'

function currentEdition(): Edition {
  const stored = document.documentElement.dataset.theme
  if (stored === 'final' || stored === 'night') return stored
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'final'
}

/** Switches between the pink "final" edition and the black "night" edition. */
export default function ThemeToggle() {
  const [edition, setEdition] = useState<Edition>(currentEdition)
  const next: Edition = edition === 'final' ? 'night' : 'final'

  const apply = () => {
    document.documentElement.dataset.theme = next
    try {
      window.localStorage.setItem('ps:theme', next)
    } catch {
      /* private mode: the choice lasts for this visit only */
    }
    flushSync(() => setEdition(next))
  }

  return (
    <button
      type="button"
      onClick={() => (document.startViewTransition ? document.startViewTransition(apply) : apply())}
      className="flex shrink-0 items-center gap-1.5 whitespace-nowrap uppercase tracking-[0.06em] hover:text-ink"
      aria-label={`Switch to the ${next === 'night' ? 'night' : 'pink'} edition`}
    >
      {next === 'night' ? <Moon aria-hidden className="size-4" /> : <Sun aria-hidden className="size-4" />}
      {next === 'night' ? 'Night' : 'Pink'}
      <span className="hidden sm:inline">edition</span>
    </button>
  )
}
