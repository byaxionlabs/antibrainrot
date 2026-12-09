# antibrainrot

Real-time 1v1 brain games. Guests play instantly; Google sign-in keeps ratings across devices.

```
frontend/   Vite + React + TypeScript + Tailwind, React Bits components
backend/    Fastify + WebSockets + SQLite (matchmaking, match rooms, ratings, auth)
shared/     Game catalog and wire protocol, imported by both sides
```

## Run

```
npm run setup   # first time only
npm run dev     # backend on :8787, frontend on http://localhost:5180
```

Google sign-in is optional: copy `backend/.env.example` to `backend/.env` and set `GOOGLE_CLIENT_ID`.

## Add a game

1. `shared/catalog.ts`: add the entry (or flip a `soon` entry to `live`).
2. `shared/games/<id>.ts`: the setup, view and move types.
3. `backend/src/games/<id>.ts`: implement `GameEngine` (rules only, no timers or I/O) and register it in `backend/src/games/index.ts`.
4. `frontend/src/games/<Name>.tsx`: the component, registered in `frontend/src/games/registry.ts`.

Matchmaking, private rooms, bots, clocks, reconnects, ratings and the result screen are shared by every game.
# antibrainrot
