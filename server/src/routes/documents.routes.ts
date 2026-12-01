import { ActivityType, DocumentStatus } from '@prisma/client';
import { NextFunction, Request, Response, Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import {
  deleteFromCloudinaryByUrl,
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
} from '../lib/cloudinary';
import { verifyLeadAccess } from '../lib/leadAccess';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';

export const documentsRouter = Router();

documentsRouter.use(requireAuth);

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (_req, file, cb) => {
    if (
      ALLOWED_MIME_TYPES.has(file.mimetype) ||
      file.mimetype.startsWith('image/')
    ) {
      cb(null, true);
      return;
    }
    cb(new Error('Only image files (JPG, PNG, WEBP) and PDFs are allowed.'));
  },
});

const uploadMiddleware = (req: Request, res: Response, next: NextFunction) => {
  upload.single('file')(req, res, (err: unknown) => {
    if (!err) {
      next();
      return;
    }
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({ error: 'File size must not exceed 10MB.' });
      return;
    }
    const message =
      err instanceof Error ? err.message : 'Unable to process uploaded file.';
    res.status(400).json({ error: message });
  });
};

const DOCUMENT_STATUS_LABELS: Record<DocumentStatus, string> = {
  PENDING: 'Pending',
  UPLOADED: 'Uploaded',
  VERIFIED: 'Verified',
  REJECTED: 'Rejected',
};

const createDocumentBodySchema = z.object({
  docType: z.string().trim().min(1, 'Document type is required'),
  fileUrl: z
    .string()
    .trim()
    .url('Please provide a valid file URL')
    .optional()
    .or(z.literal('')),
  fileName: z.string().trim().optional(),
  remarks: z.string().trim().optional(),
  status: z.nativeEnum(DocumentStatus).optional(),
});

const updateDocumentSchema = z.object({
  docType: z.string().trim().min(1, 'Document type is required').optional(),
  status: z.nativeEnum(DocumentStatus).optional(),
  remarks: z
    .preprocess(
      (value) => {
        if (value === undefined) return undefined;
        if (value === null) return null;
        if (typeof value === 'string') return value.trim() || null;
        return value;
      },
      z.string().nullable().optional()
    ),
});

documentsRouter.post(
  '/leads/:id/documents',
  uploadMiddleware,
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

    const parsed = createDocumentBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.errors[0]?.message || 'Invalid document payload.',
      });
      return;
    }

    const { docType, fileUrl, fileName, remarks, status } = parsed.data;
    const { workspaceId, id: userId, name: userName } = req.user;

    let resolvedUrl: string | null = fileUrl ? fileUrl : null;
    let resolvedFileName: string | null = fileName ? fileName : null;

    if (req.file) {
      if (!isCloudinaryConfigured()) {
        res.status(503).json({
          error:
            'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET, or paste a direct file URL.',
        });
        return;
      }

      try {
        const uploaded = await uploadBufferToCloudinary(req.file.buffer, {
          folder: `studysphere-crm/${workspaceId}/${access.lead.id}`,
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
        });
        resolvedUrl = uploaded.secureUrl;
        resolvedFileName = resolvedFileName || req.file.originalname;
      } catch (error) {
        console.error('Cloudinary upload error:', error);
        res.status(502).json({ error: 'Failed to upload file to Cloudinary.' });
        return;
      }
    } else if (!resolvedUrl && status !== DocumentStatus.PENDING) {
      res.status(400).json({
        error: 'Please select a file to upload or provide a valid file URL.',
      });
      return;
    }

    if (resolvedUrl && !resolvedFileName) {
      try {
        const pathname = new URL(resolvedUrl).pathname;
        const lastSegment = pathname.split('/').filter(Boolean).pop();
        resolvedFileName = lastSegment ? decodeURIComponent(lastSegment) : docType;
      } catch {
        resolvedFileName = docType;
      }
    }

    const resolvedStatus =
      status || (resolvedUrl ? DocumentStatus.UPLOADED : DocumentStatus.PENDING);

    try {
      const document = await prisma.$transaction(async (tx) => {
        const created = await tx.studentDocument.create({
          data: {
            workspaceId,
            leadId: access.lead!.id,
            docType,
            fileName: resolvedFileName,
            fileUrl: resolvedUrl,
            status: resolvedStatus,
            remarks: remarks || null,
            uploadedById: userId,
          },
        });

        await tx.activityLog.create({
          data: {
            workspaceId,
            leadId: access.lead!.id,
            authorId: userId,
            type: ActivityType.NOTE,
            content: `Document "${docType}" (${DOCUMENT_STATUS_LABELS[resolvedStatus]}) added by ${userName}${resolvedFileName ? `: ${resolvedFileName}` : ''}.`,
          },
        });

        return created;
      });

      res.status(201).json({ document });
    } catch (error) {
      console.error('Create document error:', error);
      res.status(500).json({ error: 'Unable to save document.' });
    }
  }
);

documentsRouter.patch(
  '/documents/:docId',
  async (req: Request, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const parsed = updateDocumentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.errors[0]?.message || 'Invalid document update.',
      });
      return;
    }

    const { workspaceId, id: userId, name: userName } = req.user;

    try {
      const existing = await prisma.studentDocument.findFirst({
        where: {
          id: req.params.docId,
          workspaceId,
        },
      });

      if (!existing) {
        res.status(404).json({ error: 'Document not found.' });
        return;
      }

      const access = await verifyLeadAccess(existing.leadId, req.user);
      if (!access.lead) {
        res
          .status(access.errorStatus || 403)
          .json({ error: access.errorMessage || 'Access denied.' });
        return;
      }

      const { docType, status, remarks } = parsed.data;

      const updated = await prisma.$transaction(async (tx) => {
        const doc = await tx.studentDocument.update({
          where: { id: existing.id },
          data: {
            ...(docType !== undefined ? { docType } : {}),
            ...(status !== undefined ? { status } : {}),
            ...(remarks !== undefined ? { remarks } : {}),
          },
        });

        if (status !== undefined && status !== existing.status) {
          await tx.activityLog.create({
            data: {
              workspaceId,
              leadId: existing.leadId,
              authorId: userId,
              type: ActivityType.NOTE,
              content: `Document "${doc.docType}" status updated from ${DOCUMENT_STATUS_LABELS[existing.status]} to ${DOCUMENT_STATUS_LABELS[status]} by ${userName}${remarks ? ` — "${remarks}"` : ''}.`,
            },
          });
        } else if (remarks !== undefined && remarks !== existing.remarks) {
          await tx.activityLog.create({
            data: {
              workspaceId,
              leadId: existing.leadId,
              authorId: userId,
              type: ActivityType.NOTE,
              content: `Document remarks updated for "${doc.docType}" by ${userName}.`,
            },
          });
        }

        return doc;
      });

      res.json({ document: updated });
    } catch (error) {
      console.error('Update document error:', error);
      res.status(500).json({ error: 'Unable to update document.' });
    }
  }
);

documentsRouter.delete(
  '/documents/:docId',
  async (req: Request, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const { workspaceId, id: userId, name: userName } = req.user;

    try {
      const existing = await prisma.studentDocument.findFirst({
        where: {
          id: req.params.docId,
          workspaceId,
        },
      });

      if (!existing) {
        res.status(404).json({ error: 'Document not found.' });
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
        await tx.studentDocument.delete({
          where: { id: existing.id },
        });

        await tx.activityLog.create({
          data: {
            workspaceId,
            leadId: existing.leadId,
            authorId: userId,
            type: ActivityType.NOTE,
            content: `Document "${existing.docType}" removed by ${userName}.`,
          },
        });
      });

      if (existing.fileUrl) {
        await deleteFromCloudinaryByUrl(existing.fileUrl);
      }

      res.json({ success: true });
    } catch (error) {
      console.error('Delete document error:', error);
      res.status(500).json({ error: 'Unable to delete document.' });
    }
  }
);
