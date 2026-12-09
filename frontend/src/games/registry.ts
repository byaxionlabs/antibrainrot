import { lazy } from 'react'
import type { ComponentType, LazyExoticComponent } from 'react'
import type { LineFourView } from '@shared/games/line-four'
import type { MathSprintView } from '@shared/games/math-sprint'
import type { GameProps, Hud } from './types'

interface ClientGame {
  // Each game is its own chunk, so a catalog of 100+ games stays fast to load.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Component: LazyExoticComponent<ComponentType<GameProps<any, any>>>
  hud: (view: never, over: boolean) => Hud
}

// Register the client side of every playable game here.
export const CLIENT_GAMES: Record<string, ClientGame> = {
  'math-sprint': {
    Component: lazy(() => import('./MathSprint')),
    hud: (view: MathSprintView) => ({ scores: view.scores }),
  },
  'line-four': {
    Component: lazy(() => import('./LineFour')),
    hud: (view: LineFourView, over: boolean) => ({ activeId: over ? null : view.turn }),
  },
}
