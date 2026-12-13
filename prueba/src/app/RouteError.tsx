import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { paths } from '@/lib/routes'

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-[90rem] px-4 py-16 sm:px-6 lg:px-10">
      <h1 className="font-display text-[clamp(4rem,14vw,10rem)]">{title}</h1>
      <div className="mt-6 max-w-[52ch] border-t-4 border-rule pt-4 font-serif text-xl leading-snug">{children}</div>
    </section>
  )
}

export function NotFound() {
  return (
    <Notice title="Page not in this edition">
      <p>That page isn’t in the 2023/24 edition. The link may be old, or the name may be spelled differently.</p>
      <p className="mt-4 font-sans text-base">
        <Link className="underline hover:text-red" to={paths.home}>
          Back to the front page
        </Link>
        <span className="mx-2 text-ink-2">·</span>
        <Link className="underline hover:text-red" to={paths.players}>
          Search all players
        </Link>
      </p>
    </Notice>
  )
}

/** Router-level error boundary: anything a page throws lands here. */
export default function RouteError() {
  const error = useRouteError()
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFound />

  return (
    <Notice title="Stop the presses">
      <p>Something broke while printing this page. Reloading usually fixes it.</p>
      <p className="mt-4 font-sans text-base">
        <button type="button" className="underline hover:text-red" onClick={() => window.location.reload()}>
          Reload the page
        </button>
        <span className="mx-2 text-ink-2">·</span>
        <a className="underline hover:text-red" href={paths.home}>
          Front page
        </a>
      </p>
    </Notice>
  )
}
