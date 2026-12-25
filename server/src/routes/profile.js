import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { parse } from '../utils/helpers.js';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  const user = await User.findById(req.user.id, { name: 1, email: 1, phone: 1, image: 1, role: 1, address: 1, createdAt: 1, isActive: 1 }).lean();
  res.json({ success: true, data: user });
});

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  phone: z.string().trim().regex(/^\+?[0-9\s-]{7,20}$/, 'Enter a valid phone number'),
  address: z.string().trim().max(250).optional().default(''),
  image: z.string().url('Invalid image url').or(z.literal('')).optional(),
});

// Role, email and active status are deliberately not editable here.
router.patch('/', async (req, res) => {
  const body = parse(profileSchema, req.body);
  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $set: { name: body.name, phone: body.phone, address: body.address, ...(body.image !== undefined ? { image: body.image || null } : {}), updatedAt: new Date() } },
    { new: true, projection: { name: 1, email: 1, phone: 1, image: 1, role: 1, address: 1 } }
  ).lean();
  res.json({ success: true, message: 'Profile updated', data: user });
});

export default router;
