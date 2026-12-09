import { customAlphabet, nanoid } from 'nanoid';
import type { WebSocket } from 'ws';
import { z } from 'zod';
import type { MatchPlayer, Presence, PublicUser, ServerMsg } from '../../../shared/protocol';
import { tuning } from '../config';
import { store } from '../db';
import { getEngine } from '../games';
import { randomBotName } from '../names';
import { Match } from './match';
import type { MatchHost } from './match';

const clientMsg = z.discriminatedUnion('t', [
  z.object({ t: z.literal('ping'), ts: z.number() }),
  z.object({ t: z.literal('queue.join'), gameId: z.string().max(40) }),
  z.object({ t: z.literal('room.create'), gameId: z.string().max(40) }),
  z.object({ t: z.literal('room.join'), code: z.string().max(12) }),
  z.object({ t: z.literal('queue.leave') }),
  z.object({ t: z.literal('match.move'), matchId: z.string().max(40), move: z.unknown() }),
  z.object({ t: z.literal('match.resign'), matchId: z.string().max(40) }),
]);

// No look-alike characters, so codes are easy to read out loud.
const roomCode = customAlphabet('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 5);

const MAX_MSGS_PER_SECOND = 40;

type Waiting =
  | { kind: 'queue'; gameId: string; botTimer: NodeJS.Timeout }
  | { kind: 'room'; gameId: string; code: string };

/** Tracks connections, the quick-match queues, private rooms and live matches. */
export class Hub implements MatchHost {
  private readonly sockets = new Map<string, Set<WebSocket>>();
  private readonly waiting = new Map<string, Waiting>();
  /** gameId -> the one user waiting in that quick queue. */
  private readonly queues = new Map<string, string>();
  /** room code -> host user id. */
  private readonly rooms = new Map<string, string>();
  private readonly matchOf = new Map<string, Match>();
  private lastPresence = '';

  constructor() {
    setInterval(() => this.broadcastPresence(), 4000).unref();
  }

  get presence(): Presence {
    return { online: this.sockets.size, playing: this.matchOf.size };
  }

  connect(socket: WebSocket, user: PublicUser): void {
    let set = this.sockets.get(user.id);
    if (!set) this.sockets.set(user.id, (set = new Set()));
    set.add(socket);

    this.sendTo(socket, { t: 'hello', user, presence: this.presence });
    this.matchOf.get(user.id)?.sync(user.id);

    let windowStart = Date.now();
    let count = 0;
    socket.on('message', (raw) => {
      const now = Date.now();
      if (now - windowStart > 1000) [windowStart, count] = [now, 0];
      if (++count > MAX_MSGS_PER_SECOND) return socket.close(1008, 'rate limit');

      let parsed: z.infer<typeof clientMsg>;
      try {
        parsed = clientMsg.parse(JSON.parse(String(raw)));
      } catch {
        return this.sendTo(socket, { t: 'error', code: 'bad_message', message: 'Unrecognised message.' });
      }
      if (parsed.t === 'ping') return this.sendTo(socket, { t: 'pong', ts: parsed.ts, now });
      this.handle(user.id, parsed);
    });

    socket.on('close', () => {
      set.delete(socket);
      if (set.size > 0) return;
      this.sockets.delete(user.id);
      this.stopWaiting(user.id);
      this.matchOf.get(user.id)?.playerDisconnected(user.id);
    });
    socket.on('error', () => socket.close());
  }

  // --- MatchHost -----------------------------------------------------------

  send(userId: string, msg: ServerMsg): void {
    const set = this.sockets.get(userId);
    if (!set) return;
    const data = JSON.stringify(msg);
    for (const s of set) if (s.readyState === s.OPEN) s.send(data);
  }

  matchEnded(match: Match): void {
    for (const p of match.players) {
      if (this.matchOf.get(p.id) === match) this.matchOf.delete(p.id);
    }
  }

  // --- Message handling ----------------------------------------------------

  private handle(userId: string, msg: Exclude<z.infer<typeof clientMsg>, { t: 'ping' }>): void {
    const current = this.matchOf.get(userId);

    switch (msg.t) {
      case 'match.move':
        if (current?.id === msg.matchId) current.move(userId, msg.move);
        return;
      case 'match.resign':
        if (current?.id === msg.matchId) current.resign(userId);
        return;
      case 'queue.leave':
        this.stopWaiting(userId);
        this.send(userId, { t: 'queue.left' });
        return;
    }

    // Everything below starts a new game, which needs the player to be free.
    if (current) return current.sync(userId);

    switch (msg.t) {
      case 'queue.join': {
        if (!getEngine(msg.gameId)) return this.fail(userId, 'no_game', 'That game is not available yet.');
        this.stopWaiting(userId);
        const rival = this.queues.get(msg.gameId);
        if (rival && rival !== userId) {
          this.stopWaiting(rival);
          return this.startMatch(msg.gameId, [this.asPlayer(rival, msg.gameId), this.asPlayer(userId, msg.gameId)]);
        }
        this.queues.set(msg.gameId, userId);
        const botTimer = setTimeout(() => this.matchWithBot(userId, msg.gameId), tuning.botAfterMs);
        this.waiting.set(userId, { kind: 'queue', gameId: msg.gameId, botTimer });
        return this.send(userId, { t: 'queue.waiting', gameId: msg.gameId, code: null });
      }
      case 'room.create': {
        if (!getEngine(msg.gameId)) return this.fail(userId, 'no_game', 'That game is not available yet.');
        this.stopWaiting(userId);
        let code = roomCode();
        while (this.rooms.has(code)) code = roomCode();
        this.rooms.set(code, userId);
        this.waiting.set(userId, { kind: 'room', gameId: msg.gameId, code });
        return this.send(userId, { t: 'queue.waiting', gameId: msg.gameId, code });
      }
      case 'room.join': {
        const code = msg.code.trim().toUpperCase();
        const hostId = this.rooms.get(code);
        const room = hostId ? this.waiting.get(hostId) : undefined;
        if (!hostId || room?.kind !== 'room') {
          return this.fail(userId, 'no_room', 'That room has closed or the code is wrong.');
        }
        // The host opened their own invite link: keep them waiting.
        if (hostId === userId) return this.send(userId, { t: 'queue.waiting', gameId: room.gameId, code });
        this.stopWaiting(userId);
        this.stopWaiting(hostId);
        return this.startMatch(room.gameId, [this.asPlayer(hostId, room.gameId), this.asPlayer(userId, room.gameId)]);
      }
    }
  }

  private fail(userId: string, code: string, message: string): void {
    this.send(userId, { t: 'error', code, message });
  }

  private stopWaiting(userId: string): void {
    const w = this.waiting.get(userId);
    if (!w) return;
    this.waiting.delete(userId);
    if (w.kind === 'queue') {
      clearTimeout(w.botTimer);
      if (this.queues.get(w.gameId) === userId) this.queues.delete(w.gameId);
    } else if (this.rooms.get(w.code) === userId) {
      this.rooms.delete(w.code);
    }
  }

  private asPlayer(userId: string, gameId: string): MatchPlayer {
    const user = store.getUser(userId)!;
    return {
      id: user.id,
      name: user.name,
      avatar: user.avatar,
      rating: store.getRating(userId, gameId),
      isBot: false,
    };
  }

  private matchWithBot(userId: string, gameId: string): void {
    if (this.waiting.get(userId)?.kind !== 'queue') return;
    this.stopWaiting(userId);
    const human = this.asPlayer(userId, gameId);
    const bot: MatchPlayer = {
      id: `bot:${nanoid(8)}`,
      name: randomBotName(),
      avatar: null,
      rating: human.rating,
      isBot: true,
    };
    this.startMatch(gameId, [human, bot]);
  }

  private startMatch(gameId: string, players: MatchPlayer[]): void {
    const match = new Match(this, getEngine(gameId)!, players);
    for (const p of match.humans) this.matchOf.set(p.id, match);
    match.start();
  }

  private sendTo(socket: WebSocket, msg: ServerMsg): void {
    if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(msg));
  }

  private broadcastPresence(): void {
    const presence = this.presence;
    const key = `${presence.online}:${presence.playing}`;
    if (key === this.lastPresence) return;
    this.lastPresence = key;
    const data = JSON.stringify({ t: 'presence', presence } satisfies ServerMsg);
    for (const set of this.sockets.values()) for (const s of set) if (s.readyState === s.OPEN) s.send(data);
  }
}
