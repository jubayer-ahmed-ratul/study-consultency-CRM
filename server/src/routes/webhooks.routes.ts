import { ActivityType, LeadSource, LeadStage, Prisma } from '@prisma/client';
import { Request, Response, Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';

export const webhooksRouter = Router();

const optionalText = z.preprocess(
  (value) => (typeof value === 'string' ? value.trim() || undefined : undefined),
  z.string().optional()
);

const optionalEmail = z.preprocess(
  (value) => (typeof value === 'string' ? value.trim() || undefined : undefined),
  z.string().email('Invalid email address').optional()
);

const webhookLeadSchema = z.object({
  fullName: z.string().trim().min(1, 'fullName is required'),
  email: optionalEmail,
  phone: z.string().trim().min(1, 'phone is required'),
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
  message: optionalText,
  eventTitle: optionalText,
});

function normalizePhone(phone: string): string {
  return phone.replace(/[\s-]+/g, '').trim();
}

function buildWebhookActivityContent(payload: {
  source: LeadSource;
  eventTitle?: string;
  message?: string;
  preferredCountry?: string;
  deduplicated: boolean;
}): string {
  const parts: string[] = [
    payload.deduplicated
      ? `Repeat inquiry received via ${payload.source}.`
      : `New inquiry received via ${payload.source}.`,
  ];

  if (payload.eventTitle) {
    parts.push(`Event: ${payload.eventTitle}.`);
  }
  if (payload.preferredCountry) {
    parts.push(`Target Country: ${payload.preferredCountry}.`);
  }
  if (payload.message) {
    parts.push(`Message: "${payload.message}"`);
  }

  return parts.join(' ');
}

webhooksRouter.post('/studysphere-lead', async (req: Request, res: Response) => {
  const secret = req.header('x-webhook-secret')?.trim();
  if (!secret) {
    res.status(401).json({ error: 'Missing x-webhook-secret header.' });
    return;
  }

  try {
    const workspace = await prisma.workspace.findFirst({
      where: { webhookSecret: secret },
      select: { id: true },
    });

    if (!workspace) {
      res.status(401).json({ error: 'Invalid webhook secret.' });
      return;
    }

    const parsed = webhookLeadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.errors[0]?.message || 'Invalid webhook payload.',
      });
      return;
    }

    const data = parsed.data;
    const rawPhone = data.phone.trim();
    const normalizedPhone = normalizePhone(rawPhone);
    const normalizedEmail = data.email ? data.email.toLowerCase() : null;
    const source = data.source ?? LeadSource.WEBSITE_CONTACT;

    const orConditions: Prisma.LeadWhereInput[] = [
      { phone: normalizedPhone },
      { phone: rawPhone },
    ];
    if (normalizedEmail) {
      orConditions.push({
        email: { equals: normalizedEmail, mode: 'insensitive' },
      });
    }

    const existingLead = await prisma.lead.findFirst({
      where: {
        workspaceId: workspace.id,
        OR: orConditions,
      },
    });

    if (existingLead) {
      const updateData: Prisma.LeadUpdateInput = {};

      if (!existingLead.email && normalizedEmail) {
        updateData.email = normalizedEmail;
      }
      if (!existingLead.whatsapp && data.whatsapp) {
        updateData.whatsapp = normalizePhone(data.whatsapp);
      }
      if (!existingLead.city && data.city) {
        updateData.city = data.city;
      }
      if (
        (!existingLead.preferredCountry ||
          existingLead.preferredCountry === 'Undecided') &&
        data.preferredCountry
      ) {
        updateData.preferredCountry = data.preferredCountry;
      }
      if (!existingLead.preferredIntake && data.preferredIntake) {
        updateData.preferredIntake = data.preferredIntake;
      }
      if (!existingLead.studyLevel && data.studyLevel) {
        updateData.studyLevel = data.studyLevel;
      }
      if (!existingLead.academicSummary && data.academicSummary) {
        updateData.academicSummary = data.academicSummary;
      }
      if (!existingLead.englishTest && data.englishTest) {
        updateData.englishTest = data.englishTest;
      }
      if (!existingLead.englishScore && data.englishScore) {
        updateData.englishScore = data.englishScore;
      }
      if (!existingLead.estimatedBudget && data.estimatedBudget) {
        updateData.estimatedBudget = data.estimatedBudget;
      }

      await prisma.$transaction(async (tx) => {
        if (Object.keys(updateData).length > 0) {
          await tx.lead.update({
            where: { id: existingLead.id },
            data: updateData,
          });
        }

        await tx.activityLog.create({
          data: {
            workspaceId: workspace.id,
            leadId: existingLead.id,
            authorId: null,
            type: ActivityType.WEBHOOK_RECEIVED,
            content: buildWebhookActivityContent({
              source,
              eventTitle: data.eventTitle,
              message: data.message,
              preferredCountry: data.preferredCountry,
              deduplicated: true,
            }),
          },
        });
      });

      res.status(200).json({
        success: true,
        leadId: existingLead.id,
        deduplicated: true,
      });
      return;
    }

    const createdLead = await prisma.$transaction(async (tx) => {
      const lead = await tx.lead.create({
        data: {
          workspaceId: workspace.id,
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
          source,
          stage: LeadStage.NEW_LEAD,
        },
      });

      await tx.activityLog.create({
        data: {
          workspaceId: workspace.id,
          leadId: lead.id,
          authorId: null,
          type: ActivityType.WEBHOOK_RECEIVED,
          content: buildWebhookActivityContent({
            source,
            eventTitle: data.eventTitle,
            message: data.message,
            preferredCountry: data.preferredCountry,
            deduplicated: false,
          }),
        },
      });

      return lead;
    });

    res.status(201).json({
      success: true,
      leadId: createdLead.id,
      deduplicated: false,
    });
  } catch (error) {
    console.error('Webhook lead processing error:', error);
    res.status(500).json({ error: 'Unable to process webhook lead.' });
  }
});
