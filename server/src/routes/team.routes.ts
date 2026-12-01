import { UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { Request, Response, Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth, requireRole } from '../middleware/auth';

export const teamRouter = Router();

teamRouter.use(requireAuth);

const createMemberSchema = z.object({
  name: z.string().trim().min(1, 'Full name is required'),
  email: z.string().trim().email('Valid email address is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum([UserRole.MANAGER, UserRole.COUNSELOR]),
});

const updateMemberSchema = z.object({
  role: z.enum([UserRole.MANAGER, UserRole.COUNSELOR]).optional(),
  isActive: z.boolean().optional(),
});

teamRouter.get('/counselors', async (req: Request, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  try {
    const counselors = await prisma.user.findMany({
      where: {
        workspaceId: req.user.workspaceId,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
      orderBy: { name: 'asc' },
    });

    res.json({ counselors });
  } catch (error) {
    console.error('Fetch counselors error:', error);
    res.status(500).json({ error: 'Unable to load team members.' });
  }
});

teamRouter.get(
  '/members',
  requireRole(UserRole.SUPER_ADMIN, UserRole.MANAGER),
  async (req: Request, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    try {
      const members = await prisma.user.findMany({
        where: { workspaceId: req.user.workspaceId },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          avatarUrl: true,
          createdAt: true,
          _count: {
            select: {
              assignedLeads: true,
            },
          },
        },
        orderBy: [{ isActive: 'desc' }, { createdAt: 'asc' }],
      });

      res.json({ members });
    } catch (error) {
      console.error('Fetch team members error:', error);
      res.status(500).json({ error: 'Unable to load team members.' });
    }
  }
);

teamRouter.post(
  '/members',
  requireRole(UserRole.SUPER_ADMIN, UserRole.MANAGER),
  async (req: Request, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const parsed = createMemberSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.errors[0]?.message || 'Invalid team member payload.',
      });
      return;
    }

    const { name, email, password, role } = parsed.data;
    const normalizedEmail = email.toLowerCase();

    try {
      const existing = await prisma.user.findUnique({
        where: { email: normalizedEmail },
        select: { id: true },
      });

      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const passwordHash = await bcrypt.hash(password, 10);

      const member = await prisma.user.create({
        data: {
          workspaceId: req.user.workspaceId,
          name,
          email: normalizedEmail,
          passwordHash,
          role,
          isActive: true,
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          avatarUrl: true,
          createdAt: true,
          _count: {
            select: {
              assignedLeads: true,
            },
          },
        },
      });

      res.status(201).json({ member });
    } catch (error) {
      console.error('Create team member error:', error);
      res.status(500).json({ error: 'Unable to create team member.' });
    }
  }
);

teamRouter.patch(
  '/members/:userId',
  requireRole(UserRole.SUPER_ADMIN, UserRole.MANAGER),
  async (req: Request, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const parsed = updateMemberSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.errors[0]?.message || 'Invalid update payload.',
      });
      return;
    }

    const { role, isActive } = parsed.data;
    const targetUserId = req.params.userId;

    if (targetUserId === req.user.id && isActive === false) {
      res.status(400).json({ error: 'You cannot deactivate your own account.' });
      return;
    }

    try {
      const existing = await prisma.user.findFirst({
        where: {
          id: targetUserId,
          workspaceId: req.user.workspaceId,
        },
        select: {
          id: true,
          role: true,
        },
      });

      if (!existing) {
        res.status(404).json({ error: 'Team member not found.' });
        return;
      }

      if (
        existing.role === UserRole.SUPER_ADMIN &&
        req.user.role !== UserRole.SUPER_ADMIN
      ) {
        res.status(403).json({
          error: 'Only a Super Admin can modify a Super Admin account.',
        });
        return;
      }

      if (existing.role === UserRole.SUPER_ADMIN && role !== undefined) {
        res.status(400).json({
          error: 'Super Admin role cannot be reassigned here.',
        });
        return;
      }

      const member = await prisma.user.update({
        where: { id: existing.id },
        data: {
          ...(role !== undefined ? { role } : {}),
          ...(isActive !== undefined ? { isActive } : {}),
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          avatarUrl: true,
          createdAt: true,
          _count: {
            select: {
              assignedLeads: true,
            },
          },
        },
      });

      res.json({ member });
    } catch (error) {
      console.error('Update team member error:', error);
      res.status(500).json({ error: 'Unable to update team member.' });
    }
  }
);
