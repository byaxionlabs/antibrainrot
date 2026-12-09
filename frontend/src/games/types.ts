import type { MatchPlayer } from '@shared/protocol'

/** Props every game component receives from the match screen. */
export interface GameProps<Setup = unknown, View = unknown> {
  setup: Setup
  view: View
  meId: string
  players: MatchPlayer[]
  /** True once the match has a result; the game should stop taking input. */
  over: boolean
  send: (move: unknown) => void
}

/** What the shared scoreboard shows for a game. */
export interface Hud {
  scores?: Record<string, number>
  /** Whose turn it is, for turn-based games. */
  activeId?: string | null
}
