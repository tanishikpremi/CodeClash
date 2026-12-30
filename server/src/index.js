import http from 'http';
import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { connectRedis, redis } from './config/redis.js';
import { prisma } from './config/db.js';
import { closeSqlChallengePool } from './config/sqlDb.js';
import { initSockets } from './sockets/index.js';
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import profileRoutes from './routes/profile.routes.js';
import questionRoutes from './routes/question.routes.js';
import inviteRoutes from './routes/invite.routes.js';
import matchRoutes from './routes/match.routes.js';
import leaderboardRoutes from './routes/leaderboard.routes.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  }),
);
app.use(express.json());

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/invites', inviteRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/leaderboard', leaderboardRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const httpServer = http.createServer(app);
const io = initSockets(httpServer);
app.set('io', io);

async function start() {
  await connectRedis();
  httpServer.listen(env.port, () => {
    console.log(`[server] listening on http://localhost:${env.port}`);
  });
}

async function shutdown() {
  httpServer.close();
  await prisma.$disconnect().catch(() => {});
  await closeSqlChallengePool();
  if (redis.isOpen) await redis.quit().catch(() => {});
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

start();
