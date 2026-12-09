import { useEffect, useState } from 'react'
import { LIVE_GAMES } from '@shared/catalog'
import type { LeaderboardRow } from '@shared/protocol'
import Avatar from '@/components/Avatar'
import { api } from '@/lib/api'
import { useStore } from '@/lib/store'

export default function Leaderboard() {
  const [gameId, setGameId] = useState(LIVE_GAMES[0]!.id)
  const [board, setBoard] = useState<{ gameId: string; rows: LeaderboardRow[] } | null>(null)
  const meId = useStore((s) => s.user?.id)

  useEffect(() => {
    let stale = false
    api
      .leaderboard(gameId)
      .then((r) => !stale && setBoard({ gameId, rows: r.rows }))
      .catch(() => !stale && setBoard({ gameId, rows: [] }))
    return () => {
      stale = true
    }
  }, [gameId])

  const rows = board?.gameId === gameId ? board.rows : null

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-4xl font-bold tracking-tight">Leaderboard</h1>
      <p className="text-mute mt-1">Top rated players in each game.</p>

      <div className="mt-6 flex flex-wrap gap-2">
        {LIVE_GAMES.map((g) => (
          <button
            key={g.id}
            onClick={() => setGameId(g.id)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              g.id === gameId ? 'bg-lime text-ink' : 'bg-raised text-mute hover:text-fg'
            }`}
          >
            {g.name}
          </button>
        ))}
      </div>

      <div className="border-line bg-surface mt-5 overflow-hidden rounded-2xl border">
        <div className="text-mute border-line grid grid-cols-[3rem_1fr_5rem_4rem_4rem] border-b px-4 py-2.5 text-[11px] font-semibold tracking-widest uppercase">
          <span>#</span>
          <span>Player</span>
          <span className="text-right">Rating</span>
          <span className="text-right">Played</span>
          <span className="text-right">Wins</span>
        </div>
        {rows === null ? (
          <div className="text-mute p-8 text-center text-sm">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="text-mute p-8 text-center text-sm">Nobody has played yet. Be the first.</div>
        ) : (
          rows.map((r) => (
            <div
              key={r.user.id}
              className={`border-line/60 grid grid-cols-[3rem_1fr_5rem_4rem_4rem] items-center border-b px-4 py-2.5 last:border-b-0 ${
                r.user.id === meId ? 'bg-lime/8' : ''
              }`}
            >
              <span className={`font-mono tabular-nums ${r.rank <= 3 ? 'text-lime font-bold' : 'text-mute'}`}>
                {r.rank}
              </span>
              <span className="flex min-w-0 items-center gap-2.5">
                <Avatar {...r.user} size={28} />
                <span className="truncate font-medium">{r.user.name}</span>
                {r.user.id === meId && <span className="text-lime text-xs">you</span>}
              </span>
              <span className="text-right font-mono font-semibold tabular-nums">{r.rating}</span>
              <span className="text-mute text-right font-mono tabular-nums">{r.played}</span>
              <span className="text-mute text-right font-mono tabular-nums">{r.wins}</span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
