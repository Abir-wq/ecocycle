import { Router } from 'express';
import { Category, Area, CollectionRequest, User } from '../models/index.js';
import { isId } from '../utils/helpers.js';
import { notFound } from '../utils/AppError.js';
import { REQUEST_STATUS, TIME_SLOTS } from '../utils/constants.js';

const router = Router();

// Only active categories are ever exposed publicly
router.get('/categories', async (_req, res) => {
  const data = await Category.find({ isActive: true }).sort({ name: 1 }).lean();
  res.json({ success: true, data });
});

router.get('/categories/:idOrSlug', async (req, res) => {
  const { idOrSlug } = req.params;
  const q = isId(idOrSlug) ? { _id: idOrSlug } : { slug: idOrSlug };
  const data = await Category.findOne({ ...q, isActive: true }).lean();
  if (!data) throw notFound('Category not found');
  res.json({ success: true, data });
});

router.get('/areas', async (_req, res) => {
  const data = await Area.find({ isActive: true }).sort({ city: 1, name: 1 }).lean();
  res.json({ success: true, data });
});

router.get('/time-slots', (_req, res) => res.json({ success: true, data: TIME_SLOTS }));

// Real platform impact numbers for the homepage (aggregated from actual records)
router.get('/impact', async (_req, res) => {
  const [agg] = await CollectionRequest.aggregate([
    {
      $facet: {
        completed: [{ $match: { status: REQUEST_STATUS.COMPLETED } }, { $count: 'n' }],
        weights: [
          { $unwind: '$items' },
          {
            $group: {
              _id: null,
              collected: { $sum: { $ifNull: ['$items.actualWeight', 0] } },
              recycled: { $sum: { $ifNull: ['$items.recyclableWeight', 0] } },
            },
          },
        ],
      },
    },
  ]);
  const [customers, areas] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    Area.countDocuments({ isActive: true }),
  ]);
  res.json({
    success: true,
    data: {
      completedPickups: agg?.completed[0]?.n || 0,
      collectedKg: Math.round(agg?.weights[0]?.collected || 0),
      recycledKg: Math.round(agg?.weights[0]?.recycled || 0),
      customers,
      areas,
    },
  });
});

export default router;
