import 'dotenv/config';

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL || '',
  sqlChallengeDatabaseUrl: process.env.SQL_CHALLENGE_DATABASE_URL || '',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-change-me-in-env',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  judge0ApiUrl: (process.env.JUDGE0_API_URL || 'https://ce.judge0.com').replace(/\/$/, ''),
  judge0ApiKey: process.env.JUDGE0_API_KEY || '',
  judge0ApiHost: process.env.JUDGE0_API_HOST || '',
  jdoodleApiUrl: (process.env.JDOODLE_API_URL || 'https://api.jdoodle.com/v1/execute').trim(),
  jdoodleClientId: (process.env.JDOODLE_CLIENT_ID || '').trim(),
  jdoodleClientSecret: (process.env.JDOODLE_CLIENT_SECRET || '').trim(),
};

if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'replace-with-a-long-random-secret') {
  console.warn('[env] JWT_SECRET is using a placeholder value. Set a strong secret in server/.env.');
}
