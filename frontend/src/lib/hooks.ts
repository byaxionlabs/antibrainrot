import { useEffect, useState } from 'react'
import { serverNow } from './store'

/** Server time, re-rendered every `intervalMs` while `active`. */
export function useServerNow(intervalMs = 100, active = true): number {
  const [now, setNow] = useState(serverNow)
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setNow(serverNow()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs, active])
  return now
}
