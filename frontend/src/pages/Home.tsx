import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CATEGORIES, GAMES, LIVE_GAMES } from '@shared/catalog'
import type { GameCategory } from '@shared/catalog'
import GameCard from '@/components/GameCard'
import BlurText from '@/components/reactbits/BlurText/BlurText'
import CountUp from '@/components/reactbits/CountUp/CountUp'
import DotField from '@/components/reactbits/DotField/DotField'
import RotatingText from '@/components/reactbits/RotatingText/RotatingText'
import StarBorder from '@/components/reactbits/StarBorder/StarBorder'
import { useStore } from '@/lib/store'

const VERBS = ['calculating.', 'out-thinking.', 'solving.', 'remembering.', 'spelling.']

function Stat({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div>
      <div className="font-mono text-3xl font-bold tabular-nums">{value}</div>
      <div className="text-mute mt-0.5 text-xs tracking-widest uppercase">{label}</div>
    </div>
  )
}

export default function Home() {
  const [filter, setFilter] = useState<GameCategory | 'all'>('all')
  const presence = useStore((s) => s.presence)
  const games = filter === 'all' ? GAMES : GAMES.filter((g) => g.category === filter)
  const featured = LIVE_GAMES[0]!

  return (
    <>
      <section className="border-line/70 relative overflow-hidden border-b">
        <div className="absolute inset-0 opacity-70 [mask-image:radial-gradient(90%_100%_at_50%_0%,black,transparent)]">
          <DotField
            gradientFrom="#b8f53d"
            gradientTo="#8f7bff"
            glowColor="#b8f53d"
            dotSpacing={18}
            baseOpacity={0.35}
            waveAmplitude={6}
            holdToZoom={false}
            className="size-full"
          />
        </div>

        <div className="pointer-events-none relative mx-auto max-w-6xl px-4 pt-20 pb-16 sm:pt-28 sm:pb-20">
          <span className="border-line bg-surface/80 text-mute inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs">
            <span className="bg-lime size-1.5 animate-pulse rounded-full" />
            Real-time 1v1 · no download · no sign-up
          </span>

          <h1 className="font-display mt-6 text-5xl leading-[1.02] font-bold tracking-tight sm:text-7xl">
            <BlurText text="Stop scrolling." trigger="load" animateBy="words" className="block" />
            <span className="mt-1 flex flex-wrap items-baseline gap-x-4">
              <span>Start</span>
              <RotatingText
                texts={VERBS}
                rotationInterval={2200}
                staggerDuration={0.02}
                mainClassName="text-lime overflow-hidden pb-2"
              />
            </span>
          </h1>

          <p className="text-mute mt-6 max-w-xl text-lg leading-relaxed">
            Quick brain games against real people. Math, strategy, puzzles, memory and words, each one over in
            about a minute and every win moves your rating.
          </p>

          <div className="pointer-events-auto mt-9 flex flex-wrap items-center gap-4">
            <StarBorder
              as={Link}
              to={`/play/${featured.id}`}
              color="#b8f53d"
              backgroundColor="#b8f53d"
              textColor="#09090d"
              radius={999}
              className="text-lg font-bold"
            >
              <span className="px-3 py-0.5">Play {featured.name}</span>
            </StarBorder>
            <a href="#games" className="text-fg hover:text-lime font-semibold underline-offset-4 hover:underline">
              Browse all games
            </a>
          </div>

          <div className="mt-14 flex flex-wrap gap-x-12 gap-y-6">
            <Stat value={<CountUp to={LIVE_GAMES.length} duration={0.8} />} label="Games live" />
            <Stat value={<CountUp to={GAMES.length - LIVE_GAMES.length} duration={1.2} />} label="In the works" />
            <Stat value={presence.online} label="Online now" />
            <Stat value="60s" label="Per match" />
          </div>
        </div>
      </section>

      <section id="games" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-3xl font-bold tracking-tight">Games</h2>
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter by category">
            {[{ id: 'all' as const, label: 'All', color: '#ededf2' }, ...CATEGORIES].map((c) => {
              const active = filter === c.id
              return (
                <button
                  key={c.id}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(c.id)}
                  className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                    active ? 'text-ink border-transparent' : 'border-line text-mute hover:text-fg'
                  }`}
                  style={active ? { background: c.color } : undefined}
                >
                  {c.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {games.map((g) => (
            <GameCard key={g.id} game={g} />
          ))}
        </div>
      </section>
    </>
  )
}
