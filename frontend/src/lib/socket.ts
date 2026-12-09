import type { ClientMsg, ServerMsg } from '@shared/protocol'
import { refreshRatings } from './api'
import { showToast, useStore } from './store'

let ws: WebSocket | null = null
let retry = 0
let ready = false
let pingTimer: ReturnType<typeof setInterval> | undefined
let reconnectTimer: ReturnType<typeof setTimeout> | undefined
let bestRtt = Infinity

export function connectSocket(): void {
  clearTimeout(reconnectTimer)
  const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`
  const socket = new WebSocket(url)
  ws = socket

  socket.onmessage = (e) => {
    if (ws === socket) onMessage(JSON.parse(e.data as string) as ServerMsg)
  }
  socket.onclose = () => {
    if (ws !== socket) return
    ready = false
    clearInterval(pingTimer)
    useStore.setState({ connected: false, queue: null })
    reconnectTimer = setTimeout(connectSocket, Math.min(5000, 400 * 2 ** retry++))
  }
}

/** Drop the socket and open a fresh one, e.g. after the signed-in user changed. */
export function reconnectSocket(): void {
  const old = ws
  ws = null
  ready = false
  clearInterval(pingTimer)
  old?.close()
  useStore.setState({ connected: false, queue: null, match: null })
  connectSocket()
}

export function send(msg: ClientMsg): boolean {
  if (!ws || !ready || ws.readyState !== WebSocket.OPEN) return false
  ws.send(JSON.stringify(msg))
  return true
}

const ping = () => send({ t: 'ping', ts: Date.now() })

function onMessage(msg: ServerMsg): void {
  const set = useStore.setState
  switch (msg.t) {
    case 'hello':
      ready = true
      retry = 0
      bestRtt = Infinity
      set({ connected: true, presence: msg.presence })
      ping()
      clearInterval(pingTimer)
      pingTimer = setInterval(ping, 4000)
      break
    case 'pong': {
      const rtt = Date.now() - msg.ts
      // Trust the offset from the fastest round trips; slow ones are skewed.
      if (rtt <= bestRtt + 20) {
        bestRtt = Math.min(bestRtt, rtt)
        set({ clockOffset: msg.now + rtt / 2 - Date.now() })
      }
      bestRtt += 2
      set({ latency: rtt })
      break
    }
    case 'presence':
      set({ presence: msg.presence })
      break
    case 'queue.waiting':
      set({ queue: { gameId: msg.gameId, code: msg.code } })
      break
    case 'queue.left':
      set({ queue: null })
      break
    case 'match.found': {
      const prev = useStore.getState().match
      set({
        queue: null,
        match: {
          matchId: msg.matchId,
          gameId: msg.gameId,
          players: msg.players,
          startsAt: msg.startsAt,
          setup: msg.setup,
          view: prev?.matchId === msg.matchId ? prev.view : null,
          result: null,
        },
      })
      break
    }
    case 'match.state': {
      const match = useStore.getState().match
      if (match?.matchId === msg.matchId) set({ match: { ...match, view: msg.view } })
      break
    }
    case 'match.over': {
      const match = useStore.getState().match
      if (match?.matchId === msg.matchId) set({ match: { ...match, view: msg.view, result: msg.result } })
      void refreshRatings()
      break
    }
    case 'error':
      set({ queue: null })
      showToast(msg.message)
      break
  }
}
