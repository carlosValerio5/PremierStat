import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, buildUrl, getJson } from './client'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('buildUrl', () => {
  it('encodes names with spaces and accents', () => {
    expect(buildUrl('/api/v1/compare', { player1: 'Martin Ødegaard', player2: 'Rodri' }, 'https://api.test')).toBe(
      'https://api.test/api/v1/compare?player1=Martin%20%C3%98degaard&player2=Rodri',
    )
  })

  it('skips empty parameters', () => {
    expect(buildUrl('/api/v1/player', { name: '', team: undefined, pos: null }, 'https://api.test')).toBe(
      'https://api.test/api/v1/player',
    )
  })

  it('keeps an intentionally empty pattern out but encodes reserved characters', () => {
    expect(buildUrl('/x', { q: "Nott'ham & co" }, '')).toBe("/x?q=Nott'ham%20%26%20co")
  })
})

describe('getJson', () => {
  it('returns parsed JSON on success', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify([{ name: 'Rodri' }]), { status: 200 })))
    await expect(getJson<{ name: string }[]>('/api/v1/player')).resolves.toEqual([{ name: 'Rodri' }])
  })

  it('throws ApiError with the status on HTTP errors', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 404 })))
    const error = await getJson('/api/v1/compare').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).status).toBe(404)
  })

  it('reports an unreachable server as status 0', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))))
    const error = await getJson('/api/v1/team').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).status).toBe(0)
  })
})
