import { useEffect, useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Header from '@/components/Header'
import ClickSpark from '@/components/reactbits/ClickSpark/ClickSpark'
import { boot } from '@/lib/session'
import { useStore } from '@/lib/store'
import Home from '@/pages/Home'
import Leaderboard from '@/pages/Leaderboard'
import Play from '@/pages/Play'

function Toast() {
  const toast = useStore((s) => s.toast)
  if (!toast) return null
  return (
    <div
      role="status"
      className="border-line bg-raised animate-rise fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border px-5 py-2.5 text-sm shadow-xl shadow-black/50"
    >
      {toast}
    </div>
  )
}

export default function App() {
  const [bootError, setBootError] = useState(false)

  useEffect(() => {
    boot().catch(() => setBootError(true))
  }, [])

  return (
    <BrowserRouter>
      <ClickSpark sparkColor="#b8f53d" sparkCount={6} sparkRadius={18} duration={350}>
        <div className="flex min-h-dvh flex-col">
          <Header />
          {bootError && (
            <div className="bg-coral/15 text-coral px-4 py-2 text-center text-sm">
              Cannot reach the game server. Start the backend, then reload.
            </div>
          )}
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/play/:gameId" element={<Play />} />
              <Route path="/leaderboard" element={<Leaderboard />} />
              <Route path="*" element={<Home />} />
            </Routes>
          </main>
          <footer className="border-line/70 text-mute border-t px-4 py-6 text-center text-xs">
            antibrainrot · built for brains, not feeds
          </footer>
        </div>
      </ClickSpark>
      <Toast />
    </BrowserRouter>
  )
}
