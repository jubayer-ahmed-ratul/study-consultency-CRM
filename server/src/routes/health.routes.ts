import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';

export const healthRouter = Router();

healthRouter.get('/', async (_req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: 'ok',
      service: 'studysphere-crm-api',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Health check database error:', error);
    res.status(503).json({
      status: 'degraded',
      service: 'studysphere-crm-api',
      database: 'disconnected',
      timestamp: new Date().toISOString(),
    });
  }
});
