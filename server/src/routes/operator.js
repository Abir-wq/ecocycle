import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../middleware/auth.js';
import { CollectionRequest, RecyclingCenter } from '../models/index.js';
import { parse, toId, round2 } from '../utils/helpers.js';
import { badRequest, notFound, conflict } from '../utils/AppError.js';
import { REQUEST_STATUS, PROCESSING_STATUS, TIME_SLOTS, COLLECTED_STATES } from '../utils/constants.js';
import { listRequests } from '../utils/requestQuery.js';
import { notify, notifyAdmins } from '../services/notify.js';

const router = Router();
router.use(authenticate, requireRole('operator'));

/** Loads a request only if it is assigned to the logged-in operator (resource ownership). */
async function ownRequest(req) {
  const doc = await CollectionRequest.findOne({ _id: toId(req.params.id), operator: req.user._id });
  if (!doc) throw notFound('Request not found or not assigned to you');
  return doc;
}
const requireStatus = (doc, allowed, action) => {
  if (!allowed.includes(doc.status)) throw conflict(`Cannot ${action} while request is ${doc.status}`);
};
const link = (id) => `/dashboard/requests/${id}`;

router.get('/requests', async (req, res) => {
  const result = await listRequests({ operator: req.user._id }, req.query, { searchCustomer: true });
  res.json({ success: true, ...result });
});

router.get('/requests/:id', async (req, res) => {
  const doc = await ownRequest(req);
  res.json({ success: true, data: doc });
});

router.get('/centers', async (_req, res) => {
  const data = await RecyclingCenter.find({ isActive: true }).sort({ name: 1 }).lean();
  res.json({ success: true, data });
});

// ---- Step 2: confirm pickup schedule ----
const scheduleSchema = z.object({
  date: z.coerce.date({ message: 'Pickup date is required' }),
  timeSlot: z.enum(TIME_SLOTS, { message: 'Select a valid time slot' }),
});
router.patch('/requests/:id/schedule', async (req, res) => {
  const body = parse(scheduleSchema, req.body);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (body.date < today) throw badRequest('Pickup date cannot be in the past');

  const doc = await ownRequest(req);
  requireStatus(doc, [REQUEST_STATUS.APPROVED, REQUEST_STATUS.SCHEDULED], 'schedule pickup');
  const rescheduled = doc.status === REQUEST_STATUS.SCHEDULED;
  doc.schedule = { date: body.date, timeSlot: body.timeSlot, confirmedAt: new Date() };
  const when = `${body.date.toDateString()} (${body.timeSlot})`;
  doc.pushStatus(REQUEST_STATUS.SCHEDULED, req.user, `${rescheduled ? 'Rescheduled' : 'Pickup scheduled'} for ${when}`);
  await doc.save();

  await notify(doc.customer, {
    title: rescheduled ? 'Pickup rescheduled' : 'Pickup scheduled',
    message: `${doc.requestNumber}: your pickup is set for ${when}.`,
    type: 'schedule',
    link: link(doc._id),
  });
  res.json({ success: true, message: 'Pickup schedule saved', data: doc });
});

// ---- Step 3: record actual collected weights ----
const collectSchema = z.object({
  items: z
    .array(z.object({ itemId: z.string().min(1), actualWeight: z.coerce.number().min(0, 'Weight cannot be negative').max(10000, 'Weight too large') }))
    .min(1),
  proofImage: z.string().url().or(z.literal('')).optional().default(''),
  notes: z.string().trim().max(1000).optional().default(''),
  collectedAt: z.coerce.date().optional(),
});
router.patch('/requests/:id/collect', async (req, res) => {
  const body = parse(collectSchema, req.body);
  const doc = await ownRequest(req);
  requireStatus(doc, [REQUEST_STATUS.SCHEDULED, REQUEST_STATUS.COLLECTED], 'record collection');

  // Every selected category must be weighed exactly once
  const given = new Map(body.items.map((i) => [i.itemId, i.actualWeight]));
  if (given.size !== doc.items.length || doc.items.some((it) => !given.has(String(it._id))))
    throw badRequest('Enter the actual weight for every selected waste category');
  const collectedAt = body.collectedAt || new Date();
  if (collectedAt > new Date(Date.now() + 60_000)) throw badRequest('Collection date cannot be in the future');

  let total = 0;
  for (const it of doc.items) {
    it.actualWeight = round2(given.get(String(it._id)));
    total += it.actualWeight;
  }
  if (total <= 0) throw badRequest('Total collected weight must be greater than 0 kg');

  // Final fee is computed only on the server from actual weights × saved unit prices
  doc.finalFee = round2(doc.items.reduce((s, it) => s + it.actualWeight * it.unitPrice, 0));
  doc.collectionDetails = { collectedAt, proofImage: body.proofImage || undefined, notes: body.notes };
  if (doc.status !== REQUEST_STATUS.COLLECTED)
    doc.pushStatus(REQUEST_STATUS.COLLECTED, req.user, `Collected ${round2(total)} kg`);
  await doc.save();

  await notify(doc.customer, {
    title: 'Waste collected',
    message: `${doc.requestNumber}: ${round2(total)} kg of waste was collected.`,
    type: 'collected',
    link: link(doc._id),
  });
  res.json({ success: true, message: 'Collection recorded. Review and confirm the final fee.', data: doc });
});

// ---- Step D: confirm the server-calculated final fee ----
router.patch('/requests/:id/confirm-fee', async (req, res) => {
  const doc = await ownRequest(req);
  requireStatus(doc, [REQUEST_STATUS.COLLECTED], 'confirm final fee');
  if (doc.items.some((it) => it.actualWeight == null)) throw badRequest('Record actual weights first');
  // Recalculate (never trust a stored or client value)
  doc.finalFee = round2(doc.items.reduce((s, it) => s + it.actualWeight * it.unitPrice, 0));
  doc.pushStatus(REQUEST_STATUS.AWAITING_PAYMENT, req.user, `Final fee ${doc.finalFee} confirmed`);
  await doc.save();

  await notify(doc.customer, {
    title: 'Payment due',
    message: `${doc.requestNumber}: final collection fee is ৳${doc.finalFee}. Please complete the payment.`,
    type: 'payment',
    link: link(doc._id),
  });
  res.json({ success: true, message: 'Final fee confirmed. Customer has been notified.', data: doc });
});

// ---- Step E: waste sorting and recycling (per category) ----
const recycleSchema = z.object({
  recyclableWeight: z.coerce.number().min(0, 'Cannot be negative'),
  nonRecyclableWeight: z.coerce.number().min(0, 'Cannot be negative'),
  recyclingCenter: z.string().regex(/^[a-f0-9]{24}$/i).or(z.literal('')).optional().default(''),
  notes: z.string().trim().max(500).optional().default(''),
});
router.patch('/requests/:id/items/:itemId/recycling', async (req, res) => {
  const body = parse(recycleSchema, req.body);
  const doc = await ownRequest(req);
  requireStatus(doc, [REQUEST_STATUS.PAID], 'record recycling (payment must be verified first)');
  const item = doc.items.id(req.params.itemId);
  if (!item) throw notFound('Waste category not found in this request');

  const recyclable = round2(body.recyclableWeight);
  const nonRecyclable = round2(body.nonRecyclableWeight);
  const sum = round2(recyclable + nonRecyclable);
  if (sum !== round2(item.actualWeight))
    throw badRequest(`Recyclable + non-recyclable (${sum} kg) must equal the collected weight (${item.actualWeight} kg)`);

  let center = null;
  if (body.recyclingCenter) {
    center = await RecyclingCenter.findOne({ _id: body.recyclingCenter, isActive: true }).lean();
    if (!center) throw badRequest('Selected recycling center is not active');
  }
  item.recyclableWeight = recyclable;
  item.nonRecyclableWeight = nonRecyclable;
  item.recyclingCenter = center?._id || null;
  item.recyclingCenterName = center?.name || undefined;
  item.processingNotes = body.notes;
  item.processingStatus = PROCESSING_STATUS.PROCESSED;
  item.processedAt = new Date();
  doc.statusHistory.push({ status: doc.status, note: `${item.categoryName} processed (${item.recyclableWeight} kg recyclable)`, by: req.user._id, byRole: 'operator' });
  await doc.save();
  res.json({ success: true, message: `${item.categoryName} recycling record saved`, data: doc });
});

router.patch('/requests/:id/complete', async (req, res) => {
  const doc = await ownRequest(req);
  requireStatus(doc, [REQUEST_STATUS.PAID], 'complete');
  if (doc.paymentStatus !== 'PAID') throw conflict('Payment has not been verified');
  if (doc.items.some((it) => it.processingStatus !== PROCESSING_STATUS.PROCESSED))
    throw badRequest('All waste categories must be processed before completing');
  doc.completedAt = new Date();
  doc.pushStatus(REQUEST_STATUS.COMPLETED, req.user, 'Waste sorted and recycled');
  await doc.save();

  const recycled = round2(doc.items.reduce((s, i) => s + (i.recyclableWeight || 0), 0));
  await Promise.all([
    notify(doc.customer, {
      title: 'Recycling completed',
      message: `${doc.requestNumber} is complete. ${recycled} kg of your waste was recycled. Thank you!`,
      type: 'completed',
      link: link(doc._id),
    }),
    notifyAdmins({ title: 'Request completed', message: `${doc.requestNumber} was completed by ${req.user.name}.`, type: 'completed', link: `/admin/requests/${doc._id}` }),
  ]);
  res.json({ success: true, message: 'Request marked as completed', data: doc });
});

// ---- Dashboard overview ----
router.get('/stats', async (req, res) => {
  const me = req.user._id;
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5, 1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [agg] = await CollectionRequest.aggregate([
    { $match: { operator: me } },
    {
      $facet: {
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        categories: [
          { $match: { status: { $in: COLLECTED_STATES } } },
          { $unwind: '$items' },
          { $group: { _id: '$items.categoryName', weight: { $sum: '$items.actualWeight' }, requests: { $sum: 1 } } },
          { $sort: { weight: -1 } },
        ],
        monthly: [
          { $match: { 'collectionDetails.collectedAt': { $gte: sixMonthsAgo } } },
          { $unwind: '$items' },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m', date: '$collectionDetails.collectedAt' } },
              weight: { $sum: '$items.actualWeight' },
              requests: { $addToSet: '$_id' },
            },
          },
          { $project: { weight: 1, requests: { $size: '$requests' } } },
          { $sort: { _id: 1 } },
        ],
        upcoming: [
          { $match: { status: { $in: ['APPROVED', 'SCHEDULED'] } } },
          { $sort: { 'schedule.date': 1, 'pickup.preferredDate': 1 } },
          { $limit: 5 },
          { $project: { requestNumber: 1, status: 1, customerInfo: 1, pickup: 1, schedule: 1 } },
        ],
      },
    },
  ]);
  const c = Object.fromEntries(agg.byStatus.map((s) => [s._id, s.count]));
  res.json({
    success: true,
    data: {
      totalAssigned: agg.byStatus.reduce((s, x) => s + x.count, 0),
      newAssigned: c.APPROVED || 0,
      scheduled: c.SCHEDULED || 0,
      collected: (c.COLLECTED || 0) + (c.AWAITING_PAYMENT || 0) + (c.PAID || 0),
      awaitingRecycling: c.PAID || 0,
      completed: c.COMPLETED || 0,
      totalWeight: round2(agg.categories.reduce((s, x) => s + (x.weight || 0), 0)),
      statusDistribution: agg.byStatus.map((s) => ({ status: s._id, count: s.count })),
      categoryDistribution: agg.categories.map((x) => ({ name: x._id, weight: round2(x.weight || 0), requests: x.requests })),
      monthly: agg.monthly.map((m) => ({ month: m._id, weight: round2(m.weight), requests: m.requests })),
      upcoming: agg.upcoming,
    },
  });
});

export default router;
