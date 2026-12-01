import {
  ActivityType,
  LeadSource,
  LeadStage,
  Prisma,
  UserRole,
} from '@prisma/client';
import { Request, Response, Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';

export const leadsRouter = Router();

leadsRouter.use(requireAuth);

const STAGE_LABELS: Record<LeadStage, string> = {
  NEW_LEAD: 'New Lead',
  COUNSELED: 'Counseled',
  DOCS_COLLECTED: 'Docs Collected',
  APPLIED: 'Applied',
  OFFER_RECEIVED: 'Offer Received',
  VISA_FILED: 'Visa Filed',
  ENROLLED: 'Enrolled',
  LOST: 'Lost',
};

const optionalText = z.preprocess(
  (value) => (typeof value === 'string' ? value.trim() || undefined : undefined),
  z.string().optional()
);

const optionalEmail = z.preprocess(
  (value) => (typeof value === 'string' ? value.trim() || undefined : undefined),
  z.string().email('Valid email address is required').optional()
);

const createLeadSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required'),
  phone: z.string().trim().min(1, 'Phone number is required'),
  email: optionalEmail,
  whatsapp: optionalText,
  city: optionalText,
  preferredCountry: optionalText,
  preferredIntake: optionalText,
  studyLevel: optionalText,
  academicSummary: optionalText,
  englishTest: optionalText,
  englishScore: optionalText,
  estimatedBudget: optionalText,
  source: z.nativeEnum(LeadSource).optional(),
  assignedToId: z
    .preprocess(
      (value) => (typeof value === 'string' ? value.trim() || null : value),
      z.string().nullable().optional()
    ),
  nextFollowUpAt: optionalText,
  note: optionalText,
});

const assignLeadSchema = z.object({
  assignedToId: z
    .string()
    .trim()
    .min(1, 'Invalid counselor ID')
    .nullable(),
});

const updateStageSchema = z.object({
  stage: z.nativeEnum(LeadStage, {
    errorMap: () => ({ message: 'Invalid lead stage.' }),
  }),
});

function normalizePhone(phone: string): string {
  return phone.replace(/[\s-]+/g, '').trim();
}

function buildBaseScope(
  workspaceId: string,
  role: UserRole,
  userId: string
): Prisma.LeadWhereInput {
  return role === UserRole.COUNSELOR
    ? {
        workspaceId,
        OR: [{ assignedToId: userId }, { assignedToId: null }],
      }
    : { workspaceId };
}

function buildLeadFilters(
  baseScope: Prisma.LeadWhereInput,
  query: Request['query'],
  options: { includeStage?: boolean } = {}
): Prisma.LeadWhereInput {
  const search = typeof query.search === 'string' ? query.search.trim() : '';
  const stageParam = typeof query.stage === 'string' ? query.stage.trim() : '';
  const sourceParam = typeof query.source === 'string' ? query.source.trim() : '';
  const countryParam =
    typeof query.preferredCountry === 'string'
      ? query.preferredCountry.trim()
      : '';
  const assignedToIdParam =
    typeof query.assignedToId === 'string' ? query.assignedToId.trim() : '';
  const unassignedParam = query.unassigned === 'true';

  const filters: Prisma.LeadWhereInput[] = [baseScope];

  if (search) {
    const normalizedSearchPhone = normalizePhone(search);
    const searchOr: Prisma.LeadWhereInput[] = [
      { fullName: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
      { phone: { contains: search, mode: 'insensitive' } },
    ];
    if (normalizedSearchPhone && normalizedSearchPhone !== search) {
      searchOr.push({
        phone: { contains: normalizedSearchPhone, mode: 'insensitive' },
      });
    }
    filters.push({ OR: searchOr });
  }

  if (
    options.includeStage &&
    stageParam &&
    Object.values(LeadStage).includes(stageParam as LeadStage)
  ) {
    filters.push({ stage: stageParam as LeadStage });
  }

  if (sourceParam && Object.values(LeadSource).includes(sourceParam as LeadSource)) {
    filters.push({ source: sourceParam as LeadSource });
  }

  if (countryParam) {
    filters.push({
      preferredCountry: { equals: countryParam, mode: 'insensitive' },
    });
  }

  if (unassignedParam) {
    filters.push({ assignedToId: null });
  } else if (assignedToIdParam) {
    filters.push({ assignedToId: assignedToIdParam });
  }

  return { AND: filters };
}

const LEAD_INCLUDE = {
  assignedTo: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
  _count: {
    select: {
      documents: true,
      applications: true,
    },
  },
} satisfies Prisma.LeadInclude;

leadsRouter.get('/', async (req: Request, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { workspaceId, role, id: userId } = req.user;

  const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(String(req.query.limit || '20'), 10) || 20)
  );
  const sortOrder: Prisma.SortOrder =
    req.query.sortOrder === 'asc' ? 'asc' : 'desc';

  const baseScope = buildBaseScope(workspaceId, role, userId);
  const where = buildLeadFilters(baseScope, req.query, { includeStage: true });

  try {
    const [leads, total, countryRows] = await Promise.all([
      prisma.lead.findMany({
        where,
        include: LEAD_INCLUDE,
        orderBy: { createdAt: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.lead.count({ where }),
      prisma.lead.findMany({
        where: baseScope,
        select: { preferredCountry: true },
        distinct: ['preferredCountry'],
        orderBy: { preferredCountry: 'asc' },
      }),
    ]);

    const countries = countryRows
      .map((row) => row.preferredCountry)
      .filter((country) => Boolean(country && country.trim()));

    res.json({
      leads,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      countries,
    });
  } catch (error) {
    console.error('Fetch leads error:', error);
    res.status(500).json({ error: 'Unable to load leads.' });
  }
});

leadsRouter.get('/pipeline', async (req: Request, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { workspaceId, role, id: userId } = req.user;
  const baseScope = buildBaseScope(workspaceId, role, userId);
  const where = buildLeadFilters(baseScope, req.query, { includeStage: false });

  try {
    const [leads, countryRows] = await Promise.all([
      prisma.lead.findMany({
        where,
        include: LEAD_INCLUDE,
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.lead.findMany({
        where: baseScope,
        select: { preferredCountry: true },
        distinct: ['preferredCountry'],
        orderBy: { preferredCountry: 'asc' },
      }),
    ]);

    const stages = Object.values(LeadStage).reduce(
      (acc, stage) => {
        acc[stage] = [];
        return acc;
      },
      {} as Record<LeadStage, typeof leads>
    );

    const counts = Object.values(LeadStage).reduce(
      (acc, stage) => {
        acc[stage] = 0;
        return acc;
      },
      {} as Record<LeadStage, number>
    );

    for (const lead of leads) {
      stages[lead.stage].push(lead);
      counts[lead.stage] += 1;
    }

    const countries = countryRows
      .map((row) => row.preferredCountry)
      .filter((country) => Boolean(country && country.trim()));

    const activeCount = leads.length - counts[LeadStage.LOST];

    res.json({
      stages,
      counts,
      totalCount: leads.length,
      activeCount,
      countries,
    });
  } catch (error) {
    console.error('Fetch pipeline error:', error);
    res.status(500).json({ error: 'Unable to load pipeline.' });
  }
});

leadsRouter.post('/', async (req: Request, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const parsed = createLeadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.errors[0]?.message || 'Invalid lead payload.',
    });
    return;
  }

  const data = parsed.data;
  const { workspaceId, role, id: userId, name: userName } = req.user;
  const assignedToId = data.assignedToId ?? null;

  if (assignedToId && role === UserRole.COUNSELOR && assignedToId !== userId) {
    res.status(403).json({
      error: 'Counselors can only assign newly created leads to themselves.',
    });
    return;
  }

  let parsedFollowUpDate: Date | null = null;
  if (data.nextFollowUpAt) {
    const date = new Date(data.nextFollowUpAt);
    if (Number.isNaN(date.getTime())) {
      res.status(400).json({ error: 'Invalid follow-up date.' });
      return;
    }
    parsedFollowUpDate = date;
  }

  try {
    if (assignedToId) {
      const assignee = await prisma.user.findFirst({
        where: {
          id: assignedToId,
          workspaceId,
          isActive: true,
        },
        select: { id: true },
      });
      if (!assignee) {
        res.status(400).json({ error: 'Selected counselor was not found.' });
        return;
      }
    }

    const normalizedPhone = normalizePhone(data.phone);
    const normalizedEmail = data.email ? data.email.toLowerCase() : null;

    const lead = await prisma.$transaction(async (tx) => {
      const created = await tx.lead.create({
        data: {
          workspaceId,
          fullName: data.fullName,
          email: normalizedEmail,
          phone: normalizedPhone,
          whatsapp: data.whatsapp ? normalizePhone(data.whatsapp) : normalizedPhone,
          city: data.city ?? null,
          preferredCountry: data.preferredCountry ?? 'Undecided',
          preferredIntake: data.preferredIntake ?? null,
          studyLevel: data.studyLevel ?? null,
          academicSummary: data.academicSummary ?? null,
          englishTest: data.englishTest ?? null,
          englishScore: data.englishScore ?? null,
          estimatedBudget: data.estimatedBudget ?? null,
          source: data.source ?? LeadSource.WALK_IN,
          stage: LeadStage.NEW_LEAD,
          assignedToId,
          nextFollowUpAt: parsedFollowUpDate,
        },
        include: LEAD_INCLUDE,
      });

      await tx.activityLog.create({
        data: {
          workspaceId,
          leadId: created.id,
          authorId: userId,
          type: ActivityType.NOTE,
          content: data.note
            ? data.note
            : `Lead added manually by ${userName}.`,
        },
      });

      return created;
    });

    res.status(201).json({ lead });
  } catch (error) {
    console.error('Create lead error:', error);
    res.status(500).json({ error: 'Unable to create lead.' });
  }
});

leadsRouter.patch('/:id/assign', async (req: Request, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const parsed = assignLeadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.errors[0]?.message || 'Invalid assignment payload.',
    });
    return;
  }

  const { workspaceId, role, id: userId, name: userName } = req.user;
  const { assignedToId } = parsed.data;

  try {
    const existingLead = await prisma.lead.findFirst({
      where: {
        id: req.params.id,
        workspaceId,
      },
      include: {
        assignedTo: {
          select: { id: true, name: true },
        },
      },
    });

    if (!existingLead) {
      res.status(404).json({ error: 'Lead not found.' });
      return;
    }

    if (role === UserRole.COUNSELOR) {
      const canSelfAssign =
        existingLead.assignedToId === null && assignedToId === userId;
      if (!canSelfAssign) {
        res.status(403).json({
          error: 'Counselors can only claim unassigned leads for themselves.',
        });
        return;
      }
    }

    let assigneeName: string | null = null;
    if (assignedToId !== null) {
      const assignee = await prisma.user.findFirst({
        where: {
          id: assignedToId,
          workspaceId,
          isActive: true,
        },
        select: { id: true, name: true },
      });

      if (!assignee) {
        res.status(400).json({ error: 'Selected counselor was not found.' });
        return;
      }
      assigneeName = assignee.name;
    }

    const updatedLead = await prisma.$transaction(async (tx) => {
      const lead = await tx.lead.update({
        where: { id: existingLead.id },
        data: { assignedToId },
        include: LEAD_INCLUDE,
      });

      const content = assigneeName
        ? `Lead assigned to ${assigneeName} by ${userName}.`
        : `Lead unassigned (previously ${existingLead.assignedTo?.name ?? 'assigned'}) by ${userName}.`;

      await tx.activityLog.create({
        data: {
          workspaceId,
          leadId: existingLead.id,
          authorId: userId,
          type: ActivityType.ASSIGNMENT,
          content,
        },
      });

      return lead;
    });

    res.json({ lead: updatedLead });
  } catch (error) {
    console.error('Assign lead error:', error);
    res.status(500).json({ error: 'Unable to update counselor assignment.' });
  }
});

leadsRouter.patch('/:id/stage', async (req: Request, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const parsed = updateStageSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.errors[0]?.message || 'Invalid stage payload.',
    });
    return;
  }

  const { workspaceId, role, id: userId, name: userName } = req.user;
  const { stage } = parsed.data;

  try {
    const existingLead = await prisma.lead.findFirst({
      where: {
        id: req.params.id,
        workspaceId,
      },
    });

    if (!existingLead) {
      res.status(404).json({ error: 'Lead not found.' });
      return;
    }

    if (
      role === UserRole.COUNSELOR &&
      existingLead.assignedToId !== null &&
      existingLead.assignedToId !== userId
    ) {
      res.status(403).json({
        error: 'You do not have permission to update this lead.',
      });
      return;
    }

    if (existingLead.stage === stage) {
      const current = await prisma.lead.findFirst({
        where: { id: existingLead.id, workspaceId },
        include: LEAD_INCLUDE,
      });
      res.json({ lead: current });
      return;
    }

    const updatedLead = await prisma.$transaction(async (tx) => {
      const lead = await tx.lead.update({
        where: { id: existingLead.id },
        data: { stage },
        include: LEAD_INCLUDE,
      });

      await tx.activityLog.create({
        data: {
          workspaceId,
          leadId: existingLead.id,
          authorId: userId,
          type: ActivityType.STAGE_CHANGE,
          content: `Stage changed from ${STAGE_LABELS[existingLead.stage]} to ${STAGE_LABELS[stage]} by ${userName}.`,
        },
      });

      return lead;
    });

    res.json({ lead: updatedLead });
  } catch (error) {
    console.error('Update lead stage error:', error);
    res.status(500).json({ error: 'Unable to update lead stage.' });
  }
});

const nullableOptionalText = z.preprocess(
  (value) => {
    if (value === undefined) return undefined;
    if (value === null) return null;
    if (typeof value === 'string') return value.trim() || null;
    return value;
  },
  z.string().nullable().optional()
);

const nullableOptionalEmail = z.preprocess(
  (value) => {
    if (value === undefined) return undefined;
    if (value === null) return null;
    if (typeof value === 'string') return value.trim().toLowerCase() || null;
    return value;
  },
  z.string().email('Valid email address is required').nullable().optional()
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

const updateLeadProfileSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required').optional(),
  email: nullableOptionalEmail,
  phone: z.string().trim().min(1, 'Phone number is required').optional(),
  whatsapp: nullableOptionalText,
  city: nullableOptionalText,
  preferredCountry: z.string().trim().min(1, 'Preferred country is required').optional(),
  preferredIntake: nullableOptionalText,
  studyLevel: nullableOptionalText,
  academicSummary: nullableOptionalText,
  englishTest: nullableOptionalText,
  englishScore: nullableOptionalText,
  estimatedBudget: nullableOptionalText,
  stage: z.nativeEnum(LeadStage).optional(),
  assignedToId: z
    .preprocess(
      (value) => {
        if (value === undefined) return undefined;
        if (value === null) return null;
        if (typeof value === 'string') return value.trim() || null;
        return value;
      },
      z.string().nullable().optional()
    ),
  nextFollowUpAt: nullableOptionalDate,
});

const createActivitySchema = z.object({
  type: z.enum(['NOTE', 'CALL', 'MEETING']),
  content: z.string().trim().min(1, 'Activity content is required'),
  nextFollowUpAt: nullableOptionalDate,
});

const LEAD_360_INCLUDE = {
  assignedTo: {
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  },
  activityLogs: {
    orderBy: { createdAt: 'desc' },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          role: true,
        },
      },
    },
  },
  documents: {
    orderBy: { createdAt: 'desc' },
  },
  applications: {
    orderBy: { createdAt: 'desc' },
  },
  _count: {
    select: {
      documents: true,
      applications: true,
    },
  },
} satisfies Prisma.LeadInclude;

type Lead360Record = Prisma.LeadGetPayload<{
  include: typeof LEAD_360_INCLUDE;
}>;

function serializeLead360(lead: Lead360Record) {
  const { activityLogs, ...rest } = lead;
  return {
    ...rest,
    activities: activityLogs,
  };
}

function formatFollowUpLabel(date: Date): string {
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

leadsRouter.get('/:id', async (req: Request, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { workspaceId, role, id: userId } = req.user;

  try {
    const lead = await prisma.lead.findFirst({
      where: {
        id: req.params.id,
        workspaceId,
      },
      include: LEAD_360_INCLUDE,
    });

    if (!lead) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }

    if (
      role === UserRole.COUNSELOR &&
      lead.assignedToId !== null &&
      lead.assignedToId !== userId
    ) {
      res.status(403).json({
        error: 'You do not have permission to view this student.',
      });
      return;
    }

    res.json({ lead: serializeLead360(lead) });
  } catch (error) {
    console.error('Fetch single lead error:', error);
    res.status(500).json({ error: 'Unable to load student profile.' });
  }
});

leadsRouter.patch('/:id', async (req: Request, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const parsed = updateLeadProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.errors[0]?.message || 'Invalid student update payload.',
    });
    return;
  }

  const data = parsed.data;
  const { workspaceId, role, id: userId, name: userName } = req.user;

  try {
    const existingLead = await prisma.lead.findFirst({
      where: {
        id: req.params.id,
        workspaceId,
      },
      include: {
        assignedTo: {
          select: { id: true, name: true },
        },
      },
    });

    if (!existingLead) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }

    if (
      role === UserRole.COUNSELOR &&
      existingLead.assignedToId !== null &&
      existingLead.assignedToId !== userId
    ) {
      res.status(403).json({
        error: 'You do not have permission to update this student.',
      });
      return;
    }

    let parsedFollowUpDate: Date | null | undefined = undefined;
    if (data.nextFollowUpAt !== undefined) {
      if (data.nextFollowUpAt === null) {
        parsedFollowUpDate = null;
      } else {
        const date = new Date(data.nextFollowUpAt);
        if (Number.isNaN(date.getTime())) {
          res.status(400).json({ error: 'Invalid follow-up date.' });
          return;
        }
        parsedFollowUpDate = date;
      }
    }

    let nextAssigneeName: string | null = null;
    const isAssignmentChanging =
      data.assignedToId !== undefined &&
      data.assignedToId !== existingLead.assignedToId;

    if (isAssignmentChanging) {
      if (role === UserRole.COUNSELOR) {
        const canSelfClaim =
          existingLead.assignedToId === null && data.assignedToId === userId;
        if (!canSelfClaim) {
          res.status(403).json({
            error: 'Only managers or admins can reassign students.',
          });
          return;
        }
      }

      if (data.assignedToId !== null && data.assignedToId !== undefined) {
        const assignee = await prisma.user.findFirst({
          where: {
            id: data.assignedToId,
            workspaceId,
            isActive: true,
          },
          select: { id: true, name: true },
        });

        if (!assignee) {
          res.status(400).json({ error: 'Selected counselor was not found.' });
          return;
        }
        nextAssigneeName = assignee.name;
      }
    }

    const updateData: Prisma.LeadUpdateInput = {};
    if (data.fullName !== undefined) updateData.fullName = data.fullName;
    if (data.email !== undefined) updateData.email = data.email;
    if (data.phone !== undefined) updateData.phone = normalizePhone(data.phone);
    if (data.whatsapp !== undefined) {
      updateData.whatsapp = data.whatsapp ? normalizePhone(data.whatsapp) : null;
    }
    if (data.city !== undefined) updateData.city = data.city;
    if (data.preferredCountry !== undefined) {
      updateData.preferredCountry = data.preferredCountry;
    }
    if (data.preferredIntake !== undefined) {
      updateData.preferredIntake = data.preferredIntake;
    }
    if (data.studyLevel !== undefined) updateData.studyLevel = data.studyLevel;
    if (data.academicSummary !== undefined) {
      updateData.academicSummary = data.academicSummary;
    }
    if (data.englishTest !== undefined) updateData.englishTest = data.englishTest;
    if (data.englishScore !== undefined) updateData.englishScore = data.englishScore;
    if (data.estimatedBudget !== undefined) {
      updateData.estimatedBudget = data.estimatedBudget;
    }
    if (data.stage !== undefined) updateData.stage = data.stage;
    if (data.assignedToId !== undefined) {
      updateData.assignedTo =
        data.assignedToId === null
          ? { disconnect: true }
          : { connect: { id: data.assignedToId } };
    }
    if (parsedFollowUpDate !== undefined) {
      updateData.nextFollowUpAt = parsedFollowUpDate;
    }

    const updatedLead = await prisma.$transaction(async (tx) => {
      await tx.lead.update({
        where: { id: existingLead.id },
        data: updateData,
      });

      const logsToCreate: Prisma.ActivityLogCreateManyInput[] = [];

      if (data.stage !== undefined && data.stage !== existingLead.stage) {
        logsToCreate.push({
          workspaceId,
          leadId: existingLead.id,
          authorId: userId,
          type: ActivityType.STAGE_CHANGE,
          content: `Stage changed from ${STAGE_LABELS[existingLead.stage]} to ${STAGE_LABELS[data.stage]} by ${userName}.`,
        });
      }

      if (isAssignmentChanging) {
        logsToCreate.push({
          workspaceId,
          leadId: existingLead.id,
          authorId: userId,
          type: ActivityType.ASSIGNMENT,
          content: nextAssigneeName
            ? `Student assigned to ${nextAssigneeName} by ${userName}.`
            : `Student unassigned (previously ${existingLead.assignedTo?.name ?? 'assigned'}) by ${userName}.`,
        });
      }

      if (parsedFollowUpDate !== undefined) {
        const previousTime = existingLead.nextFollowUpAt?.getTime() ?? null;
        const nextTime = parsedFollowUpDate?.getTime() ?? null;
        if (previousTime !== nextTime) {
          logsToCreate.push({
            workspaceId,
            leadId: existingLead.id,
            authorId: userId,
            type: ActivityType.NOTE,
            content: parsedFollowUpDate
              ? `Next follow-up scheduled for ${formatFollowUpLabel(parsedFollowUpDate)} by ${userName}.`
              : `Next follow-up date cleared by ${userName}.`,
          });
        }
      }

      if (logsToCreate.length > 0) {
        await tx.activityLog.createMany({ data: logsToCreate });
      }

      return tx.lead.findFirstOrThrow({
        where: { id: existingLead.id, workspaceId },
        include: LEAD_360_INCLUDE,
      });
    });

    res.json({ lead: serializeLead360(updatedLead) });
  } catch (error) {
    console.error('Update lead profile error:', error);
    res.status(500).json({ error: 'Unable to update student profile.' });
  }
});

leadsRouter.post('/:id/activities', async (req: Request, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const parsed = createActivitySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.errors[0]?.message || 'Invalid activity payload.',
    });
    return;
  }

  const { type, content, nextFollowUpAt } = parsed.data;
  const { workspaceId, role, id: userId } = req.user;

  let parsedFollowUpDate: Date | null | undefined = undefined;
  if (nextFollowUpAt !== undefined) {
    if (nextFollowUpAt === null) {
      parsedFollowUpDate = null;
    } else {
      const date = new Date(nextFollowUpAt);
      if (Number.isNaN(date.getTime())) {
        res.status(400).json({ error: 'Invalid follow-up date.' });
        return;
      }
      parsedFollowUpDate = date;
    }
  }

  try {
    const existingLead = await prisma.lead.findFirst({
      where: {
        id: req.params.id,
        workspaceId,
      },
      select: {
        id: true,
        assignedToId: true,
      },
    });

    if (!existingLead) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }

    if (
      role === UserRole.COUNSELOR &&
      existingLead.assignedToId !== null &&
      existingLead.assignedToId !== userId
    ) {
      res.status(403).json({
        error: 'You do not have permission to log activities for this student.',
      });
      return;
    }

    const result = await prisma.$transaction(async (tx) => {
      const activity = await tx.activityLog.create({
        data: {
          workspaceId,
          leadId: existingLead.id,
          authorId: userId,
          type: type as ActivityType,
          content,
        },
        include: {
          author: {
            select: {
              id: true,
              name: true,
              role: true,
            },
          },
        },
      });

      if (parsedFollowUpDate !== undefined) {
        await tx.lead.update({
          where: { id: existingLead.id },
          data: { nextFollowUpAt: parsedFollowUpDate },
        });
      }

      const lead = await tx.lead.findFirstOrThrow({
        where: { id: existingLead.id, workspaceId },
        include: LEAD_360_INCLUDE,
      });

      return { activity, lead };
    });

    res.status(201).json({
      activity: result.activity,
      lead: serializeLead360(result.lead),
    });
  } catch (error) {
    console.error('Create activity error:', error);
    res.status(500).json({ error: 'Unable to log activity.' });
  }
});
