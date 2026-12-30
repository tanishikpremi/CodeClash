import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient();

export async function checkDatabase() {
  if (!process.env.DATABASE_URL) {
    return { status: 'not_configured', message: 'DATABASE_URL is not set' };
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    return { status: 'connected' };
  } catch (err) {
    return {
      status: 'disconnected',
      message: err.message?.split('\n')[0] || 'Database unreachable',
    };
  }
}
