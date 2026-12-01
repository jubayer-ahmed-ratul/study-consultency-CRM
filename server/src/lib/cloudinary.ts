import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env';

let configured = false;

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret
  );
}

function ensureCloudinaryConfigured() {
  if (!configured && isCloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: env.cloudinaryCloudName,
      api_key: env.cloudinaryApiKey,
      api_secret: env.cloudinaryApiSecret,
      secure: true,
    });
    configured = true;
  }
}

export async function uploadBufferToCloudinary(
  buffer: Buffer,
  options: {
    folder: string;
    originalName: string;
    mimeType: string;
  }
): Promise<{ secureUrl: string; publicId: string }> {
  ensureCloudinaryConfigured();

  const baseName = options.originalName
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 60);

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: options.folder,
        resource_type: 'auto',
        public_id: `${Date.now()}_${baseName || 'document'}`,
      },
      (error, result) => {
        if (error || !result) {
          reject(error || new Error('Cloudinary upload failed.'));
          return;
        }
        resolve({
          secureUrl: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    stream.end(buffer);
  });
}

export async function deleteFromCloudinaryByUrl(fileUrl: string): Promise<void> {
  if (!isCloudinaryConfigured() || !fileUrl.includes('res.cloudinary.com')) {
    return;
  }

  ensureCloudinaryConfigured();

  try {
    const match = fileUrl.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[^./?]+)?(?:\?.*)?$/);
    if (!match?.[1]) {
      return;
    }
    const publicId = decodeURIComponent(match[1]);
    const resourceType = fileUrl.includes('/raw/upload/') ? 'raw' : 'image';
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  } catch {
    // Best-effort cleanup: never fail DB deletion if remote asset is missing
  }
}
