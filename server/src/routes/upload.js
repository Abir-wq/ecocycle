import { Router } from 'express';
import multer from 'multer';
import { authenticate } from '../middleware/auth.js';
import { uploadBuffer } from '../services/cloudinary.js';
import { badRequest } from '../utils/AppError.js';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    ALLOWED.includes(file.mimetype) ? cb(null, true) : cb(badRequest('Only JPG, PNG or WEBP images are allowed')),
});

const FOLDERS = ['categories', 'profiles', 'waste', 'proofs'];

const router = Router();
router.post('/', authenticate, upload.single('image'), async (req, res) => {
  if (!req.file) throw badRequest('No image file received (field name: image)');
  // Validate magic bytes too, not only the client-sent mimetype
  const b = req.file.buffer;
  const isJpg = b[0] === 0xff && b[1] === 0xd8;
  const isPng = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  const isWebp = b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP';
  if (!isJpg && !isPng && !isWebp) throw badRequest('File content is not a valid image');
  if (req.body.folder === 'categories' && req.user.role !== 'admin') throw badRequest('Not allowed');

  const folder = FOLDERS.includes(req.body.folder) ? req.body.folder : 'misc';
  const result = await uploadBuffer(req.file.buffer, `ecocycle/${folder}`);
  res.json({ success: true, url: result.secure_url, publicId: result.public_id });
});

export default router;
