import { useEffect, useRef } from 'react'

const format = (value: number, digits: number) =>
  value.toLocaleString('en-GB', { minimumFractionDigits: digits, maximumFractionDigits: digits })

/** Prints a figure by counting up to it once, like a scoreboard; static under reduced motion. */
export default function CountUp({ value, digits = 0, duration = 1100 }: { value: number; digits?: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      node.textContent = format(value, digits)
      return
    }
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(2, -10 * t)
      node.textContent = format(t >= 1 ? value : value * eased, digits)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, digits, duration])

  return (
    <>
      <span ref={ref} aria-hidden className="tabular-nums">
        {format(value, digits)}
      </span>
      <span className="sr-only">{format(value, digits)}</span>
    </>
  )
}
