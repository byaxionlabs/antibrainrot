import { Link } from 'react-router-dom'
import type { MatchPlayer, MatchResult } from '@shared/protocol'
import CountUp from '@/components/reactbits/CountUp/CountUp'

function describe(result: MatchResult, me: MatchPlayer, foe: MatchPlayer): string {
  const iWon = result.winnerId === me.id
  switch (result.reason) {
    case 'score':
      return `${result.scores[me.id] ?? 0} correct against ${result.scores[foe.id] ?? 0}`
    case 'line':
      return iWon ? 'You connected four.' : `${foe.name} connected four.`
    case 'draw':
      return 'Dead even.'
    case 'timeout':
      return iWon ? `${foe.name} ran out of time.` : 'You ran out of time.'
    case 'resign':
      return iWon ? `${foe.name} resigned.` : 'You resigned.'
    case 'disconnect':
      return iWon ? `${foe.name} disconnected.` : 'You were disconnected for too long.'
  }
}

interface Props {
  result: MatchResult
  me: MatchPlayer
  foe: MatchPlayer
  onAgain: () => void
}

export default function ResultPanel({ result, me, foe, onAgain }: Props) {
  const draw = result.winnerId === null
  const won = result.winnerId === me.id
  const rating = result.ratings[me.id]
  const delta = rating ? rating.after - rating.before : 0
  const tone = draw ? 'text-fg' : won ? 'text-lime' : 'text-coral'

  return (
    <div className="border-line bg-surface animate-rise rounded-3xl border p-6 text-center sm:p-8">
      <h2 className={`font-display text-5xl font-bold tracking-tight ${tone}`}>
        {draw ? 'Draw' : won ? 'You win' : 'You lose'}
      </h2>
      <p className="text-mute mt-2">{describe(result, me, foe)}</p>

      {rating && (
        <div className="mt-6 flex items-baseline justify-center gap-3">
          <span className="text-mute text-xs tracking-widest uppercase">Rating</span>
          <CountUp
            from={rating.before}
            to={rating.after}
            duration={1}
            trigger="load"
            className="font-mono text-3xl font-bold tabular-nums"
          />
          <span className={`font-mono text-lg font-semibold tabular-nums ${delta >= 0 ? 'text-lime' : 'text-coral'}`}>
            {delta >= 0 ? '+' : '−'}
            {Math.abs(delta)}
          </span>
        </div>
      )}

      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <button
          onClick={onAgain}
          className="bg-lime text-ink rounded-full px-6 py-3 font-semibold transition-transform hover:scale-[1.03] active:scale-95"
        >
          Play again
        </button>
        <Link
          to="/"
          className="border-line hover:border-mute rounded-full border px-6 py-3 font-semibold transition-colors"
        >
          All games
        </Link>
      </div>
    </div>
  )
}
