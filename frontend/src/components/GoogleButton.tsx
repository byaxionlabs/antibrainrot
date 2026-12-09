import { useEffect, useRef } from 'react'
import { signInWithGoogle } from '@/lib/session'
import { useStore } from '@/lib/store'

interface GoogleId {
  initialize(opts: { client_id: string; callback: (res: { credential: string }) => void }): void
  renderButton(el: HTMLElement, opts: Record<string, string | number>): void
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } }
  }
}

let scriptPromise: Promise<void> | null = null
function loadGoogleScript(): Promise<void> {
  scriptPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client'
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => {
      scriptPromise = null
      reject(new Error('Could not load Google sign-in'))
    }
    document.head.appendChild(s)
  })
  return scriptPromise
}

/** Renders Google's own sign-in button once a client ID is configured. */
export default function GoogleButton() {
  const clientId = useStore((s) => s.googleClientId)
  const slot = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!clientId) return
    let cancelled = false
    loadGoogleScript()
      .then(() => {
        if (cancelled || !slot.current || !window.google) return
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (res) => void signInWithGoogle(res.credential),
        })
        window.google.accounts.id.renderButton(slot.current, {
          theme: 'filled_black',
          size: 'large',
          shape: 'pill',
          text: 'signin_with',
          width: 248,
        })
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [clientId])

  if (!clientId) {
    return (
      <div>
        <button
          disabled
          className="border-line text-mute w-full rounded-full border px-4 py-2.5 text-sm font-medium opacity-70"
        >
          Sign in with Google
        </button>
        <p className="text-mute mt-2 text-xs leading-relaxed">
          Not set up yet. Add <code className="text-fg font-mono">GOOGLE_CLIENT_ID</code> to{' '}
          <code className="text-fg font-mono">backend/.env</code> to turn it on.
        </p>
      </div>
    )
  }
  return <div ref={slot} className="min-h-[44px]" />
}
