import { Swords, Users } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { categoryColor } from '@shared/catalog'
import type { GameMeta } from '@shared/catalog'
import { DEFAULT_RATING } from '@shared/protocol'
import StarBorder from '@/components/reactbits/StarBorder/StarBorder'
import { send } from '@/lib/socket'
import { showToast, useStore } from '@/lib/store'

export default function Lobby({ game }: { game: GameMeta }) {
  const connected = useStore((s) => s.connected)
  const mine = useStore((s) => s.ratings.find((r) => r.gameId === game.id))
  const [code, setCode] = useState('')
  const color = categoryColor(game.category)

  const go = (msg: Parameters<typeof send>[0]) => {
    if (!send(msg)) showToast('Still connecting. Try again in a second.')
  }
  const join = (e: FormEvent) => {
    e.preventDefault()
    if (code.trim()) go({ t: 'room.join', code: code.trim() })
  }

  return (
    <div className="mx-auto grid w-full max-w-4xl gap-6 md:grid-cols-[1.1fr_1fr]">
      <section className="border-line bg-surface rounded-3xl border p-6 sm:p-8">
        <div
          className="font-display mb-6 flex h-32 items-center justify-center rounded-2xl text-6xl font-bold"
          style={{ color, background: `radial-gradient(120% 100% at 50% 0%, ${color}26, transparent 75%)` }}
        >
          {game.glyph}
        </div>
        <h1 className="font-display text-4xl font-bold tracking-tight">{game.name}</h1>
        <p className="text-mute mt-2 text-lg">{game.tagline}</p>

        <div className="mt-6 flex gap-6 font-mono tabular-nums">
          <div>
            <div className="text-2xl font-bold">{mine?.rating ?? DEFAULT_RATING}</div>
            <div className="text-mute font-sans text-xs tracking-widest uppercase">Your rating</div>
          </div>
          <div>
            <div className="text-2xl font-bold">{mine?.played ?? 0}</div>
            <div className="text-mute font-sans text-xs tracking-widest uppercase">Played</div>
          </div>
          <div>
            <div className="text-2xl font-bold">{mine?.wins ?? 0}</div>
            <div className="text-mute font-sans text-xs tracking-widest uppercase">Wins</div>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <div className="border-line bg-surface rounded-3xl border p-6">
          <h2 className="text-mute mb-3 text-xs font-semibold tracking-widest uppercase">How it works</h2>
          <ol className="space-y-2.5">
            {game.howTo.map((step, i) => (
              <li key={i} className="flex gap-3 text-sm leading-relaxed">
                <span className="bg-raised text-mute flex size-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px]">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </div>

        <StarBorder
          color="#b8f53d"
          backgroundColor="#b8f53d"
          textColor="#09090d"
          radius={999}
          disabled={!connected}
          onClick={() => go({ t: 'queue.join', gameId: game.id })}
          className="w-full text-lg font-bold disabled:opacity-50"
        >
          <span className="flex items-center justify-center gap-2 py-1">
            <Swords className="size-5" /> Find a match
          </span>
        </StarBorder>

        <button
          disabled={!connected}
          onClick={() => go({ t: 'room.create', gameId: game.id })}
          className="border-line hover:border-mute flex items-center justify-center gap-2 rounded-full border py-3 font-semibold transition-colors disabled:opacity-50"
        >
          <Users className="size-4" /> Play a friend
        </button>

        <form onSubmit={join} className="flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            maxLength={8}
            placeholder="Have a room code?"
            aria-label="Room code"
            autoComplete="off"
            className="border-line bg-surface focus:border-lime placeholder:text-mute/70 min-w-0 flex-1 rounded-full border px-4 py-2.5 font-mono text-sm tracking-widest outline-none placeholder:font-sans placeholder:tracking-normal"
          />
          <button
            disabled={!connected || !code.trim()}
            className="bg-raised hover:bg-line rounded-full px-5 text-sm font-semibold transition-colors disabled:opacity-50"
          >
            Join
          </button>
        </form>
      </section>
    </div>
  )
}
