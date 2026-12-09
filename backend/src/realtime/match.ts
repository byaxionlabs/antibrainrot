import { nanoid } from 'nanoid';
import type { MatchPlayer, MatchResult, ResultReason, ServerMsg } from '../../../shared/protocol';
import { tuning } from '../config';
import { store } from '../db';
import { nextRating } from '../elo';
import { mulberry32 } from '../games/types';
import type { GameEngine, Rng } from '../games/types';

export interface MatchHost {
  send(userId: string, msg: ServerMsg): void;
  matchEnded(match: Match): void;
}

/**
 * One running game between two players. Owns the clock, bot scheduling,
 * disconnect forfeits, ratings and persistence. Rules live in the engine.
 */
export class Match {
  readonly id = nanoid(12);
  readonly gameId: string;
  readonly players: MatchPlayer[];
  readonly startsAt: number;

  private readonly host: MatchHost;
  private readonly engine: GameEngine;
  private readonly rng: Rng;
  private readonly state: unknown;
  private over = false;
  private deadlineTimer: NodeJS.Timeout | null = null;
  private readonly botTimers = new Map<string, NodeJS.Timeout>();
  private readonly dropTimers = new Map<string, NodeJS.Timeout>();

  constructor(host: MatchHost, engine: GameEngine, players: MatchPlayer[]) {
    this.host = host;
    this.engine = engine;
    this.gameId = engine.id;
    this.players = players;
    this.startsAt = Date.now() + tuning.countdownMs;
    this.rng = mulberry32((Math.random() * 2 ** 32) >>> 0);
    this.state = engine.create({ players: players.map((p) => p.id), startsAt: this.startsAt, rng: this.rng });
  }

  get humans(): MatchPlayer[] {
    return this.players.filter((p) => !p.isBot);
  }

  start(): void {
    for (const p of this.humans) this.sendFound(p.id);
    setTimeout(() => {
      if (this.over) return;
      this.broadcastState();
      this.arm();
    }, tuning.countdownMs);
  }

  /** Re-send everything a (re)connecting player needs to resume. */
  sync(userId: string): void {
    this.clearDrop(userId);
    this.sendFound(userId);
    if (Date.now() >= this.startsAt) this.sendState(userId);
  }

  move(playerId: string, move: unknown): void {
    const now = Date.now();
    if (this.over || now < this.startsAt) return;
    if (!this.engine.move(this.state, playerId, move, now)) {
      // Rejected: push the true state so an optimistic client can correct itself.
      this.sendState(playerId);
      return;
    }
    this.broadcastState();
    this.evaluate();
  }

  resign(playerId: string): void {
    this.forfeit(playerId, 'resign');
  }

  playerDisconnected(userId: string): void {
    if (this.over || this.dropTimers.has(userId)) return;
    this.dropTimers.set(
      userId,
      setTimeout(() => this.forfeit(userId, 'disconnect'), tuning.disconnectGraceMs),
    );
  }

  private forfeit(loserId: string, reason: ResultReason): void {
    if (this.over) return;
    const winner = this.players.find((p) => p.id !== loserId);
    this.finish(winner?.id ?? null, reason);
  }

  private clearDrop(userId: string): void {
    clearTimeout(this.dropTimers.get(userId));
    this.dropTimers.delete(userId);
  }

  private evaluate(): void {
    if (this.over) return;
    const outcome = this.engine.outcome(this.state, Date.now());
    if (outcome.over) this.finish(outcome.winnerId ?? null, outcome.reason ?? 'score');
    else this.arm();
  }

  /** Schedule the next clock check and any pending bot moves. */
  private arm(): void {
    if (this.deadlineTimer) clearTimeout(this.deadlineTimer);
    const deadline = this.engine.nextDeadline(this.state);
    if (deadline !== null) {
      this.deadlineTimer = setTimeout(() => this.evaluate(), Math.max(20, deadline - Date.now() + 5));
    }

    for (const bot of this.players) {
      if (!bot.isBot || this.botTimers.has(bot.id)) continue;
      const delay = this.engine.botDelay?.(this.state, bot.id, Date.now(), this.rng);
      if (delay == null) continue;
      this.botTimers.set(
        bot.id,
        setTimeout(() => {
          this.botTimers.delete(bot.id);
          if (this.over) return;
          this.move(bot.id, this.engine.botMove?.(this.state, bot.id, this.rng));
        }, delay),
      );
    }
  }

  private finish(winnerId: string | null, reason: ResultReason): void {
    this.over = true;
    if (this.deadlineTimer) clearTimeout(this.deadlineTimer);
    for (const t of this.botTimers.values()) clearTimeout(t);
    for (const t of this.dropTimers.values()) clearTimeout(t);

    const [a, b] = this.players as [MatchPlayer, MatchPlayer];
    const scoreOf = (p: MatchPlayer): 0 | 0.5 | 1 => (winnerId === null ? 0.5 : winnerId === p.id ? 1 : 0);
    const ratings: MatchResult['ratings'] = {};
    for (const [me, foe] of [
      [a, b],
      [b, a],
    ] as const) {
      const after = me.isBot ? me.rating : nextRating(me.rating, foe.rating, scoreOf(me));
      ratings[me.id] = { before: me.rating, after };
      if (!me.isBot) store.applyResult(me.id, this.gameId, after, scoreOf(me));
    }

    const result: MatchResult = { winnerId, reason, scores: this.engine.scores(this.state), ratings };
    store.saveMatch({
      id: this.id,
      gameId: this.gameId,
      players: this.players.map((p) => p.id),
      winnerId,
      reason,
      scores: result.scores,
      startedAt: this.startsAt,
      endedAt: Date.now(),
    });

    for (const p of this.humans) {
      this.host.send(p.id, { t: 'match.over', matchId: this.id, result, view: this.engine.view(this.state, p.id) });
    }
    this.host.matchEnded(this);
  }

  private sendFound(userId: string): void {
    this.host.send(userId, {
      t: 'match.found',
      matchId: this.id,
      gameId: this.gameId,
      players: this.players,
      startsAt: this.startsAt,
      setup: this.engine.setup(this.state, userId),
    });
  }

  private sendState(userId: string): void {
    if (userId.startsWith('bot:')) return;
    this.host.send(userId, { t: 'match.state', matchId: this.id, view: this.engine.view(this.state, userId) });
  }

  private broadcastState(): void {
    for (const p of this.humans) this.sendState(p.id);
  }
}
