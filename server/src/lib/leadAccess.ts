import { UserRole } from '@prisma/client';
import { prisma } from './prisma';

export interface LeadAccessResult {
  lead: {
    id: string;
    workspaceId: string;
    fullName: string;
    assignedToId: string | null;
  } | null;
  errorStatus?: 403 | 404;
  errorMessage?: string;
}

export async function verifyLeadAccess(
  leadId: string,
  user: NonNullable<Express.Request['user']>
): Promise<LeadAccessResult> {
  const lead = await prisma.lead.findFirst({
    where: {
      id: leadId,
      workspaceId: user.workspaceId,
    },
    select: {
      id: true,
      workspaceId: true,
      fullName: true,
      assignedToId: true,
    },
  });

  if (!lead) {
    return {
      lead: null,
      errorStatus: 404,
      errorMessage: 'Student not found.',
    };
  }

  if (
    user.role === UserRole.COUNSELOR &&
    lead.assignedToId !== null &&
    lead.assignedToId !== user.id
  ) {
    return {
      lead: null,
      errorStatus: 403,
      errorMessage: 'You do not have permission to access this student.',
    };
  }

  return { lead };
}
