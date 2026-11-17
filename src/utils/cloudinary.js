import cloudinary, { isCloudinaryConfigured } from '../config/cloudinary.js';

function assertCloudinaryConfigured() {
  if (!isCloudinaryConfigured) {
    throw new Error('Cloudinary is not configured. Add its credentials to the environment first.');
  }
}

export function uploadBufferToCloudinary(buffer, {
  folder = 'moments',
  resourceType = 'auto',
  publicId,
  transformation,
} = {}) {
  assertCloudinaryConfigured();
  if (!Buffer.isBuffer(buffer)) throw new TypeError('A file buffer is required.');

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
        ...(publicId ? { public_id: publicId } : {}),
        ...(transformation ? { transformation } : {}),
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve(result);
      },
    );
    stream.end(buffer);
  });
}

export async function deleteCloudinaryAsset(publicId, resourceType = 'image') {
  assertCloudinaryConfigured();
  if (!publicId) throw new TypeError('A Cloudinary public id is required.');
  return cloudinary.uploader.destroy(publicId, {
    resource_type: resourceType,
    invalidate: true,
  });
}
