import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import { env } from './config/env';
import { applicationsRouter } from './routes/applications.routes';
import { authRouter } from './routes/auth.routes';
import { dashboardRouter } from './routes/dashboard.routes';
import { documentsRouter } from './routes/documents.routes';
import { healthRouter } from './routes/health.routes';
import { leadsRouter } from './routes/leads.routes';
import { teamRouter } from './routes/team.routes';
import { webhooksRouter } from './routes/webhooks.routes';
import { workspaceRouter } from './routes/workspace.routes';

export function createApp() {
  const app = express();

  const allowedOrigins = env.clientUrl
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const corsOptions: cors.CorsOptions = {
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }
      const normalizedOrigin = origin.replace(/\/+$/, '');
      if (allowedOrigins.includes(normalizedOrigin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-webhook-secret'],
  };

  app.use(cors(corsOptions));
  app.options('*', cors(corsOptions));
  app.use(express.json({ limit: '2mb' }));

  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/webhooks', webhooksRouter);
  app.use('/api/leads', leadsRouter);
  app.use('/api', documentsRouter);
  app.use('/api', applicationsRouter);
  app.use('/api/team', teamRouter);
  app.use('/api/workspace', workspaceRouter);

  app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: 'Route not found.' });
  });

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled server error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}
