import type { ResultReason } from '../../../shared/protocol';

export type Rng = () => number;

export interface CreateContext {
  /** Player ids in seat order as matched. */
  players: string[];
  /** Server time at which play begins (after the countdown). */
  startsAt: number;
  rng: Rng;
}

export interface Outcome {
  over: boolean;
  /** null is a draw. Only meaningful when `over` is true. */
  winnerId?: string | null;
  reason?: ResultReason;
}

/**
 * A game, as the server sees it. The match room owns networking, timers,
 * ratings and persistence; an engine only owns rules. Engines hold no timers
 * and do no I/O, which keeps every game small and easy to test.
 *
 * To add a game: add it to shared/catalog.ts, implement this interface,
 * register it in games/index.ts, and add a client component in the frontend.
 */
export interface GameEngine<S = unknown> {
  id: string;
  create(ctx: CreateContext): S;
  /** Static data sent once with "match found". */
  setup(state: S, playerId: string): unknown;
  /** What this player may see right now. Hide secret information here. */
  view(state: S, playerId: string): unknown;
  /** Validate and apply a move. Return false to reject it. */
  move(state: S, playerId: string, move: unknown, now: number): boolean;
  outcome(state: S, now: number): Outcome;
  scores(state: S): Record<string, number>;
  /** Next server time at which `outcome` could change without a move. */
  nextDeadline(state: S): number | null;
  /** How long the bot waits before its next move, or null if it has nothing to do. */
  botDelay?(state: S, botId: string, now: number, rng: Rng): number | null;
  botMove?(state: S, botId: string, rng: Rng): unknown;
}

/** Small seeded PRNG so a match can be reproduced from its seed. */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const randInt = (rng: Rng, min: number, max: number): number =>
  min + Math.floor(rng() * (max - min + 1));

export const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null;
