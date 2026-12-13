import type { ReactNode } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import { ApiError } from '@/api/client'

/** Grey "proof" bars shown while a page's data is on the press. */
export function Proof({ lines = 6, className = '' }: { lines?: number; className?: string }) {
  return (
    <div className={`space-y-2.5 ${className}`} role="status" aria-label="Loading">
      {Array.from({ length: lines }, (_, i) => (
        <div
          key={i}
          className="animate-proof h-4 bg-paper-3"
          style={{ width: `${68 + ((i * 37) % 32)}%`, animationDelay: `${i * 90}ms` }}
        />
      ))}
    </div>
  )
}

export function PageProof() {
  return (
    <div className="pt-8" role="status" aria-label="Loading page">
      <div className="animate-proof h-24 w-3/4 bg-paper-3 sm:h-32" />
      <div className="animate-proof mt-5 h-5 w-1/2 bg-paper-3" />
      <div className="mt-12 grid gap-10 lg:grid-cols-3">
        <Proof lines={8} />
        <Proof lines={8} />
        <Proof lines={8} />
      </div>
    </div>
  )
}

export function ErrorNotice({ error, onRetry, what = 'these stats' }: { error: unknown; onRetry?: () => void; what?: string }) {
  const offline = error instanceof ApiError && error.status === 0
  return (
    <div role="alert" className="border-y-4 border-red py-5">
      <p className="font-display text-4xl text-red">Stop press</p>
      <p className="mt-2 max-w-[56ch] font-serif text-lg">
        We couldn’t load {what}.{' '}
        {offline
          ? 'The stats server didn’t answer. It sleeps when idle and can take half a minute to wake up.'
          : error instanceof Error
            ? error.message
            : 'Something went wrong.'}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 border-2 border-ink px-4 py-1.5 font-semibold uppercase tracking-[0.06em] hover:bg-ink hover:text-paper"
        >
          Try again
        </button>
      )}
    </div>
  )
}

export function EmptyNotice({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <div className="border-y border-rule py-8">
      <p className="font-display text-4xl">{title}</p>
      {children && <div className="mt-2 max-w-[56ch] font-serif text-lg text-ink-2">{children}</div>}
    </div>
  )
}

/**
 * Renders `children` once every query has data; otherwise a proof or an error
 * with a retry that refetches only the failed queries.
 */
export function WhenReady({
  queries,
  children,
  fallback,
  what,
}: {
  queries: UseQueryResult<unknown>[]
  children: () => ReactNode
  fallback?: ReactNode
  what?: string
}) {
  const failed = queries.filter((q) => q.isError)
  if (failed.length > 0) {
    return <ErrorNotice error={failed[0]?.error} what={what} onRetry={() => failed.forEach((q) => void q.refetch())} />
  }
  if (queries.some((q) => q.data === undefined)) return <>{fallback ?? <PageProof />}</>
  return <>{children()}</>
}
