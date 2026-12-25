import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const configured = Boolean(env.cloudinary.cloud_name && env.cloudinary.api_key && env.cloudinary.api_secret);
if (configured) cloudinary.config({ ...env.cloudinary, secure: true });

export function uploadBuffer(buffer, folder = 'ecocycle') {
  if (!configured) throw new AppError(503, 'Image upload service is not configured');
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'image', transformation: [{ width: 1600, height: 1600, crop: 'limit', quality: 'auto' }] },
      (err, result) => (err ? reject(new AppError(502, 'Image upload failed')) : resolve(result))
    );
    stream.end(buffer);
  });
}
