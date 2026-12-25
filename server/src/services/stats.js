import { CollectionRequest, Payment, User } from '../models/index.js';
import { COLLECTED_STATES } from '../utils/constants.js';
import { round2 } from '../utils/helpers.js';

function lastMonths(n) {
  const out = [];
  const d = new Date();
  d.setDate(1);
  for (let i = n - 1; i >= 0; i--) {
    const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
    out.push(`${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`);
  }
  return out;
}

/** All admin dashboard statistics, computed with aggregation pipelines over real records. */
export async function adminStats() {
  const months = lastMonths(12);
  const since = new Date(`${months[0]}-01T00:00:00.000Z`);

  const [[req], [pay], userCounts] = await Promise.all([
    CollectionRequest.aggregate([
      {
        $facet: {
          statusDistribution: [{ $group: { _id: '$status', count: { $sum: 1 } } }, { $sort: { count: -1 } }],
          // Total collected waste by category
          byCategory: [
            { $match: { status: { $in: COLLECTED_STATES } } },
            { $unwind: '$items' },
            {
              $group: {
                _id: '$items.categoryName',
                collected: { $sum: '$items.actualWeight' },
                recyclable: { $sum: { $ifNull: ['$items.recyclableWeight', 0] } },
                nonRecyclable: { $sum: { $ifNull: ['$items.nonRecyclableWeight', 0] } },
                revenue: { $sum: { $multiply: ['$items.actualWeight', '$items.unitPrice'] } },
              },
            },
            { $sort: { collected: -1 } },
          ],
          // Total recyclable / non-recyclable waste (processed items only)
          recycling: [
            { $unwind: '$items' },
            { $match: { 'items.processingStatus': 'PROCESSED' } },
            { $group: { _id: null, recyclable: { $sum: '$items.recyclableWeight' }, nonRecyclable: { $sum: '$items.nonRecyclableWeight' } } },
          ],
          totals: [
            { $match: { status: { $in: COLLECTED_STATES } } },
            { $unwind: '$items' },
            { $group: { _id: null, collected: { $sum: '$items.actualWeight' } } },
          ],
          // Monthly collection requests (created)
          monthlyRequests: [
            { $match: { createdAt: { $gte: since } } },
            {
              $group: {
                _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
                requests: { $sum: 1 },
                completed: { $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] } },
              },
            },
          ],
          // Monthly waste collection (kg by collection date)
          monthlyWaste: [
            { $match: { 'collectionDetails.collectedAt': { $gte: since } } },
            { $unwind: '$items' },
            { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$collectionDetails.collectedAt' } }, weight: { $sum: '$items.actualWeight' } } },
          ],
          // Area-wise collection statistics
          byArea: [
            {
              $group: {
                _id: { area: '$pickup.areaName', city: '$pickup.city' },
                requests: { $sum: 1 },
                completed: { $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] } },
                revenue: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'PAID'] }, '$finalFee', 0] } },
                collected: {
                  $sum: {
                    $reduce: { input: '$items', initialValue: 0, in: { $add: ['$$value', { $ifNull: ['$$this.actualWeight', 0] }] } },
                  },
                },
              },
            },
            { $sort: { requests: -1 } },
          ],
          // Recycling center performance
          byCenter: [
            { $unwind: '$items' },
            { $match: { 'items.processingStatus': 'PROCESSED', 'items.recyclingCenter': { $ne: null } } },
            {
              $group: {
                _id: '$items.recyclingCenterName',
                processed: { $sum: '$items.actualWeight' },
                recyclable: { $sum: '$items.recyclableWeight' },
                batches: { $sum: 1 },
              },
            },
            { $addFields: { rate: { $cond: [{ $gt: ['$processed', 0] }, { $multiply: [{ $divide: ['$recyclable', '$processed'] }, 100] }, 0] } } },
            { $sort: { recyclable: -1 } },
          ],
        },
      },
    ]),
    Payment.aggregate([
      { $match: { status: 'PAID' } },
      {
        $facet: {
          total: [{ $group: { _id: null, revenue: { $sum: '$amount' }, count: { $sum: 1 } } }],
          monthly: [
            { $match: { paidAt: { $gte: since } } },
            { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$paidAt' } }, revenue: { $sum: '$amount' } } },
          ],
        },
      },
    ]),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
  ]);

  const roles = Object.fromEntries(userCounts.map((r) => [r._id || 'customer', r.count]));
  const status = Object.fromEntries(req.statusDistribution.map((s) => [s._id, s.count]));
  const mReq = Object.fromEntries(req.monthlyRequests.map((m) => [m._id, m]));
  const mWaste = Object.fromEntries(req.monthlyWaste.map((m) => [m._id, m.weight]));
  const mRev = Object.fromEntries(pay.monthly.map((m) => [m._id, m.revenue]));
  const recyclable = round2(req.recycling[0]?.recyclable || 0);
  const nonRecyclable = round2(req.recycling[0]?.nonRecyclable || 0);

  return {
    totals: {
      customers: roles.customer || 0,
      operators: roles.operator || 0,
      requests: req.statusDistribution.reduce((s, x) => s + x.count, 0),
      pending: status.REQUESTED || 0,
      scheduled: status.SCHEDULED || 0,
      completed: status.COMPLETED || 0,
      awaitingPayment: status.AWAITING_PAYMENT || 0,
      wasteCollected: round2(req.totals[0]?.collected || 0),
      recycled: recyclable,
      nonRecycled: nonRecyclable,
      revenue: round2(pay.total[0]?.revenue || 0),
      payments: pay.total[0]?.count || 0,
    },
    monthly: months.map((m) => ({
      month: m,
      requests: mReq[m]?.requests || 0,
      completed: mReq[m]?.completed || 0,
      revenue: round2(mRev[m] || 0),
      waste: round2(mWaste[m] || 0),
    })),
    statusDistribution: req.statusDistribution.map((s) => ({ status: s._id, count: s.count })),
    categoryDistribution: req.byCategory.map((c) => ({
      name: c._id,
      collected: round2(c.collected || 0),
      recyclable: round2(c.recyclable),
      nonRecyclable: round2(c.nonRecyclable),
      revenue: round2(c.revenue || 0),
    })),
    recycling: [
      { name: 'Recycled', value: recyclable },
      { name: 'Non-recycled', value: nonRecyclable },
    ],
    areas: req.byArea.map((a) => ({
      area: a._id.area,
      city: a._id.city,
      requests: a.requests,
      completed: a.completed,
      collected: round2(a.collected),
      revenue: round2(a.revenue),
    })),
    centers: req.byCenter.map((c) => ({
      name: c._id,
      processed: round2(c.processed),
      recyclable: round2(c.recyclable),
      batches: c.batches,
      rate: round2(c.rate),
    })),
  };
}
