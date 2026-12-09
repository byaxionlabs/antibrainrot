import { Delete } from 'lucide-react'
import { useEffect, useEffectEvent, useState } from 'react'
import type { MathSprintSetup, MathSprintView } from '@shared/games/math-sprint'
import { useServerNow } from '@/lib/hooks'
import type { GameProps } from './types'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'back']

export default function MathSprint({ setup, view, meId, over, send }: GameProps<MathSprintSetup, MathSprintView>) {
  // Answers are checked locally first so the next question shows with zero
  // latency; the server re-checks every answer and owns the real score.
  const [localIndex, setLocalIndex] = useState(0)
  const [typed, setTyped] = useState('')
  const now = useServerNow(100, !over)

  const index = Math.max(localIndex, view.scores[meId] ?? 0)
  const question = setup.questions[index]
  const left = Math.max(0, view.endsAt - now)
  const locked = over || left <= 0

  const press = useEffectEvent((key: string) => {
    if (locked || !question) return
    let next: string
    if (key === 'back') next = typed.slice(0, -1)
    else if (key === 'clear') next = ''
    else if (/^\d$/.test(key) && typed.length < 6) next = typed + key
    else return

    if (next !== '' && Number(next) === question.answer) {
      send({ index, answer: question.answer })
      setLocalIndex(index + 1)
      setTyped('')
    } else {
      setTyped(next)
    }
  })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'Backspace') press('back')
      else if (e.key === 'Escape' || e.key === 'Delete') press('clear')
      else press(e.key)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const seconds = Math.ceil(left / 1000)
  const urgent = seconds <= 10

  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center">
      <div className="mb-6 w-full">
        <div className="mb-1.5 flex items-baseline justify-between">
          <span className="text-mute text-xs tracking-widest uppercase">Question {index + 1}</span>
          <span className={`font-mono text-lg font-semibold tabular-nums ${urgent ? 'text-coral' : 'text-fg'}`}>
            0:{String(seconds).padStart(2, '0')}
          </span>
        </div>
        <div className="bg-raised h-1.5 overflow-hidden rounded-full">
          <div
            className={`h-full rounded-full transition-[width] duration-100 ease-linear ${urgent ? 'bg-coral' : 'bg-lime'}`}
            style={{ width: `${(left / setup.durationMs) * 100}%` }}
          />
        </div>
      </div>

      <div key={index} className="animate-pop font-mono text-6xl font-bold tracking-tight tabular-nums sm:text-7xl">
        {question?.text ?? '—'}
      </div>

      <div
        aria-live="polite"
        className={`border-line bg-surface mt-6 flex h-16 w-full items-center justify-center rounded-2xl border-2 font-mono text-4xl font-semibold tabular-nums ${
          typed ? 'border-lime/60' : ''
        }`}
      >
        {typed || <span className="text-mute/50 text-base font-normal">type the answer</span>}
      </div>

      <div className="text-mute mt-3 h-5 font-mono text-sm">
        {setup.questions[index + 1] && <>next: {setup.questions[index + 1]!.text}</>}
      </div>

      <div className="mt-4 grid w-full grid-cols-3 gap-2">
        {KEYS.map((key) => (
          <button
            key={key}
            onClick={() => press(key)}
            disabled={locked}
            aria-label={key === 'back' ? 'Backspace' : key === 'clear' ? 'Clear' : key}
            className="bg-raised hover:bg-line active:bg-lime active:text-ink flex h-14 items-center justify-center rounded-xl font-mono text-xl font-semibold transition-colors disabled:opacity-40"
          >
            {key === 'back' ? <Delete className="size-5" /> : key === 'clear' ? 'C' : key}
          </button>
        ))}
      </div>
    </div>
  )
}
