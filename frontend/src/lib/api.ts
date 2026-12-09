import type { LeaderboardRow, PublicUser, RatingRow } from '@shared/protocol'
import { useStore } from './store'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: init?.body ? { 'content-type': 'application/json' } : undefined,
  })
  const data = (await res.json().catch(() => ({}))) as T & { error?: string }
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`)
  return data
}

const post = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) })

export const api = {
  config: () => request<{ googleClientId: string | null }>('/api/config'),
  session: () => post<{ user: PublicUser }>('/api/session'),
  google: (credential: string) => post<{ user: PublicUser }>('/api/auth/google', { credential }),
  logout: () => post<{ ok: true }>('/api/auth/logout'),
  rename: (name: string) =>
    request<{ user: PublicUser }>('/api/me', { method: 'PATCH', body: JSON.stringify({ name }) }),
  ratings: () => request<{ ratings: RatingRow[] }>('/api/me/ratings'),
  leaderboard: (gameId: string) => request<{ rows: LeaderboardRow[] }>(`/api/leaderboard/${gameId}`),
}

export async function refreshRatings(): Promise<void> {
  try {
    useStore.setState({ ratings: (await api.ratings()).ratings })
  } catch {
    // Non-critical: the lobby just shows the default rating.
  }
}
