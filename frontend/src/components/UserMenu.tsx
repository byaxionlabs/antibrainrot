import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { rename, signOut } from '@/lib/session'
import { useStore } from '@/lib/store'
import Avatar from './Avatar'
import GoogleButton from './GoogleButton'

export default function UserMenu() {
  const user = useStore((s) => s.user)
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !root.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  if (!user) return <div className="bg-raised h-9 w-28 animate-pulse rounded-full" />

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (name.trim() && name.trim() !== user.name && (await rename(name))) setOpen(false)
  }

  return (
    <div ref={root} className="relative">
      <button
        onClick={() => {
          setName(user.name)
          setOpen((o) => !o)
        }}
        aria-expanded={open}
        className="border-line hover:border-mute/60 bg-surface flex items-center gap-2 rounded-full border py-1 pr-3 pl-1 transition-colors"
      >
        <Avatar {...user} size={28} />
        <span className="max-w-28 truncate text-sm font-medium">{user.name}</span>
        {user.isGuest && (
          <span className="text-mute border-line hidden rounded-full border px-1.5 text-[10px] tracking-wide uppercase sm:inline">
            Guest
          </span>
        )}
      </button>

      {open && (
        <div className="border-line bg-surface animate-pop absolute right-0 z-50 mt-2 w-72 origin-top-right rounded-2xl border p-4 shadow-2xl shadow-black/60">
          <form onSubmit={save}>
            <label htmlFor="display-name" className="text-mute text-xs font-medium tracking-wide uppercase">
              Display name
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="display-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={20}
                autoComplete="off"
                className="border-line bg-ink focus:border-lime min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm outline-none"
              />
              <button className="bg-raised hover:bg-line rounded-lg px-3 text-sm font-medium transition-colors">
                Save
              </button>
            </div>
          </form>

          <div className="border-line mt-4 border-t pt-4">
            {user.isGuest ? (
              <>
                <p className="text-mute mb-3 text-xs leading-relaxed">
                  You are playing as a guest on this browser. Sign in to keep your ratings on every device.
                </p>
                <GoogleButton />
              </>
            ) : (
              <button
                onClick={() => {
                  setOpen(false)
                  void signOut()
                }}
                className="text-mute hover:text-fg text-sm transition-colors"
              >
                Sign out
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
