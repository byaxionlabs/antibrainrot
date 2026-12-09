import type { MatchPlayer, MatchResult, Presence, PublicUser, RatingRow } from '@shared/protocol'
import { create } from 'zustand'

export interface ActiveMatch {
  matchId: string
  gameId: string
  players: MatchPlayer[]
  startsAt: number
  setup: unknown
  /** null until the countdown ends and the first state arrives. */
  view: unknown
  result: MatchResult | null
}

interface AppState {
  user: PublicUser | null
  googleClientId: string | null
  ratings: RatingRow[]
  connected: boolean
  latency: number | null
  /** serverTime - localTime, in ms. */
  clockOffset: number
  presence: Presence
  queue: { gameId: string; code: string | null } | null
  match: ActiveMatch | null
  toast: string | null
}

export const useStore = create<AppState>(() => ({
  user: null,
  googleClientId: null,
  ratings: [],
  connected: false,
  latency: null,
  clockOffset: 0,
  presence: { online: 0, playing: 0 },
  queue: null,
  match: null,
  toast: null,
}))

export const serverNow = (): number => Date.now() + useStore.getState().clockOffset

let toastTimer: ReturnType<typeof setTimeout> | undefined
export function showToast(message: string): void {
  clearTimeout(toastTimer)
  useStore.setState({ toast: message })
  toastTimer = setTimeout(() => useStore.setState({ toast: null }), 3500)
}
