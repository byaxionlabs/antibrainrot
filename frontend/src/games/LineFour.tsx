import { useState } from 'react'
import type { LineFourSetup, LineFourView } from '@shared/games/line-four'
import { useServerNow } from '@/lib/hooks'
import type { GameProps } from './types'

export default function LineFour({ setup, view, meId, over, send }: GameProps<LineFourSetup, LineFourView>) {
  const { rows, cols } = setup
  const [hover, setHover] = useState<number | null>(null)
  const now = useServerNow(100, !over)

  const mySeat = setup.seats[meId]
  const myTurn = !over && view.turn === meId
  const left = Math.max(0, view.turnEndsAt - now)
  const columnFull = (c: number) => view.board[c] !== 0
  const winning = new Set(view.winLine ?? [])

  // You are always lime, whichever seat you were dealt.
  const discClass = (seat: number) => (seat === mySeat ? 'bg-lime' : 'bg-violet')

  return (
    <div className="mx-auto w-full max-w-lg">
      <div className="mb-3 flex items-center justify-between text-sm">
        <span className={`font-medium ${myTurn ? 'text-lime' : 'text-mute'}`}>
          {over ? 'Game over' : myTurn ? 'Your move' : 'Opponent is thinking…'}
        </span>
        {!over && (
          <span className={`font-mono tabular-nums ${left < 6000 ? 'text-coral' : 'text-mute'}`}>
            {Math.ceil(left / 1000)}s
          </span>
        )}
      </div>
      <div className="bg-raised mb-3 h-1 overflow-hidden rounded-full">
        {!over && (
          <div
            className={`h-full rounded-full transition-[width] duration-100 ease-linear ${myTurn ? 'bg-lime' : 'bg-violet'}`}
            style={{ width: `${(left / setup.turnMs) * 100}%` }}
          />
        )}
      </div>

      <div
        className="border-line bg-surface relative grid gap-1.5 overflow-hidden rounded-3xl border p-3 sm:gap-2 sm:p-4"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        onMouseLeave={() => setHover(null)}
      >
        {view.board.map((cell, i) => {
          const row = Math.floor(i / cols)
          const col = i % cols
          const dim = winning.size > 0 && !winning.has(i)
          return (
            <div
              key={i}
              className={`bg-ink relative aspect-square rounded-full transition-colors ${
                myTurn && hover === col && !columnFull(col) ? 'bg-raised' : ''
              }`}
            >
              {cell !== 0 && (
                <div
                  className={`absolute inset-[7%] rounded-full ${discClass(cell)} ${
                    i === view.last ? 'animate-drop' : ''
                  } ${dim ? 'opacity-30' : ''} ${winning.has(i) ? 'ring-fg ring-2 ring-offset-2 ring-offset-transparent' : ''}`}
                  style={{ ['--drop-from' as string]: `-${(row + 1) * 115}%` }}
                />
              )}
            </div>
          )
        })}

        {/* One tall button per column sits over the board. */}
        <div
          className="absolute inset-0 grid p-3 sm:p-4"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: cols }, (_, c) => (
            <button
              key={c}
              disabled={!myTurn || columnFull(c)}
              onMouseEnter={() => setHover(c)}
              onFocus={() => setHover(c)}
              onClick={() => send({ col: c })}
              aria-label={`Drop in column ${c + 1}`}
              className="h-full rounded-full disabled:cursor-default"
            />
          ))}
        </div>
      </div>

      <div className="text-mute mt-3 flex items-center justify-center gap-5 text-xs">
        <span className="flex items-center gap-1.5">
          <span className="bg-lime size-2.5 rounded-full" /> You
        </span>
        <span className="flex items-center gap-1.5">
          <span className="bg-violet size-2.5 rounded-full" /> Opponent
        </span>
        <span>
          {rows}×{cols} · four in a row wins
        </span>
      </div>
    </div>
  )
}
