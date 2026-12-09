import Database from 'better-sqlite3';
import { join } from 'node:path';
import { nanoid } from 'nanoid';
import { DEFAULT_RATING } from '../../shared/protocol';
import type { LeaderboardRow, PublicUser, RatingRow } from '../../shared/protocol';
import { DATA_DIR } from './config';
import { randomGuestName } from './names';

const db = new Database(join(DATA_DIR, 'app.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    avatar      TEXT,
    google_sub  TEXT UNIQUE,
    email       TEXT,
    is_guest    INTEGER NOT NULL DEFAULT 1,
    created_at  INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS ratings (
    user_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    game_id  TEXT NOT NULL,
    rating   INTEGER NOT NULL,
    played   INTEGER NOT NULL DEFAULT 0,
    wins     INTEGER NOT NULL DEFAULT 0,
    losses   INTEGER NOT NULL DEFAULT 0,
    draws    INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, game_id)
  );
  CREATE INDEX IF NOT EXISTS ratings_board ON ratings (game_id, rating DESC);
  CREATE TABLE IF NOT EXISTS matches (
    id         TEXT PRIMARY KEY,
    game_id    TEXT NOT NULL,
    players    TEXT NOT NULL,
    winner_id  TEXT,
    reason     TEXT NOT NULL,
    scores     TEXT NOT NULL,
    started_at INTEGER NOT NULL,
    ended_at   INTEGER NOT NULL
  );
`);

interface UserRow {
  id: string;
  name: string;
  avatar: string | null;
  google_sub: string | null;
  email: string | null;
  is_guest: number;
}

const toPublic = (r: UserRow): PublicUser => ({
  id: r.id,
  name: r.name,
  avatar: r.avatar,
  isGuest: r.is_guest === 1,
});

const q = {
  insertUser: db.prepare(
    `INSERT INTO users (id, name, avatar, google_sub, email, is_guest, created_at)
     VALUES (@id, @name, @avatar, @google_sub, @email, @is_guest, @created_at)`,
  ),
  userById: db.prepare<[string], UserRow>('SELECT * FROM users WHERE id = ?'),
  userBySub: db.prepare<[string], UserRow>('SELECT * FROM users WHERE google_sub = ?'),
  upgrade: db.prepare(
    `UPDATE users SET google_sub = @sub, email = @email, name = @name, avatar = @avatar, is_guest = 0
     WHERE id = @id AND is_guest = 1`,
  ),
  rename: db.prepare('UPDATE users SET name = ? WHERE id = ?'),
  rating: db.prepare<[string, string], { rating: number }>(
    'SELECT rating FROM ratings WHERE user_id = ? AND game_id = ?',
  ),
  ratings: db.prepare<[string], RatingRow>(
    `SELECT game_id AS gameId, rating, played, wins, losses, draws FROM ratings WHERE user_id = ?`,
  ),
  upsertRating: db.prepare(
    `INSERT INTO ratings (user_id, game_id, rating, played, wins, losses, draws)
     VALUES (@userId, @gameId, @rating, 1, @win, @loss, @draw)
     ON CONFLICT (user_id, game_id) DO UPDATE SET
       rating = @rating, played = played + 1,
       wins = wins + @win, losses = losses + @loss, draws = draws + @draw`,
  ),
  board: db.prepare<[string, number], UserRow & { rating: number; played: number; wins: number }>(
    `SELECT u.*, r.rating, r.played, r.wins FROM ratings r JOIN users u ON u.id = r.user_id
     WHERE r.game_id = ? ORDER BY r.rating DESC, r.played DESC LIMIT ?`,
  ),
  insertMatch: db.prepare(
    `INSERT INTO matches (id, game_id, players, winner_id, reason, scores, started_at, ended_at)
     VALUES (@id, @gameId, @players, @winnerId, @reason, @scores, @startedAt, @endedAt)`,
  ),
};

export interface GoogleProfile {
  sub: string;
  email: string | null;
  name: string;
  avatar: string | null;
}

export const store = {
  getUser(id: string): PublicUser | null {
    const row = q.userById.get(id);
    return row ? toPublic(row) : null;
  },

  createGuest(): PublicUser {
    const row: UserRow & { created_at: number } = {
      id: nanoid(16),
      name: randomGuestName(),
      avatar: null,
      google_sub: null,
      email: null,
      is_guest: 1,
      created_at: Date.now(),
    };
    q.insertUser.run(row);
    return toPublic(row);
  },

  /**
   * Sign in with Google. A returning Google user gets their existing account.
   * A first-time Google user keeps the guest they were playing as (and its
   * ratings) by upgrading it in place.
   */
  signInWithGoogle(profile: GoogleProfile, currentUserId: string | null): PublicUser {
    const existing = q.userBySub.get(profile.sub);
    if (existing) return toPublic(existing);

    if (currentUserId) {
      const changed = q.upgrade.run({ ...profile, id: currentUserId }).changes;
      if (changed) return toPublic(q.userById.get(currentUserId)!);
    }

    const row = {
      id: nanoid(16),
      name: profile.name,
      avatar: profile.avatar,
      google_sub: profile.sub,
      email: profile.email,
      is_guest: 0,
      created_at: Date.now(),
    };
    q.insertUser.run(row);
    return toPublic(row);
  },

  rename(id: string, name: string): void {
    q.rename.run(name, id);
  },

  getRating(userId: string, gameId: string): number {
    return q.rating.get(userId, gameId)?.rating ?? DEFAULT_RATING;
  },

  getRatings(userId: string): RatingRow[] {
    return q.ratings.all(userId);
  },

  applyResult(userId: string, gameId: string, rating: number, score: 0 | 0.5 | 1): void {
    q.upsertRating.run({
      userId,
      gameId,
      rating,
      win: score === 1 ? 1 : 0,
      loss: score === 0 ? 1 : 0,
      draw: score === 0.5 ? 1 : 0,
    });
  },

  leaderboard(gameId: string, limit = 50): LeaderboardRow[] {
    return q.board.all(gameId, limit).map((r, i) => ({
      rank: i + 1,
      user: toPublic(r),
      rating: r.rating,
      played: r.played,
      wins: r.wins,
    }));
  },

  saveMatch(m: {
    id: string;
    gameId: string;
    players: string[];
    winnerId: string | null;
    reason: string;
    scores: Record<string, number>;
    startedAt: number;
    endedAt: number;
  }): void {
    q.insertMatch.run({ ...m, players: JSON.stringify(m.players), scores: JSON.stringify(m.scores) });
  },
};
