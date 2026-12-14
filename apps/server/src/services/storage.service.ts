import { Readable } from 'node:stream';
import { cloudinary, env } from '../config/clients.js';

function assertConfigured(): void {
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    throw new Error('Cloudinary is not configured; file ingestion is unavailable.');
  }
}

export async function uploadSourceFile(buffer: Buffer, filename: string): Promise<{ id: string; url: string }> {
  assertConfigured();
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { resource_type: 'raw', folder: 'sourcemind/sources', public_id: `${Date.now()}-${safeName}`, use_filename: false },
      (error, result) => {
        if (error || !result) return reject(error ?? new Error('Cloudinary upload returned no result.'));
        resolve({ id: result.public_id, url: result.secure_url });
      },
    );
    Readable.from(buffer).pipe(stream);
  });
}

export async function downloadSourceFile(publicId: string, originalName: string | null): Promise<Buffer> {
  assertConfigured();
  const format = originalName?.split('.').pop()?.toLowerCase();
  if (!format) throw new Error('Stored source file has no format extension.');

  // Use Cloudinary's authenticated download API rather than a public CDN URL.
  // This also works when the account restricts direct delivery of uploaded assets.
  const downloadUrl = cloudinary.utils.private_download_url(publicId, format, {
    resource_type: 'raw',
    type: 'upload',
    expires_at: Math.floor(Date.now() / 1000) + 300,
  });
  const response = await fetch(downloadUrl, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) {
    const cloudinaryError = response.headers.get('x-cld-error');
    throw new Error(`Could not download source file from Cloudinary (HTTP ${response.status}${cloudinaryError ? `: ${cloudinaryError}` : ''}).`);
  }
  return Buffer.from(await response.arrayBuffer());
}

export async function deleteSourceFile(publicId: string): Promise<void> {
  assertConfigured();
  const result = await cloudinary.uploader.destroy(publicId, { resource_type: 'raw' });
  if (result.result !== 'ok' && result.result !== 'not found') {
    throw new Error(`Cloudinary deletion failed: ${result.result}`);
  }
}
