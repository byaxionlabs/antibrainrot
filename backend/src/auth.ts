import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { SignJWT, createRemoteJWKSet, jwtVerify } from 'jose';
import { DATA_DIR, config } from './config';
import type { GoogleProfile } from './db';

export const SESSION_COOKIE = 'abr_sid';
const MAX_AGE_S = 60 * 60 * 24 * 180;

function loadSecret(): Uint8Array {
  if (config.sessionSecret) return new TextEncoder().encode(config.sessionSecret);
  if (config.isProd) throw new Error('SESSION_SECRET must be set in production');
  const file = join(DATA_DIR, 'session-secret');
  if (!existsSync(file)) writeFileSync(file, randomBytes(48).toString('hex'), { mode: 0o600 });
  return new TextEncoder().encode(readFileSync(file, 'utf8').trim());
}

const secret = loadSecret();

export async function setSession(reply: FastifyReply, userId: string): Promise<void> {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_S}s`)
    .sign(secret);
  reply.setCookie(SESSION_COOKIE, token, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProd,
    maxAge: MAX_AGE_S,
  });
}

export function clearSession(reply: FastifyReply): void {
  reply.clearCookie(SESSION_COOKIE, { path: '/' });
}

/** The user id from the session cookie, or null if absent or invalid. */
export async function sessionUserId(req: FastifyRequest): Promise<string | null> {
  const token = req.cookies[SESSION_COOKIE];
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ['HS256'] });
    return payload.sub ?? null;
  } catch {
    return null;
  }
}

const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

/** Verifies a Google Identity Services ID token and extracts the profile. */
export async function verifyGoogleCredential(credential: string): Promise<GoogleProfile> {
  const { payload } = await jwtVerify(credential, googleKeys, {
    issuer: ['https://accounts.google.com', 'accounts.google.com'],
    audience: config.googleClientId,
  });
  if (!payload.sub) throw new Error('Google token has no subject');
  const email = typeof payload.email === 'string' ? payload.email : null;
  const name = typeof payload.name === 'string' && payload.name.trim() ? payload.name.trim() : 'Player';
  return {
    sub: payload.sub,
    email,
    name: name.slice(0, 20),
    avatar: typeof payload.picture === 'string' ? payload.picture : null,
  };
}
