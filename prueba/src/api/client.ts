export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export type QueryParams = Record<string, string | number | null | undefined>

const API_BASE: string = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')

/** Builds `${base}${path}?a=1&b=2`, skipping empty params and encoding values. */
export function buildUrl(path: string, params: QueryParams = {}, base: string = API_BASE): string {
  const query = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&')
  return `${base}${path}${query ? `?${query}` : ''}`
}

export async function getJson<T>(path: string, params?: QueryParams, signal?: AbortSignal): Promise<T> {
  let response: Response
  try {
    response = await fetch(buildUrl(path, params), { signal, headers: { Accept: 'application/json' } })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(0, 'The stats server could not be reached.')
  }

  if (!response.ok) {
    throw new ApiError(
      response.status,
      response.status === 404 ? 'Nothing matched that request.' : `The stats server answered ${response.status}.`,
    )
  }

  return (await response.json()) as T
}
