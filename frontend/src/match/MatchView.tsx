import { Flag } from 'lucide-react'
import { Suspense } from 'react'
import type { GameMeta } from '@shared/catalog'
import { CLIENT_GAMES } from '@/games/registry'
import { useServerNow } from '@/lib/hooks'
import { send } from '@/lib/socket'
import { useStore } from '@/lib/store'
import type { ActiveMatch } from '@/lib/store'
import PlayersBar from './PlayersBar'
import ResultPanel from './ResultPanel'

function Countdown({ startsAt }: { startsAt: number }) {
  const now = useServerNow(50)
  const seconds = Math.ceil((startsAt - now) / 1000)
  return (
    <div className="flex h-72 flex-col items-center justify-center">
      <span className="text-mute text-sm tracking-widest uppercase">Get ready</span>
      <span key={seconds} className="animate-count font-display text-lime text-9xl font-bold tabular-nums">
        {seconds > 0 ? Math.min(seconds, 3) : 'GO'}
      </span>
    </div>
  )
}

export default function MatchView({ match, game, meId }: { match: ActiveMatch; game: GameMeta; meId: string }) {
  const client = CLIENT_GAMES[game.id]
  const me = match.players.find((p) => p.id === meId)
  const foe = match.players.find((p) => p.id !== meId)
  if (!client || !me || !foe) return null

  const over = match.result !== null
  const hud = match.view ? client.hud(match.view as never, over) : {}

  const playAgain = () => {
    useStore.setState({ match: null })
    send({ t: 'queue.join', gameId: game.id })
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5">
      <PlayersBar me={me} foe={foe} hud={hud} />

      {match.result && <ResultPanel result={match.result} me={me} foe={foe} onAgain={playAgain} />}

      {match.view === null ? (
        <Countdown startsAt={match.startsAt} />
      ) : (
        // Finished race games have nothing left to show; boards stay visible.
        (!over || game.kind === 'turns') && (
          <Suspense fallback={<div className="h-72" />}>
            <client.Component
              setup={match.setup}
              view={match.view}
              meId={meId}
              players={match.players}
              over={over}
              send={(move) => send({ t: 'match.move', matchId: match.matchId, move })}
            />
          </Suspense>
        )
      )}

      {!over && match.view !== null && (
        <div className="text-center">
          <button
            onClick={() => send({ t: 'match.resign', matchId: match.matchId })}
            className="text-mute hover:text-coral inline-flex items-center gap-1.5 text-xs transition-colors"
          >
            <Flag className="size-3.5" /> Resign
          </button>
        </div>
      )}
    </div>
  )
}
