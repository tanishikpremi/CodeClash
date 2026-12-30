import { createClient } from 'redis';
import { env } from './env.js';

export const redis = createClient({
  url: env.redisUrl,
  socket: {
    reconnectStrategy: (retries) => (retries > 3 ? false : Math.min(retries * 200, 1000)),
  },
});

redis.on('error', (err) => {
  // Keep Redis outages non-fatal during Phase 1 startup so the API still boots.
  console.warn('[redis] error:', err.message);
});

export async function connectRedis() {
  if (redis.isOpen) return;
  try {
    await redis.connect();
    console.log('[redis] connected');
  } catch (err) {
    console.warn('[redis] unavailable at startup:', err.message);
  }
}

export async function checkRedis() {
  if (!redis.isReady) {
    return { status: 'disconnected', message: 'Redis is not connected' };
  }

  try {
    const pong = await redis.ping();
    return { status: pong === 'PONG' ? 'connected' : 'degraded' };
  } catch (err) {
    return { status: 'disconnected', message: err.message || 'Redis ping failed' };
  }
}
