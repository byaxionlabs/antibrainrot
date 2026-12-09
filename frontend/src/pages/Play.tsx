import { useEffect } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { getGame } from '@shared/catalog'
import { send } from '@/lib/socket'
import { useStore } from '@/lib/store'
import Lobby from '@/match/Lobby'
import MatchView from '@/match/MatchView'
import Searching from '@/match/Searching'

export default function Play() {
  const { gameId = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const game = getGame(gameId)
  const user = useStore((s) => s.user)
  const connected = useStore((s) => s.connected)
  const match = useStore((s) => s.match)
  const queue = useStore((s) => s.queue)

  // Invite links look like /play/<game>?room=CODE. Join once connected.
  const room = params.get('room')
  useEffect(() => {
    if (!room || !connected) return
    send({ t: 'room.join', code: room })
    setParams({}, { replace: true })
  }, [room, connected, setParams])

  // Leaving the page gives up your place in the queue, and drops a finished match.
  useEffect(
    () => () => {
      const s = useStore.getState()
      if (s.queue) send({ t: 'queue.leave' })
      if (s.match?.result) useStore.setState({ match: null })
    },
    [gameId],
  )

  if (!game || game.status !== 'live') {
    return (
      <div className="py-24 text-center">
        <h1 className="font-display text-3xl font-bold">{game ? `${game.name} is coming soon` : 'Game not found'}</h1>
        <Link to="/" className="text-lime mt-4 inline-block underline-offset-4 hover:underline">
          Back to all games
        </Link>
      </div>
    )
  }

  // A live match in another game takes priority over this lobby.
  if (match && match.gameId !== game.id) return <Navigate to={`/play/${match.gameId}`} replace />

  return (
    <div className="px-4 py-8 sm:py-12">
      {match && user ? (
        <MatchView key={match.matchId} match={match} game={game} meId={user.id} />
      ) : queue ? (
        <Searching game={game} code={queue.code} />
      ) : (
        <Lobby game={game} />
      )}
    </div>
  )
}
