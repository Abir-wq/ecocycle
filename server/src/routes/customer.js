import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth.js';
import { Category, Area, CollectionRequest, Payment } from '../models/index.js';
import { parse, toId, round2, paging, pageMeta } from '../utils/helpers.js';
import { badRequest, notFound, conflict } from '../utils/AppError.js';
import { REQUEST_STATUS, PAYMENT_STATUS, PRE_COLLECTION, TIME_SLOTS, COLLECTED_STATES } from '../utils/constants.js';
import { generateRequestNumber } from '../utils/requestNumber.js';
import { listRequests } from '../utils/requestQuery.js';
import { notify, notifyAdmins } from '../services/notify.js';

const router = Router();
router.use(authenticate, requireRole('customer'));

const objectId = z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid id');
const createSchema = z.object({
  items: z
    .array(
      z.object({
        category: objectId,
        estimatedWeight: z.coerce.number().min(0.5, 'Minimum weight is 0.5 kg').max(5000, 'Maximum 5000 kg per category'),
        description: z.string().trim().max(300).optional().default(''),
        image: z.string().url().or(z.literal('')).optional().default(''),
      })
    )
    .min(1, 'Select at least one waste category')
    .max(10),
  pickup: z.object({
    address: z.string().trim().min(5, 'Pickup address is required').max(250),
    area: objectId,
    preferredDate: z.coerce.date({ message: 'Preferred date is required' }),
    preferredTimeSlot: z.enum(TIME_SLOTS, { message: 'Select a valid time slot' }),
    instructions: z.string().trim().max(500).optional().default(''),
  }),
});

// ---- Create a new collection request ----
router.post('/requests', async (req, res) => {
  const body = parse(createSchema, req.body);

  const ids = body.items.map((i) => i.category);
  if (new Set(ids).size !== ids.length) throw badRequest('Each waste category can only be selected once');

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (body.pickup.preferredDate < today) throw badRequest('Preferred pickup date cannot be in the past');

  const [categories, area] = await Promise.all([
    Category.find({ _id: { $in: ids }, isActive: true }).lean(),
    Area.findOne({ _id: body.pickup.area, isActive: true }).lean(),
  ]);
  if (categories.length !== ids.length) throw badRequest('One or more selected categories are not available');
  if (!area) throw badRequest('Collection is not available in the selected area');

  const byId = new Map(categories.map((c) => [String(c._id), c]));
  // Prices are always taken from the database at request time and saved on the request.
  const items = body.items.map((i) => {
    const c = byId.get(i.category);
    return {
      category: c._id,
      categoryName: c.name,
      categoryImage: c.image,
      unitPrice: c.pricePerKg,
      estimatedWeight: round2(i.estimatedWeight),
      description: i.description,
      image: i.image || undefined,
    };
  });
  const estimatedFee = round2(items.reduce((s, i) => s + i.estimatedWeight * i.unitPrice, 0));

  const doc = new CollectionRequest({
    requestNumber: await generateRequestNumber(),
    customer: req.user._id,
    customerInfo: { name: req.user.name, email: req.user.email, phone: req.user.phone },
    items,
    pickup: { ...body.pickup, area: area._id, areaName: area.name, city: area.city },
    estimatedFee,
    status: REQUEST_STATUS.REQUESTED,
    paymentStatus: PAYMENT_STATUS.UNPAID,
  });
  doc.statusHistory.push({ status: REQUEST_STATUS.REQUESTED, note: 'Request submitted', by: req.user._id, byRole: 'customer' });
  await doc.save();

  await Promise.all([
    notifyAdmins({
      title: 'New collection request',
      message: `${req.user.name} submitted ${doc.requestNumber} (${area.name}, ${area.city}).`,
      type: 'request',
      link: `/admin/requests/${doc._id}`,
    }),
    notify(req.user._id, {
      title: 'Request submitted',
      message: `Your request ${doc.requestNumber} was received and is awaiting approval.`,
      type: 'request',
      link: `/dashboard/requests/${doc._id}`,
    }),
  ]);

  res.status(201).json({ success: true, message: 'Collection request submitted', data: doc });
});

router.get('/requests', async (req, res) => {
  const result = await listRequests({ customer: req.user._id }, req.query);
  res.json({ success: true, ...result });
});

router.get('/requests/:id', async (req, res) => {
  const data = await CollectionRequest.findOne({ _id: toId(req.params.id), customer: req.user._id }).lean();
  if (!data) throw notFound('Request not found');
  const payments = await Payment.find({ request: data._id }).sort({ createdAt: -1 }).lean();
  res.json({ success: true, data: { ...data, payments } });
});

router.patch('/requests/:id/cancel', async (req, res) => {
  const reason = String(req.body?.reason || '').trim().slice(0, 300) || 'Cancelled by customer';
  // Atomic: only cancellable before collection starts
  const doc = await CollectionRequest.findOneAndUpdate(
    { _id: toId(req.params.id), customer: req.user._id, status: { $in: PRE_COLLECTION } },
    {
      $set: { status: REQUEST_STATUS.CANCELLED, cancellationReason: reason },
      $push: { statusHistory: { status: REQUEST_STATUS.CANCELLED, note: reason, by: req.user._id, byRole: 'customer', at: new Date() } },
    },
    { new: true }
  );
  if (!doc) {
    const exists = await CollectionRequest.exists({ _id: req.params.id, customer: req.user._id });
    if (!exists) throw notFound('Request not found');
    throw conflict('This request can no longer be cancelled because collection has started or it is closed');
  }
  await Promise.all([
    notifyAdmins({ title: 'Request cancelled', message: `${doc.requestNumber} was cancelled by the customer.`, type: 'cancel', link: `/admin/requests/${doc._id}` }),
    doc.operator && notify(doc.operator, { title: 'Request cancelled', message: `${doc.requestNumber} was cancelled by the customer.`, type: 'cancel', link: `/operator/requests/${doc._id}` }),
  ]);
  res.json({ success: true, message: 'Request cancelled', data: doc });
});

// ---- Payments ----
router.get('/payments', async (req, res) => {
  const { page, limit, skip } = paging(req.query);
  const filter = { customer: req.user._id };
  if (['PENDING', 'PAID', 'FAILED', 'CANCELLED'].includes(req.query.status)) filter.status = req.query.status;
  const [data, total] = await Promise.all([
    Payment.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Payment.countDocuments(filter),
  ]);
  res.json({ success: true, data, meta: pageMeta(total, page, limit) });
});

router.get('/payments/:id', async (req, res) => {
  const data = await Payment.findOne({ _id: toId(req.params.id), customer: req.user._id })
    .populate('request', 'requestNumber items.categoryName items.actualWeight items.unitPrice finalFee status')
    .lean();
  if (!data) throw notFound('Payment not found');
  res.json({ success: true, data });
});

// ---- Dashboard overview (only this customer's records) ----
router.get('/stats', async (req, res) => {
  const me = req.user._id;
  const [agg] = await CollectionRequest.aggregate([
    { $match: { customer: me } },
    {
      $facet: {
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        waste: [
          { $match: { status: { $in: COLLECTED_STATES } } },
          { $unwind: '$items' },
          {
            $group: {
              _id: null,
              collected: { $sum: { $ifNull: ['$items.actualWeight', 0] } },
              recycled: { $sum: { $ifNull: ['$items.recyclableWeight', 0] } },
            },
          },
        ],
        recent: [
          { $sort: { createdAt: -1 } },
          { $limit: 5 },
          { $project: { requestNumber: 1, status: 1, paymentStatus: 1, estimatedFee: 1, finalFee: 1, createdAt: 1, 'pickup.preferredDate': 1, 'items.categoryName': 1 } },
        ],
      },
    },
  ]);
  const [paid] = await Payment.aggregate([{ $match: { customer: me, status: 'PAID' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]);

  const counts = Object.fromEntries(agg.byStatus.map((s) => [s._id, s.count]));
  const total = agg.byStatus.reduce((s, x) => s + x.count, 0);
  res.json({
    success: true,
    data: {
      totalRequests: total,
      pendingRequests: (counts.REQUESTED || 0) + (counts.APPROVED || 0),
      scheduledPickups: counts.SCHEDULED || 0,
      completedCollections: counts.COMPLETED || 0,
      awaitingPayment: counts.AWAITING_PAYMENT || 0,
      totalWasteCollected: round2(agg.waste[0]?.collected || 0),
      totalRecycled: round2(agg.waste[0]?.recycled || 0),
      totalAmountPaid: round2(paid?.total || 0),
      statusDistribution: agg.byStatus.map((s) => ({ status: s._id, count: s.count })),
      recent: agg.recent,
    },
  });
});

export default router;
