import { Link } from 'react-router-dom'
import { CATEGORIES, categoryColor } from '@shared/catalog'
import type { GameMeta } from '@shared/catalog'
import SpotlightCard from './reactbits/SpotlightCard/SpotlightCard'

export default function GameCard({ game }: { game: GameMeta }) {
  const color = categoryColor(game.category)
  const live = game.status === 'live'
  const label = CATEGORIES.find((c) => c.id === game.category)?.label

  const card = (
    <SpotlightCard
      spotlightColor={`${color}40`}
      className={`h-full !rounded-2xl !p-0 transition-transform duration-200 ${
        live ? 'group-hover:-translate-y-1' : 'opacity-60'
      }`}
    >
      <div
        className="font-display flex h-28 items-center justify-center text-4xl font-bold tracking-tight"
        style={{
          color,
          background: `radial-gradient(120% 90% at 50% 0%, ${color}22, transparent 70%)`,
        }}
      >
        {game.glyph}
      </div>
      <div className="p-4 pt-3">
        <div className="mb-1.5 flex items-center gap-2">
          <span className="text-[10px] font-semibold tracking-widest uppercase" style={{ color }}>
            {label}
          </span>
          <span className="text-mute text-[10px] tracking-widest uppercase">
            {game.kind === 'race' ? 'Speed' : 'Turn-based'}
          </span>
          {live ? (
            <span className="bg-lime/15 text-lime ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wider">
              LIVE
            </span>
          ) : (
            <span className="text-mute border-line ml-auto rounded-full border px-2 py-0.5 text-[10px] tracking-wider">
              SOON
            </span>
          )}
        </div>
        <h3 className="font-display text-lg leading-tight font-semibold">{game.name}</h3>
        <p className="text-mute mt-1 text-sm leading-snug">{game.tagline}</p>
      </div>
    </SpotlightCard>
  )

  return live ? (
    <Link to={`/play/${game.id}`} className="group block h-full rounded-2xl">
      {card}
    </Link>
  ) : (
    <div className="h-full" aria-disabled>
      {card}
    </div>
  )
}
