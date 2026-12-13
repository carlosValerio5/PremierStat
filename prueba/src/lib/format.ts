const intFormat = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 })
const MINUS = '−'

export const fmtInt = (value: number | null | undefined): string =>
  value === null || value === undefined || Number.isNaN(value) ? '–' : intFormat.format(value)

export const fmtDec = (value: number | null | undefined, digits = 1): string =>
  value === null || value === undefined || Number.isNaN(value) ? '–' : value.toFixed(digits).replace('-', MINUS)

/** "+2.3", "−1.0", "0.0" with a true minus sign */
export function fmtSigned(value: number, digits = 1): string {
  const rounded = Number(value.toFixed(digits))
  if (rounded === 0) return (0).toFixed(digits)
  return `${rounded > 0 ? '+' : MINUS}${Math.abs(rounded).toFixed(digits)}`
}

/** "eng ENG" → "ENG" */
export const nationCode = (nation: string | null | undefined): string => nation?.trim().split(/\s+/).pop() ?? ''

export function ordinal(n: number): string {
  const teen = n % 100
  if (teen >= 11 && teen <= 13) return `${n}th`
  switch (n % 10) {
    case 1:
      return `${n}st`
    case 2:
      return `${n}nd`
    case 3:
      return `${n}rd`
    default:
      return `${n}th`
  }
}

/** "Erling Haaland" → "Haaland" */
export const surname = (name: string): string => name.trim().split(/\s+/).pop() ?? name

const dateFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
const longDateFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

/** "2023-08-11" → "Fri 11 Aug" */
export const fmtDate = (iso: string): string => dateFormat.format(new Date(`${iso}T00:00:00Z`))
export const fmtLongDate = (iso: string): string => longDateFormat.format(new Date(`${iso}T00:00:00Z`))

/** "20:00:00" → "20:00" */
export const fmtKickoff = (time: string): string => time.slice(0, 5)

export const plural = (n: number, one: string, many = `${one}s`): string => `${fmtInt(n)} ${n === 1 ? one : many}`

/** "just now", "12 min ago", "3 h ago", then the date: how fresh the data is. */
export function fmtAgo(iso: string, now: number = Date.now()): string {
  const minutes = Math.floor((now - new Date(iso).getTime()) / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} h ago`
  return `on ${fmtDate(iso.slice(0, 10))}`
}
