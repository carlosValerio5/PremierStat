import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { Outcome } from '@/lib/standings'
import { rampVar } from '@/lib/ramp'

const inkDelay = (i: number) => ({ '--i': i }) as CSSProperties

function RowLabel({ href, children }: { href?: string; children: ReactNode }) {
  return href ? (
    <Link to={href} viewTransition className="truncate font-semibold hover:text-red hover:underline">
      {children}
    </Link>
  ) : (
    <span className="truncate font-semibold">{children}</span>
  )
}

export interface BarRow {
  key: string
  label: ReactNode
  href?: string
  actual: number
  expected?: number
  /** Accessible sentence for the row, e.g. "27 goals from 29.2 xG" */
  description: string
}

/**
 * Actual vs expected: the actual value is a solid bar, the expected value an
 * outline box behind it, so over- and under-performance read at a glance.
 */
export function BarRows({ rows, digits = 1, labelWidth = '11rem' }: { rows: BarRow[]; digits?: number; labelWidth?: string }) {
  const max = Math.max(1, ...rows.flatMap((r) => [r.actual, r.expected ?? 0]))
  return (
    <ol className="agate space-y-2">
      {rows.map((row, i) => (
        <li
          key={row.key}
          className="grid items-center gap-x-3"
          style={{ gridTemplateColumns: `minmax(0, ${labelWidth}) minmax(0, 1fr) 4.5rem` }}
        >
          <RowLabel href={row.href}>{row.label}</RowLabel>
          <div className="relative h-6" aria-hidden>
            {row.expected !== undefined && (
              <div
                className="animate-ink absolute inset-y-0 left-0 border-[1.5px] border-ink"
                style={{ width: `${(row.expected / max) * 100}%`, ...inkDelay(i) }}
              />
            )}
            <div
              className="animate-ink absolute inset-y-[24%] left-0 bg-ink"
              style={{ width: `${(row.actual / max) * 100}%`, ...inkDelay(i) }}
            />
          </div>
          <p className="text-right whitespace-nowrap">
            <span className="text-lg font-bold">{Number.isInteger(row.actual) ? row.actual : row.actual.toFixed(digits)}</span>
            {row.expected !== undefined && <span className="ml-1.5 text-ink-2">{row.expected.toFixed(digits)}</span>}
            <span className="sr-only">: {row.description}</span>
          </p>
        </li>
      ))}
    </ol>
  )
}

export interface DivergingRow {
  key: string
  label: ReactNode
  href?: string
  value: number
  display: ReactNode
  description: string
}

/** Bars growing left (under) or right (over) from a centre line, coloured on the shared ramp. */
export function DivergingRows({
  rows,
  step,
  domain,
  labelWidth = '11rem',
  underLabel,
  overLabel,
}: {
  rows: DivergingRow[]
  step: number
  domain?: number
  labelWidth?: string
  underLabel?: string
  overLabel?: string
}) {
  const max = domain ?? Math.max(step, ...rows.map((r) => Math.abs(r.value)))
  return (
    <div className="agate">
      {(underLabel || overLabel) && (
        <div
          className="mb-2 grid gap-x-3 text-xs uppercase tracking-[0.06em] text-ink-2"
          style={{ gridTemplateColumns: `minmax(0, ${labelWidth}) minmax(0, 1fr) 4rem` }}
          aria-hidden
        >
          <span />
          <span className="flex justify-between">
            <span className="inline-flex items-center gap-1"><ArrowLeft aria-hidden className="size-3.5" strokeWidth={2.5} />{underLabel}</span>
            <span className="inline-flex items-center gap-1">{overLabel}<ArrowRight aria-hidden className="size-3.5" strokeWidth={2.5} /></span>
          </span>
          <span />
        </div>
      )}
      <ol className="space-y-1.5">
        {rows.map((row, i) => {
          const width = (Math.min(Math.abs(row.value), max) / max) * 50
          return (
            <li
              key={row.key}
              className="grid items-center gap-x-3"
              style={{ gridTemplateColumns: `minmax(0, ${labelWidth}) minmax(0, 1fr) 4rem` }}
            >
              <RowLabel href={row.href}>{row.label}</RowLabel>
              <div className="relative h-5" aria-hidden>
                <div className="absolute inset-y-[-3px] left-1/2 w-px bg-rule" />
                <div
                  className="animate-ink absolute inset-y-0"
                  style={{
                    background: rampVar(row.value, step),
                    width: `${width}%`,
                    left: row.value >= 0 ? '50%' : `${50 - width}%`,
                    ...inkDelay(i),
                  }}
                />
              </div>
              <p className="text-right font-bold whitespace-nowrap">
                {row.display}
                <span className="sr-only">: {row.description}</span>
              </p>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

const OUTCOME_NAME: Record<Outcome, string> = { W: 'won', D: 'drew', L: 'lost' }

/** A season of results as a strip of squares: solid won, outline drew, faint lost. */
export function FormStrip({ results, size = 'md' }: { results: Outcome[]; size?: 'sm' | 'md' }) {
  const box = size === 'sm' ? 'size-2.5' : 'size-3.5'
  const counts = { W: 0, D: 0, L: 0 }
  results.forEach((r) => (counts[r] += 1))
  return (
    <span
      className="inline-flex flex-wrap gap-[3px] align-middle"
      role="img"
      aria-label={`Form: won ${counts.W}, drew ${counts.D}, lost ${counts.L}. Last results: ${results
        .slice(-5)
        .map((r) => OUTCOME_NAME[r])
        .join(', ')}`}
    >
      {results.map((result, i) => (
        <span
          key={i}
          className={`${box} ${
            result === 'W' ? 'bg-ink' : result === 'D' ? 'border-[1.5px] border-ink' : 'bg-paper-3'
          }`}
        />
      ))}
    </span>
  )
}
