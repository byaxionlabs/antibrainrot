// Wire protocol shared by the server and the client. All timestamps are
// server epoch milliseconds; the client converts with its measured clock offset.

export interface PublicUser {
  id: string;
  name: string;
  avatar: string | null;
  isGuest: boolean;
}

export interface MatchPlayer {
  id: string;
  name: string;
  avatar: string | null;
  rating: number;
  isBot: boolean;
}

export type ResultReason = 'score' | 'line' | 'draw' | 'timeout' | 'resign' | 'disconnect';

export interface MatchResult {
  /** null means a draw. */
  winnerId: string | null;
  reason: ResultReason;
  scores: Record<string, number>;
  ratings: Record<string, { before: number; after: number }>;
}

export interface Presence {
  online: number;
  playing: number;
}

export type ClientMsg =
  | { t: 'ping'; ts: number }
  | { t: 'queue.join'; gameId: string }
  | { t: 'room.create'; gameId: string }
  | { t: 'room.join'; code: string }
  | { t: 'queue.leave' }
  | { t: 'match.move'; matchId: string; move: unknown }
  | { t: 'match.resign'; matchId: string };

export type ServerMsg =
  | { t: 'pong'; ts: number; now: number }
  | { t: 'hello'; user: PublicUser; presence: Presence }
  | { t: 'presence'; presence: Presence }
  | { t: 'queue.waiting'; gameId: string; code: string | null }
  | { t: 'queue.left' }
  | {
      t: 'match.found';
      matchId: string;
      gameId: string;
      players: MatchPlayer[];
      startsAt: number;
      /** Static per-match data from the game engine (questions, board size...). */
      setup: unknown;
    }
  | { t: 'match.state'; matchId: string; view: unknown }
  | { t: 'match.over'; matchId: string; result: MatchResult; view: unknown }
  | { t: 'error'; code: string; message: string };

export interface RatingRow {
  gameId: string;
  rating: number;
  played: number;
  wins: number;
  losses: number;
  draws: number;
}

export interface LeaderboardRow {
  rank: number;
  user: PublicUser;
  rating: number;
  played: number;
  wins: number;
}

export const DEFAULT_RATING = 1000;
