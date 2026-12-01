import {
  ActivityType,
  ApplicationStatus,
  Prisma,
  UserRole,
} from '@prisma/client';
import { Request, Response, Router } from 'express';
import { z } from 'zod';
import { verifyLeadAccess } from '../lib/leadAccess';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';

export const applicationsRouter = Router();

applicationsRouter.use(requireAuth);

const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  DRAFT: 'Draft',
  SUBMITTED: 'Submitted',
  CONDITIONAL_OFFER: 'Conditional Offer',
  UNCONDITIONAL_OFFER: 'Unconditional Offer',
  VISA_APPROVED: 'Visa Approved',
  REJECTED: 'Rejected',
};

const nullableOptionalText = z.preprocess(
  (value) => {
    if (value === undefined) return undefined;
    if (value === null) return null;
    if (typeof value === 'string') return value.trim() || null;
    return value;
  },
  z.string().nullable().optional()
);

const nullableOptionalDate = z.preprocess(
  (value) => {
    if (value === undefined) return undefined;
    if (value === null) return null;
    if (typeof value === 'string') return value.trim() || null;
    return value;
  },
  z.string().nullable().optional()
);

const createApplicationSchema = z.object({
  universityName: z.string().trim().min(1, 'University name is required'),
  country: z.string().trim().min(1, 'Country is required'),
  programName: z.string().trim().min(1, 'Program name is required'),
  intake: z.string().trim().min(1, 'Intake is required'),
  status: z.nativeEnum(ApplicationStatus).optional(),
  tuitionFee: nullableOptionalText,
  appliedDate: nullableOptionalDate,
  notes: nullableOptionalText,
});

const updateApplicationSchema = z.object({
  universityName: z
    .string()
    .trim()
    .min(1, 'University name is required')
    .optional(),
  country: z.string().trim().min(1, 'Country is required').optional(),
  programName: z.string().trim().min(1, 'Program name is required').optional(),
  intake: z.string().trim().min(1, 'Intake is required').optional(),
  status: z.nativeEnum(ApplicationStatus).optional(),
  tuitionFee: nullableOptionalText,
  appliedDate: nullableOptionalDate,
  notes: nullableOptionalText,
});

applicationsRouter.get('/applications', async (req: Request, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { workspaceId, role, id: userId } = req.user;
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const statusParam =
    typeof req.query.status === 'string' ? req.query.status.trim() : '';
  const countryParam =
    typeof req.query.country === 'string' ? req.query.country.trim() : '';

  const leadScope: Prisma.LeadWhereInput =
    role === UserRole.COUNSELOR
      ? {
          workspaceId,
          OR: [{ assignedToId: userId }, { assignedToId: null }],
        }
      : { workspaceId };

  const filters: Prisma.ApplicationWhereInput[] = [
    { workspaceId },
    { lead: leadScope },
  ];

  if (
    statusParam &&
    Object.values(ApplicationStatus).includes(statusParam as ApplicationStatus)
  ) {
    filters.push({ status: statusParam as ApplicationStatus });
  }

  if (countryParam) {
    filters.push({
      country: { equals: countryParam, mode: 'insensitive' },
    });
  }

  if (search) {
    filters.push({
      OR: [
        { universityName: { contains: search, mode: 'insensitive' } },
        { programName: { contains: search, mode: 'insensitive' } },
        { lead: { fullName: { contains: search, mode: 'insensitive' } } },
      ],
    });
  }

  try {
    const [applications, countryRows] = await Promise.all([
      prisma.application.findMany({
        where: { AND: filters },
        include: {
          lead: {
            select: {
              id: true,
              fullName: true,
              phone: true,
              preferredCountry: true,
              assignedTo: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.application.findMany({
        where: { workspaceId, lead: leadScope },
        select: { country: true },
        distinct: ['country'],
        orderBy: { country: 'asc' },
      }),
    ]);

    const countries = countryRows
      .map((row) => row.country)
      .filter((country) => Boolean(country && country.trim()));

    res.json({ applications, countries });
  } catch (error) {
    console.error('Fetch applications error:', error);
    res.status(500).json({ error: 'Unable to load applications.' });
  }
});

applicationsRouter.post(
  '/leads/:id/applications',
  async (req: Request, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const access = await verifyLeadAccess(req.params.id, req.user);
    if (!access.lead) {
      res
        .status(access.errorStatus || 404)
        .json({ error: access.errorMessage || 'Student not found.' });
      return;
    }

    const parsed = createApplicationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error:
          parsed.error.errors[0]?.message || 'Invalid application payload.',
      });
      return;
    }

    const data = parsed.data;
    const { workspaceId, id: userId, name: userName } = req.user;

    let parsedAppliedDate: Date | null = null;
    if (data.appliedDate) {
      const date = new Date(data.appliedDate);
      if (Number.isNaN(date.getTime())) {
        res.status(400).json({ error: 'Invalid applied date.' });
        return;
      }
      parsedAppliedDate = date;
    }

    const status = data.status ?? ApplicationStatus.DRAFT;

    try {
      const application = await prisma.$transaction(async (tx) => {
        const created = await tx.application.create({
          data: {
            workspaceId,
            leadId: access.lead!.id,
            universityName: data.universityName,
            country: data.country,
            programName: data.programName,
            intake: data.intake,
            status,
            tuitionFee: data.tuitionFee ?? null,
            appliedDate: parsedAppliedDate,
            notes: data.notes ?? null,
          },
        });

        await tx.activityLog.create({
          data: {
            workspaceId,
            leadId: access.lead!.id,
            authorId: userId,
            type: ActivityType.NOTE,
            content: `University application added for ${data.universityName} (${data.programName}, ${data.intake}) [${APPLICATION_STATUS_LABELS[status]}] by ${userName}.`,
          },
        });

        return created;
      });

      res.status(201).json({ application });
    } catch (error) {
      console.error('Create application error:', error);
      res.status(500).json({ error: 'Unable to create application.' });
    }
  }
);

applicationsRouter.patch(
  '/applications/:appId',
  async (req: Request, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const parsed = updateApplicationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error:
          parsed.error.errors[0]?.message || 'Invalid application update.',
      });
      return;
    }

    const data = parsed.data;
    const { workspaceId, id: userId, name: userName } = req.user;

    let parsedAppliedDate: Date | null | undefined = undefined;
    if (data.appliedDate !== undefined) {
      if (data.appliedDate === null) {
        parsedAppliedDate = null;
      } else {
        const date = new Date(data.appliedDate);
        if (Number.isNaN(date.getTime())) {
          res.status(400).json({ error: 'Invalid applied date.' });
          return;
        }
        parsedAppliedDate = date;
      }
    }

    try {
      const existing = await prisma.application.findFirst({
        where: {
          id: req.params.appId,
          workspaceId,
        },
      });

      if (!existing) {
        res.status(404).json({ error: 'Application not found.' });
        return;
      }

      const access = await verifyLeadAccess(existing.leadId, req.user);
      if (!access.lead) {
        res
          .status(access.errorStatus || 403)
          .json({ error: access.errorMessage || 'Access denied.' });
        return;
      }

      const updated = await prisma.$transaction(async (tx) => {
        const app = await tx.application.update({
          where: { id: existing.id },
          data: {
            ...(data.universityName !== undefined
              ? { universityName: data.universityName }
              : {}),
            ...(data.country !== undefined ? { country: data.country } : {}),
            ...(data.programName !== undefined
              ? { programName: data.programName }
              : {}),
            ...(data.intake !== undefined ? { intake: data.intake } : {}),
            ...(data.status !== undefined ? { status: data.status } : {}),
            ...(data.tuitionFee !== undefined
              ? { tuitionFee: data.tuitionFee }
              : {}),
            ...(parsedAppliedDate !== undefined
              ? { appliedDate: parsedAppliedDate }
              : {}),
            ...(data.notes !== undefined ? { notes: data.notes } : {}),
          },
        });

        if (data.status !== undefined && data.status !== existing.status) {
          await tx.activityLog.create({
            data: {
              workspaceId,
              leadId: existing.leadId,
              authorId: userId,
              type: ActivityType.NOTE,
              content: `Application status for ${app.universityName} (${app.programName}) updated from ${APPLICATION_STATUS_LABELS[existing.status]} to ${APPLICATION_STATUS_LABELS[data.status]} by ${userName}.`,
            },
          });
        }

        return app;
      });

      res.json({ application: updated });
    } catch (error) {
      console.error('Update application error:', error);
      res.status(500).json({ error: 'Unable to update application.' });
    }
  }
);

applicationsRouter.delete(
  '/applications/:appId',
  async (req: Request, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const { workspaceId, id: userId, name: userName } = req.user;

    try {
      const existing = await prisma.application.findFirst({
        where: {
          id: req.params.appId,
          workspaceId,
        },
      });

      if (!existing) {
        res.status(404).json({ error: 'Application not found.' });
        return;
      }

      const access = await verifyLeadAccess(existing.leadId, req.user);
      if (!access.lead) {
        res
          .status(access.errorStatus || 403)
          .json({ error: access.errorMessage || 'Access denied.' });
        return;
      }

      await prisma.$transaction(async (tx) => {
        await tx.application.delete({
          where: { id: existing.id },
        });

        await tx.activityLog.create({
          data: {
            workspaceId,
            leadId: existing.leadId,
            authorId: userId,
            type: ActivityType.NOTE,
            content: `Application for ${existing.universityName} (${existing.programName}) removed by ${userName}.`,
          },
        });
      });

      res.json({ success: true });
    } catch (error) {
      console.error('Delete application error:', error);
      res.status(500).json({ error: 'Unable to delete application.' });
    }
  }
);
