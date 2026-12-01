import crypto from 'crypto';
import { UserRole } from '@prisma/client';
import { Request, Response, Router } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth, requireRole } from '../middleware/auth';

export const workspaceRouter = Router();

workspaceRouter.use(requireAuth);

workspaceRouter.get(
  '/webhook-info',
  requireRole(UserRole.SUPER_ADMIN, UserRole.MANAGER),
  async (req: Request, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    try {
      const workspace = await prisma.workspace.findUnique({
        where: { id: req.user.workspaceId },
        select: {
          webhookSecret: true,
        },
      });

      if (!workspace) {
        res.status(404).json({ error: 'Workspace not found.' });
        return;
      }

      res.json({
        webhookSecret: workspace.webhookSecret,
        endpointPath: '/api/webhooks/studysphere-lead',
      });
    } catch (error) {
      console.error('Fetch webhook info error:', error);
      res.status(500).json({ error: 'Unable to load webhook configuration.' });
    }
  }
);

workspaceRouter.patch(
  '/webhook-secret',
  requireRole(UserRole.SUPER_ADMIN),
  async (req: Request, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    try {
      const nextSecret = `whsec_${crypto.randomBytes(24).toString('hex')}`;
      const updated = await prisma.workspace.update({
        where: { id: req.user.workspaceId },
        data: { webhookSecret: nextSecret },
        select: { webhookSecret: true },
      });

      res.json({
        webhookSecret: updated.webhookSecret,
        endpointPath: '/api/webhooks/studysphere-lead',
      });
    } catch (error) {
      console.error('Rotate webhook secret error:', error);
      res.status(500).json({ error: 'Unable to rotate webhook secret.' });
    }
  }
);
