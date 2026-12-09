import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

export const DATA_DIR = join(root, 'data');
mkdirSync(DATA_DIR, { recursive: true });

const env = process.env;

export const config = {
  port: Number(env.PORT) || 8787,
  host: env.HOST || '127.0.0.1',
  isProd: env.NODE_ENV === 'production',
  sessionSecret: env.SESSION_SECRET || '',
  googleClientId: env.GOOGLE_CLIENT_ID || '',
  allowedOrigins: (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
};

const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

/** In development any localhost port may connect; in production only ALLOWED_ORIGINS. */
export const originAllowed = (origin: string): boolean =>
  config.allowedOrigins.includes(origin) || (!config.isProd && LOCAL_ORIGIN.test(origin));

/** Tunables for matchmaking and match lifecycle. */
export const tuning = {
  /** Countdown between "match found" and the first move. */
  countdownMs: 3500,
  /** How long a player waits in the quick queue before a bot steps in. */
  botAfterMs: 5000,
  /** A disconnected player forfeits after this long. */
  disconnectGraceMs: 15000,
  eloK: 32,
};
