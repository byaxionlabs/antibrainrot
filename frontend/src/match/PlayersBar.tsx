import type { MatchPlayer } from '@shared/protocol'
import Avatar from '@/components/Avatar'
import type { Hud } from '@/games/types'

function Side({ player, hud, right }: { player: MatchPlayer; hud: Hud; right?: boolean }) {
  const active = hud.activeId === player.id
  return (
    <div className={`flex min-w-0 flex-1 items-center gap-3 ${right ? 'flex-row-reverse text-right' : ''}`}>
      <Avatar
        {...player}
        size={44}
        className={`ring-2 ring-offset-2 ring-offset-[var(--color-surface)] transition-shadow ${
          active ? (right ? 'ring-violet' : 'ring-lime') : 'ring-transparent'
        }`}
      />
      <div className="min-w-0">
        <div className={`flex items-center gap-1.5 ${right ? 'flex-row-reverse' : ''}`}>
          <span className="truncate font-semibold">{player.name}</span>
          {player.isBot && (
            <span className="border-line text-mute rounded border px-1 text-[10px] font-semibold tracking-wider">
              BOT
            </span>
          )}
        </div>
        <div className="text-mute font-mono text-xs tabular-nums">{player.rating}</div>
      </div>
    </div>
  )
}

/** Scoreboard shared by every game: you on the left, your opponent on the right. */
export default function PlayersBar({ me, foe, hud }: { me: MatchPlayer; foe: MatchPlayer; hud: Hud }) {
  return (
    <div className="border-line bg-surface flex items-center gap-3 rounded-2xl border px-4 py-3">
      <Side player={me} hud={hud} />
      {hud.scores ? (
        <div className="font-mono text-3xl font-bold tabular-nums">
          <span className="text-lime">{hud.scores[me.id] ?? 0}</span>
          <span className="text-mute mx-2 text-xl">:</span>
          <span className="text-violet">{hud.scores[foe.id] ?? 0}</span>
        </div>
      ) : (
        <span className="text-mute font-display text-sm font-semibold tracking-widest">VS</span>
      )}
      <Side player={foe} hud={hud} right />
    </div>
  )
}
