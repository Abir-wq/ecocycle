import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { Notification } from '../models/Notification.js';
import { toId } from '../utils/helpers.js';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  const limit = Math.min(50, parseInt(req.query.limit, 10) || 20);
  const [data, unread] = await Promise.all([
    Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(limit).lean(),
    Notification.countDocuments({ user: req.user._id, isRead: false }),
  ]);
  res.json({ success: true, data, unread });
});

router.patch('/read-all', async (req, res) => {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
  res.json({ success: true });
});

router.patch('/:id/read', async (req, res) => {
  await Notification.updateOne({ _id: toId(req.params.id), user: req.user._id }, { isRead: true });
  res.json({ success: true });
});

export default router;
