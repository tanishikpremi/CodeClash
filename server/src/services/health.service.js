import { checkDatabase } from '../config/db.js';
import { checkRedis } from '../config/redis.js';

export async function getHealthStatus() {
  const [database, redis] = await Promise.all([checkDatabase(), checkRedis()]);
  const allConnected = database.status === 'connected' && redis.status === 'connected';

  return {
    status: allConnected ? 'ok' : 'degraded',
    service: 'codeclash-server',
    timestamp: new Date().toISOString(),
    dependencies: {
      database,
      redis,
    },
  };
}
