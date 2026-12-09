import cookie from '@fastify/cookie';
import websocket from '@fastify/websocket';
import Fastify from 'fastify';
import { LIVE_GAMES } from '../../shared/catalog';
import { clearSession, sessionUserId, setSession, verifyGoogleCredential } from './auth';
import { config, originAllowed } from './config';
import { store } from './db';
import { cleanName } from './names';
import { Hub } from './realtime/hub';

const app = Fastify({ logger: { level: config.isProd ? 'info' : 'warn' }, bodyLimit: 16 * 1024 });
await app.register(cookie);
await app.register(websocket, { options: { maxPayload: 8 * 1024 } });

const hub = new Hub();

/** The signed-in or guest user for this request, if the cookie is valid. */
async function currentUser(req: Parameters<typeof sessionUserId>[0]) {
  const id = await sessionUserId(req);
  return id ? store.getUser(id) : null;
}

app.get('/api/config', async () => ({ googleClientId: config.googleClientId || null }));

// Returns who you are, creating a guest account on first visit.
app.post('/api/session', async (req, reply) => {
  let user = await currentUser(req);
  if (!user) {
    user = store.createGuest();
    await setSession(reply, user.id);
  }
  return { user };
});

app.post('/api/auth/google', async (req, reply) => {
  if (!config.googleClientId) return reply.code(503).send({ error: 'Google sign-in is not configured.' });
  const credential = (req.body as { credential?: unknown } | null)?.credential;
  if (typeof credential !== 'string') return reply.code(400).send({ error: 'Missing credential.' });

  let profile;
  try {
    profile = await verifyGoogleCredential(credential);
  } catch {
    return reply.code(401).send({ error: 'Google sign-in could not be verified.' });
  }
  const user = store.signInWithGoogle(profile, await sessionUserId(req));
  await setSession(reply, user.id);
  return { user };
});

app.post('/api/auth/logout', async (_req, reply) => {
  clearSession(reply);
  return { ok: true };
});

app.patch('/api/me', async (req, reply) => {
  const user = await currentUser(req);
  if (!user) return reply.code(401).send({ error: 'No session.' });
  const name = cleanName((req.body as { name?: unknown } | null)?.name);
  if (!name) return reply.code(400).send({ error: 'Names must be 2 to 20 characters.' });
  store.rename(user.id, name);
  return { user: { ...user, name } };
});

app.get('/api/me/ratings', async (req, reply) => {
  const user = await currentUser(req);
  if (!user) return reply.code(401).send({ error: 'No session.' });
  return { ratings: store.getRatings(user.id) };
});

app.get('/api/leaderboard/:gameId', async (req, reply) => {
  const { gameId } = req.params as { gameId: string };
  if (!LIVE_GAMES.some((g) => g.id === gameId)) return reply.code(404).send({ error: 'Unknown game.' });
  return { rows: store.leaderboard(gameId) };
});

app.get('/ws', { websocket: true }, async (socket, req) => {
  // Browsers send cookies on cross-site WebSocket handshakes, so check the origin.
  const origin = req.headers.origin;
  if (origin && !originAllowed(origin)) return socket.close(1008, 'origin');
  const user = await currentUser(req);
  if (!user) return socket.close(4401, 'no session');
  hub.connect(socket, user);
});

await app.listen({ port: config.port, host: config.host });
console.log(`backend listening on http://${config.host}:${config.port}`);
