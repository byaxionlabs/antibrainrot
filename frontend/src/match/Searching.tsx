import { Check, Copy } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { GameMeta } from '@shared/catalog'
import { send } from '@/lib/socket'

export default function Searching({ game, code }: { game: GameMeta; code: string | null }) {
  const [elapsed, setElapsed] = useState(0)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const started = Date.now()
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 250)
    return () => clearInterval(id)
  }, [])

  const link = code ? `${location.origin}/play/${game.id}?room=${code}` : ''
  const copy = async () => {
    await navigator.clipboard.writeText(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="border-line bg-surface animate-rise mx-auto w-full max-w-md rounded-3xl border p-8 text-center">
      <div className="relative mx-auto mb-6 size-24">
        <span className="border-lime/40 absolute inset-0 animate-ping rounded-full border-2 [animation-duration:1.6s]" />
        <span className="border-lime/60 absolute inset-3 animate-ping rounded-full border-2 [animation-delay:0.4s] [animation-duration:1.6s]" />
        <span className="bg-lime absolute inset-9 rounded-full" />
      </div>

      {code ? (
        <>
          <h2 className="font-display text-2xl font-bold">Waiting for your friend</h2>
          <p className="text-mute mt-1 text-sm">Send them this code or the link. The match starts when they join.</p>
          <div className="font-mono text-lime mt-5 text-5xl font-bold tracking-[0.25em]">{code}</div>
          <button
            onClick={copy}
            className="bg-raised hover:bg-line mx-auto mt-5 flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors"
          >
            {copied ? <Check className="text-lime size-4" /> : <Copy className="size-4" />}
            {copied ? 'Link copied' : 'Copy invite link'}
          </button>
        </>
      ) : (
        <>
          <h2 className="font-display text-2xl font-bold">Finding an opponent</h2>
          <p className="text-mute mt-1 text-sm">
            {game.name} · <span className="font-mono tabular-nums">{elapsed}s</span>
          </p>
          <p className="text-mute/80 mt-4 text-xs">If nobody is around, a bot steps in after a few seconds.</p>
        </>
      )}

      <button
        onClick={() => send({ t: 'queue.leave' })}
        className="text-mute hover:text-fg mt-6 text-sm underline-offset-4 hover:underline"
      >
        Cancel
      </button>
    </div>
  )
}
