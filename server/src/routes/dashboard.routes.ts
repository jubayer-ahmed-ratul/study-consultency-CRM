import { ApplicationStatus, DocumentStatus, LeadStage, Prisma, UserRole } from '@prisma/client';
import { Request, Response, Router } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';

export const dashboardRouter = Router();

dashboardRouter.use(requireAuth);

const FOLLOW_UP_SELECT = {
  id: true,
  fullName: true,
  phone: true,
  whatsapp: true,
  preferredCountry: true,
  stage: true,
  nextFollowUpAt: true,
  assignedTo: {
    select: {
      id: true,
      name: true,
    },
  },
} satisfies Prisma.LeadSelect;

dashboardRouter.get('/', async (req: Request, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { workspaceId, role, id: userId } = req.user;
  const isAdminOrManager =
    role === UserRole.SUPER_ADMIN || role === UserRole.MANAGER;

  const leadScope: Prisma.LeadWhereInput =
    role === UserRole.COUNSELOR
      ? {
          workspaceId,
          OR: [{ assignedToId: userId }, { assignedToId: null }],
        }
      : { workspaceId };

  const activeStageFilter: Prisma.LeadWhereInput = {
    stage: { notIn: [LeadStage.ENROLLED, LeadStage.LOST] },
  };

  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    0,
    0,
    0
  );
  const endOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59,
    999
  );
  const sevenDaysOut = new Date(
    endOfToday.getTime() + 7 * 24 * 60 * 60 * 1000
  );

  try {
    const [
      totalLeads,
      activePipelineCount,
      enrolledCount,
      offersCount,
      verifiedDocsCount,
      unassignedLeadsCount,
      overdueFollowUps,
      todayFollowUps,
      upcomingFollowUps,
      stageGroups,
      countryGroups,
      counselorRows,
    ] = await Promise.all([
      prisma.lead.count({ where: leadScope }),
      prisma.lead.count({ where: { AND: [leadScope, activeStageFilter] } }),
      prisma.lead.count({
        where: { AND: [leadScope, { stage: LeadStage.ENROLLED }] },
      }),
      prisma.application.count({
        where: {
          workspaceId,
          lead: leadScope,
          status: {
            in: [
              ApplicationStatus.CONDITIONAL_OFFER,
              ApplicationStatus.UNCONDITIONAL_OFFER,
            ],
          },
        },
      }),
      prisma.studentDocument.count({
        where: {
          workspaceId,
          lead: leadScope,
          status: DocumentStatus.VERIFIED,
        },
      }),
      isAdminOrManager
        ? prisma.lead.count({
            where: { workspaceId, assignedToId: null },
          })
        : Promise.resolve(0),
      prisma.lead.findMany({
        where: {
          AND: [
            leadScope,
            activeStageFilter,
            { nextFollowUpAt: { lt: now } },
          ],
        },
        select: FOLLOW_UP_SELECT,
        orderBy: { nextFollowUpAt: 'asc' },
        take: 10,
      }),
      prisma.lead.findMany({
        where: {
          AND: [
            leadScope,
            activeStageFilter,
            {
              nextFollowUpAt: {
                gte: startOfToday,
                lte: endOfToday,
              },
            },
          ],
        },
        select: FOLLOW_UP_SELECT,
        orderBy: { nextFollowUpAt: 'asc' },
        take: 10,
      }),
      prisma.lead.findMany({
        where: {
          AND: [
            leadScope,
            activeStageFilter,
            {
              nextFollowUpAt: {
                gt: endOfToday,
                lte: sevenDaysOut,
              },
            },
          ],
        },
        select: FOLLOW_UP_SELECT,
        orderBy: { nextFollowUpAt: 'asc' },
        take: 8,
      }),
      prisma.lead.groupBy({
        by: ['stage'],
        where: leadScope,
        _count: { _all: true },
      }),
      prisma.lead.groupBy({
        by: ['preferredCountry'],
        where: leadScope,
        _count: { _all: true },
        orderBy: {
          _count: {
            preferredCountry: 'desc',
          },
        },
        take: 8,
      }),
      isAdminOrManager
        ? prisma.user.findMany({
            where: {
              workspaceId,
              isActive: true,
              role: { in: [UserRole.COUNSELOR, UserRole.MANAGER] },
            },
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
              assignedLeads: {
                select: {
                  stage: true,
                  applications: {
                    where: {
                      status: { not: ApplicationStatus.REJECTED },
                    },
                    select: { id: true },
                  },
                },
              },
            },
            orderBy: { name: 'asc' },
          })
        : Promise.resolve([]),
    ]);

    const stageBreakdown = Object.values(LeadStage).reduce(
      (acc, stage) => {
        acc[stage] = 0;
        return acc;
      },
      {} as Record<LeadStage, number>
    );

    for (const row of stageGroups) {
      stageBreakdown[row.stage] = row._count._all;
    }

    const countryBreakdown = countryGroups
      .filter((row) => Boolean(row.preferredCountry?.trim()))
      .map((row) => ({
        country: row.preferredCountry,
        count: row._count._all,
      }));

    const counselorWorkload = counselorRows.map((member) => {
      const assignedLeadsCount = member.assignedLeads.length;
      const enrolledMemberCount = member.assignedLeads.filter(
        (lead) => lead.stage === LeadStage.ENROLLED
      ).length;
      const activeApplicationsCount = member.assignedLeads.reduce(
        (sum, lead) => sum + lead.applications.length,
        0
      );

      return {
        id: member.id,
        name: member.name,
        email: member.email,
        role: member.role,
        assignedLeadsCount,
        activeApplicationsCount,
        enrolledCount: enrolledMemberCount,
      };
    });

    res.json({
      kpis: {
        totalLeads,
        activePipelineCount,
        enrolledCount,
        offersCount,
        verifiedDocsCount,
        ...(isAdminOrManager ? { unassignedLeadsCount } : {}),
      },
      followUps: {
        overdue: overdueFollowUps,
        today: todayFollowUps,
        upcoming: upcomingFollowUps,
      },
      stageBreakdown,
      countryBreakdown,
      counselorWorkload,
    });
  } catch (error) {
    console.error('Fetch dashboard error:', error);
    res.status(500).json({ error: 'Unable to load dashboard analytics.' });
  }
});
