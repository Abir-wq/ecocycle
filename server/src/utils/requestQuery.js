import { escapeRegex, paging, pageMeta } from './helpers.js';
import { REQUEST_STATUS, PAYMENT_STATUS } from './constants.js';
import { CollectionRequest } from '../models/CollectionRequest.js';

/**
 * Shared search / filter / sort / pagination for collection request lists.
 * `base` is the ownership filter (customer, operator, or {} for admin) and is always applied.
 */
export async function listRequests(base, query, { searchCustomer = false } = {}) {
  const filter = { ...base };
  const q = String(query.search || '').trim();
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ requestNumber: rx }, ...(searchCustomer ? [{ 'customerInfo.name': rx }, { 'customerInfo.email': rx }] : [])];
  }
  if (query.status) {
    const statuses = String(query.status).split(',').filter((s) => REQUEST_STATUS[s]);
    if (statuses.length) filter.status = { $in: statuses };
  }
  if (query.paymentStatus && PAYMENT_STATUS[query.paymentStatus]) filter.paymentStatus = query.paymentStatus;
  if (query.area) filter['pickup.areaName'] = query.area;
  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) filter.createdAt.$gte = new Date(query.from);
    if (query.to) filter.createdAt.$lte = new Date(`${query.to}T23:59:59.999Z`);
  }

  const { page, limit, skip, sort } = paging(query, {
    allowedSort: ['createdAt', 'estimatedFee', 'finalFee', 'pickup.preferredDate', 'requestNumber', 'status'],
  });
  const [data, total] = await Promise.all([
    CollectionRequest.find(filter).sort(sort).skip(skip).limit(limit).select('-statusHistory').lean(),
    CollectionRequest.countDocuments(filter),
  ]);
  return { data, meta: pageMeta(total, page, limit) };
}
