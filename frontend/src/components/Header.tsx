import { Trophy } from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { getGame } from '@shared/catalog'
import { useStore } from '@/lib/store'
import UserMenu from './UserMenu'

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
    isActive ? 'bg-raised text-fg' : 'text-mute hover:text-fg'
  }`

export function Logo() {
  return (
    <Link to="/" className="font-display flex items-center gap-2 text-lg font-bold tracking-tight">
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
        <rect width="32" height="32" rx="8" className="fill-raised" />
        <path
          d="M9 22 16 9l7 13"
          fill="none"
          className="stroke-lime"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="16" cy="20" r="2.2" className="fill-violet" />
      </svg>
      <span>
        anti<span className="text-lime">brainrot</span>
      </span>
    </Link>
  )
}

export default function Header() {
  const { online } = useStore((s) => s.presence)
  const connected = useStore((s) => s.connected)
  const match = useStore((s) => s.match)
  const { pathname } = useLocation()

  const livePath = match && !match.result ? `/play/${match.gameId}` : null
  const showRejoin = livePath !== null && pathname !== livePath

  return (
    <header className="border-line/70 bg-ink/80 sticky top-0 z-40 border-b backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
        <Logo />
        <nav className="ml-3 hidden items-center gap-1 sm:flex">
          <NavLink to="/" end className={navClass}>
            Games
          </NavLink>
          <NavLink to="/leaderboard" className={navClass}>
            Leaderboard
          </NavLink>
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <Link to="/leaderboard" aria-label="Leaderboard" className="text-mute hover:text-fg p-1 sm:hidden">
            <Trophy className="size-5" />
          </Link>
          <span
            className="text-mute hidden items-center gap-1.5 text-xs sm:flex"
            title={connected ? 'Connected' : 'Reconnecting…'}
          >
            <span className={`size-2 rounded-full ${connected ? 'bg-lime' : 'bg-coral animate-pulse'}`} />
            {connected ? `${online} online` : 'Reconnecting'}
          </span>
          <UserMenu />
        </div>
      </div>
      {showRejoin && (
        <Link
          to={livePath}
          className="bg-lime text-ink block px-4 py-1.5 text-center text-sm font-semibold"
        >
          Your {getGame(match!.gameId)?.name} match is still running. Tap to return.
        </Link>
      )}
    </header>
  )
}
