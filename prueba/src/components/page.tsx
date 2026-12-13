import type { ReactNode } from 'react'

interface PageHeadProps {
  title: ReactNode
  deck?: ReactNode
  /** Right-hand column: a stamp, a fact box, an action */
  aside?: ReactNode
}

/** The top of an inside page: headline set in the display face, standfirst in serif. */
export function PageHead({ title, deck, aside }: PageHeadProps) {
  return (
    <header className="grid gap-6 pt-8 pb-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
      <div className="min-w-0">
        <h1 className="font-display animate-rise text-[clamp(3.25rem,9vw,7.5rem)] break-words">{title}</h1>
        {deck && (
          <div className="mt-4 max-w-[60ch] font-serif text-[1.3rem] leading-snug text-ink [&_strong]:font-semibold">
            {deck}
          </div>
        )}
      </div>
      {aside && <div className="lg:pb-2">{aside}</div>}
    </header>
  )
}

interface SectionProps {
  title: ReactNode
  deck?: ReactNode
  children: ReactNode
  id?: string
  className?: string
  /** Lighter heading for secondary blocks inside a column */
  minor?: boolean
}

/** A story block: halftone rule, condensed headline, optional standfirst. */
export function Section({ title, deck, children, id, className = '', minor }: SectionProps) {
  const headingId = id ? `${id}-title` : undefined
  return (
    <section id={id} aria-labelledby={headingId} className={`mt-12 first:mt-0 ${className}`}>
      <div className="rule-dots" aria-hidden />
      <h2 id={headingId} className={`font-display mt-3 ${minor ? 'text-3xl' : 'text-[clamp(2.25rem,4.5vw,3.5rem)]'}`}>
        {title}
      </h2>
      {deck && <p className="mt-2 max-w-[62ch] font-serif text-lg leading-snug text-ink-2">{deck}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

export interface Fact {
  label: ReactNode
  value: ReactNode
  note?: ReactNode
}

/** A ruled agate fact list with dotted leaders, as in a newspaper's stats box. */
export function FactList({ facts, className = '' }: { facts: Fact[]; className?: string }) {
  return (
    <dl className={`agate ${className}`}>
      {facts.map((fact, index) => (
        <div key={index} className="flex items-baseline gap-2 border-b border-hair py-1.5 last:border-b-0">
          <dt className="shrink-0">{fact.label}</dt>
          <span aria-hidden className="mb-1 flex-1 border-b border-dotted border-ink-2/60" />
          <dd className="shrink-0 text-right font-semibold">
            {fact.value}
            {fact.note && <span className="ml-1.5 font-normal text-ink-2">{fact.note}</span>}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** The red editorial stamp used for verdicts and results. */
export function Stamp({ children, tone = 'red' }: { children: ReactNode; tone?: 'red' | 'ink' }) {
  return (
    <span
      className={`font-display inline-block -rotate-2 border-[3px] px-3 pt-1.5 pb-1 text-3xl ${
        tone === 'red' ? 'border-red text-red' : 'border-ink text-ink'
      }`}
    >
      {children}
    </span>
  )
}

/** Small uppercase legend explaining solid vs outline (actual vs expected). */
export function ActualExpectedKey({ actual, expected }: { actual: string; expected: string }) {
  return (
    <p className="agate flex flex-wrap items-center gap-x-5 gap-y-1 text-xs uppercase tracking-[0.06em] text-ink-2">
      <span className="flex items-center gap-1.5">
        <span aria-hidden className="inline-block h-3 w-5 bg-ink" />
        {actual}
      </span>
      <span className="flex items-center gap-1.5">
        <span aria-hidden className="inline-block h-3 w-5 border-[1.5px] border-ink" />
        {expected}
      </span>
    </p>
  )
}
