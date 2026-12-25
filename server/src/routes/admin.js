import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { hashPassword } from 'better-auth/crypto';
import { authenticate, requireRole } from '../middleware/auth.js';
import { Category, Area, RecyclingCenter, CollectionRequest, Payment, User, Notification } from '../models/index.js';
import { parse, toId, round2, paging, pageMeta, escapeRegex, slugify } from '../utils/helpers.js';
import { badRequest, notFound, conflict } from '../utils/AppError.js';
import { REQUEST_STATUS, PRE_COLLECTION, COLLECTED_STATES } from '../utils/constants.js';
import { listRequests } from '../utils/requestQuery.js';
import { notify } from '../services/notify.js';
import { adminStats } from '../services/stats.js';

const router = Router();
router.use(authenticate, requireRole('admin'));

const bool = z.union([z.boolean(), z.enum(['true', 'false']).transform((v) => v === 'true')]);
const phone = z.string().trim().regex(/^\+?[0-9\s-]{7,20}$/, 'Enter a valid phone number');

/** search + isActive filter + pagination for simple admin collections */
async function simpleList(Model, req, searchFields, defaultSort = '-createdAt') {
  const filter = {};
  const q = String(req.query.search || '').trim();
  if (q) filter.$or = searchFields.map((f) => ({ [f]: new RegExp(escapeRegex(q), 'i') }));
  if (req.query.status === 'active') filter.isActive = true;
  if (req.query.status === 'inactive') filter.isActive = false;
  const { page, limit, skip, sort } = paging(req.query, { defaultSort, allowedSort: ['createdAt', 'name', 'pricePerKg', 'city'] });
  const [data, total] = await Promise.all([Model.find(filter).sort(sort).skip(skip).limit(limit).lean(), Model.countDocuments(filter)]);
  return { data, meta: pageMeta(total, page, limit) };
}

/* =========================== Waste categories =========================== */
/** Validate a partial update, keeping only the fields that were sent (Zod would otherwise fill in defaults). */
const parsePatch = (schema, body) =>
  Object.fromEntries(Object.entries(parse(schema.partial(), body)).filter(([k]) => Object.hasOwn(body ?? {}, k)));

const categorySchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(60),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(600),
  // Uploaded (Cloudinary) URL, or one of the built-in images shipped in client/public/categories
  image: z.string().trim().regex(/^(https?:\/\/\S+|\/categories\/[\w-]+\.(svg|png|jpe?g|webp))$/i, 'Category image is required'),
  pricePerKg: z.coerce.number({ message: 'Price is required' }).positive('Price per kg must be greater than 0').max(100000),
  examples: z.array(z.string().trim().min(1).max(60)).max(20).optional().default([]),
  isActive: bool.optional().default(true),
});

router.get('/categories', async (req, res) => {
  const result = await simpleList(Category, req, ['name', 'description'], 'name');
  const usage = await CollectionRequest.aggregate([
    { $unwind: '$items' },
    { $match: { 'items.category': { $in: result.data.map((c) => c._id) } } },
    { $group: { _id: '$items.category', count: { $sum: 1 } } },
  ]);
  const used = Object.fromEntries(usage.map((u) => [String(u._id), u.count]));
  result.data = result.data.map((c) => ({ ...c, usageCount: used[String(c._id)] || 0 }));
  res.json({ success: true, ...result });
});

router.get('/categories/:id', async (req, res) => {
  const data = await Category.findById(toId(req.params.id)).lean();
  if (!data) throw notFound('Category not found');
  const usageCount = await CollectionRequest.countDocuments({ 'items.category': data._id });
  res.json({ success: true, data: { ...data, usageCount } });
});

router.post('/categories', async (req, res) => {
  const body = parse(categorySchema, req.body);
  const data = await Category.create({ ...body, slug: slugify(body.name) });
  res.status(201).json({ success: true, message: 'Category created', data });
});

router.patch('/categories/:id', async (req, res) => {
  const body = parsePatch(categorySchema, req.body);
  if (body.name) body.slug = slugify(body.name);
  // Existing requests keep their snapshot (name / unit price) so edits never alter past records.
  const data = await Category.findByIdAndUpdate(toId(req.params.id), body, { new: true, runValidators: true });
  if (!data) throw notFound('Category not found');
  res.json({ success: true, message: 'Category updated', data });
});

router.delete('/categories/:id', async (req, res) => {
  const id = toId(req.params.id);
  if (await CollectionRequest.exists({ 'items.category': id }))
    throw conflict('This category is used in collection records. Deactivate it instead of deleting.');
  const r = await Category.deleteOne({ _id: id });
  if (!r.deletedCount) throw notFound('Category not found');
  res.json({ success: true, message: 'Category deleted' });
});

/* =========================== Service areas =========================== */
const areaSchema = z.object({
  name: z.string().trim().min(2, 'Area name is required').max(80),
  city: z.string().trim().min(2, 'City / district is required').max(80),
  description: z.string().trim().max(300).optional().default(''),
  isActive: bool.optional().default(true),
});
router.get('/areas', async (req, res) => {
  const result = await simpleList(Area, req, ['name', 'city'], 'city');
  const usage = await CollectionRequest.aggregate([
    { $match: { 'pickup.area': { $in: result.data.map((a) => a._id) } } },
    { $group: { _id: '$pickup.area', count: { $sum: 1 } } },
  ]);
  const used = Object.fromEntries(usage.map((u) => [String(u._id), u.count]));
  result.data = result.data.map((a) => ({ ...a, usageCount: used[String(a._id)] || 0 }));
  res.json({ success: true, ...result });
});
router.post('/areas', async (req, res) => {
  const data = await Area.create(parse(areaSchema, req.body));
  res.status(201).json({ success: true, message: 'Area created', data });
});
router.patch('/areas/:id', async (req, res) => {
  const data = await Area.findByIdAndUpdate(toId(req.params.id), parsePatch(areaSchema, req.body), { new: true, runValidators: true });
  if (!data) throw notFound('Area not found');
  res.json({ success: true, message: 'Area updated', data });
});
router.delete('/areas/:id', async (req, res) => {
  const id = toId(req.params.id);
  if (await CollectionRequest.exists({ 'pickup.area': id })) throw conflict('This area has collection requests. Deactivate it instead.');
  const r = await Area.deleteOne({ _id: id });
  if (!r.deletedCount) throw notFound('Area not found');
  res.json({ success: true, message: 'Area deleted' });
});

/* =========================== Recycling centers =========================== */
const centerSchema = z.object({
  name: z.string().trim().min(2, 'Center name is required').max(100),
  address: z.string().trim().min(5, 'Address is required').max(250),
  phone: z.string().trim().max(30).optional().default(''),
  acceptedCategories: z.array(z.string().trim()).optional().default([]),
  isActive: bool.optional().default(true),
});
router.get('/centers', async (req, res) => res.json({ success: true, ...(await simpleList(RecyclingCenter, req, ['name', 'address'], 'name')) }));
router.post('/centers', async (req, res) => {
  const data = await RecyclingCenter.create(parse(centerSchema, req.body));
  res.status(201).json({ success: true, message: 'Recycling center created', data });
});
router.patch('/centers/:id', async (req, res) => {
  const data = await RecyclingCenter.findByIdAndUpdate(toId(req.params.id), parsePatch(centerSchema, req.body), { new: true, runValidators: true });
  if (!data) throw notFound('Recycling center not found');
  res.json({ success: true, message: 'Recycling center updated', data });
});
router.delete('/centers/:id', async (req, res) => {
  const id = toId(req.params.id);
  if (await CollectionRequest.exists({ 'items.recyclingCenter': id })) throw conflict('This center has recycling records. Deactivate it instead.');
  const r = await RecyclingCenter.deleteOne({ _id: id });
  if (!r.deletedCount) throw notFound('Recycling center not found');
  res.json({ success: true, message: 'Recycling center deleted' });
});

/* =========================== Operators =========================== */
const operatorCreate = z.object({
  name: z.string().trim().min(2, 'Full name is required').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  phone,
  password: z
    .string()
    .min(8, 'Temporary password must be at least 8 characters')
    .max(64)
    .regex(/[A-Za-z]/, 'Password must contain a letter')
    .regex(/[0-9]/, 'Password must contain a number'),
  image: z.string().url().or(z.literal('')).optional().default(''),
});
const operatorUpdate = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: phone.optional(),
  image: z.string().url().or(z.literal('')).optional(),
  isActive: bool.optional(),
});

async function operatorCounts(ids) {
  const rows = await CollectionRequest.aggregate([
    { $match: { operator: { $in: ids } } },
    {
      $group: {
        _id: '$operator',
        total: { $sum: 1 },
        active: { $sum: { $cond: [{ $in: ['$status', ['APPROVED', 'SCHEDULED', 'COLLECTED', 'AWAITING_PAYMENT', 'PAID']] }, 1, 0] } },
        completed: { $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] } },
      },
    },
  ]);
  return Object.fromEntries(rows.map((r) => [String(r._id), r]));
}

router.get('/operators', async (req, res) => {
  const filter = { role: 'operator' };
  const q = String(req.query.search || '').trim();
  if (q) filter.$or = ['name', 'email', 'phone'].map((f) => ({ [f]: new RegExp(escapeRegex(q), 'i') }));
  if (req.query.status === 'active') filter.isActive = { $ne: false };
  if (req.query.status === 'inactive') filter.isActive = false;
  const { page, limit, skip, sort } = paging(req.query, { allowedSort: ['createdAt', 'name'] });
  // `?all=1&status=active` is used by the assign-operator picker
  const effLimit = req.query.all ? 200 : limit;
  const [users, total] = await Promise.all([
    User.find(filter, { name: 1, email: 1, phone: 1, image: 1, isActive: 1, createdAt: 1 }).sort(sort).skip(req.query.all ? 0 : skip).limit(effLimit).lean(),
    User.countDocuments(filter),
  ]);
  const counts = await operatorCounts(users.map((u) => u._id));
  const data = users.map((u) => ({ ...u, isActive: u.isActive !== false, stats: counts[String(u._id)] || { total: 0, active: 0, completed: 0 } }));
  res.json({ success: true, data, meta: pageMeta(total, page, effLimit) });
});

router.get('/operators/:id', async (req, res) => {
  const id = toId(req.params.id);
  const user = await User.findOne({ _id: id, role: 'operator' }, { name: 1, email: 1, phone: 1, image: 1, isActive: 1, createdAt: 1 }).lean();
  if (!user) throw notFound('Operator not found');
  const [stats] = await CollectionRequest.aggregate([
    { $match: { operator: id } },
    {
      $facet: {
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        weight: [
          { $match: { status: { $in: COLLECTED_STATES } } },
          { $unwind: '$items' },
          { $group: { _id: null, collected: { $sum: '$items.actualWeight' }, recycled: { $sum: { $ifNull: ['$items.recyclableWeight', 0] } } } },
        ],
        requests: [
          { $sort: { createdAt: -1 } },
          { $limit: 20 },
          { $project: { requestNumber: 1, status: 1, paymentStatus: 1, customerInfo: 1, 'pickup.areaName': 1, 'pickup.preferredDate': 1, finalFee: 1, estimatedFee: 1, createdAt: 1 } },
        ],
      },
    },
  ]);
  res.json({
    success: true,
    data: {
      ...user,
      isActive: user.isActive !== false,
      statusDistribution: stats.byStatus.map((s) => ({ status: s._id, count: s.count })),
      totalAssigned: stats.byStatus.reduce((s, x) => s + x.count, 0),
      collectedKg: round2(stats.weight[0]?.collected || 0),
      recycledKg: round2(stats.weight[0]?.recycled || 0),
      requests: stats.requests,
    },
  });
});

// Only admins can create operator accounts. Written in Better Auth's own schema so the operator can sign in normally.
router.post('/operators', async (req, res) => {
  const body = parse(operatorCreate, req.body);
  if (await User.exists({ email: body.email })) throw conflict('An account with this email already exists');
  const now = new Date();
  const _id = new mongoose.Types.ObjectId();
  await User.collection.insertOne({
    _id,
    name: body.name,
    email: body.email,
    emailVerified: true,
    image: body.image || null,
    phone: body.phone,
    role: 'operator',
    isActive: true,
    createdAt: now,
    updatedAt: now,
  });
  try {
    await mongoose.connection.collection('account').insertOne({
      accountId: _id.toHexString(),
      providerId: 'credential',
      userId: _id,
      password: await hashPassword(body.password),
      createdAt: now,
      updatedAt: now,
    });
  } catch (err) {
    await User.collection.deleteOne({ _id });
    throw err;
  }
  await notify(_id, { title: 'Welcome aboard', message: 'Your operator account is ready. Please change your temporary password.', type: 'info', link: '/operator/dashboard' });
  res.status(201).json({ success: true, message: 'Operator account created', data: { _id, name: body.name, email: body.email, phone: body.phone } });
});

router.patch('/operators/:id', async (req, res) => {
  const id = toId(req.params.id);
  const body = parse(operatorUpdate, req.body);
  const user = await User.findOneAndUpdate({ _id: id, role: 'operator' }, { $set: { ...body, updatedAt: new Date() } }, { new: true, projection: { name: 1, email: 1, phone: 1, image: 1, isActive: 1 } }).lean();
  if (!user) throw notFound('Operator not found');
  if (body.isActive === false) {
    // Revoke active sessions so a deactivated operator is signed out immediately
    await mongoose.connection.collection('session').deleteMany({ userId: id });
  }
  res.json({ success: true, message: body.isActive === false ? 'Operator deactivated' : 'Operator updated', data: user });
});

router.delete('/operators/:id', async (req, res) => {
  const id = toId(req.params.id);
  const op = await User.findOne({ _id: id, role: 'operator' }).lean();
  if (!op) throw notFound('Operator not found');
  if (await CollectionRequest.exists({ operator: id }))
    throw conflict('This operator has collection records. Deactivate the account instead of deleting.');
  const db = mongoose.connection;
  await Promise.all([
    User.deleteOne({ _id: id }),
    db.collection('account').deleteMany({ userId: id }),
    db.collection('session').deleteMany({ userId: id }),
    Notification.deleteMany({ user: id }),
  ]);
  res.json({ success: true, message: 'Operator deleted' });
});

/* =========================== Customers (read-only) =========================== */
router.get('/customers', async (req, res) => {
  const filter = { role: 'customer' };
  const q = String(req.query.search || '').trim();
  if (q) filter.$or = ['name', 'email', 'phone'].map((f) => ({ [f]: new RegExp(escapeRegex(q), 'i') }));
  const { page, limit, skip, sort } = paging(req.query, { allowedSort: ['createdAt', 'name'] });
  const [users, total] = await Promise.all([
    User.find(filter, { name: 1, email: 1, phone: 1, image: 1, createdAt: 1 }).sort(sort).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  const counts = await CollectionRequest.aggregate([
    { $match: { customer: { $in: users.map((u) => u._id) } } },
    { $group: { _id: '$customer', requests: { $sum: 1 }, spent: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'PAID'] }, '$finalFee', 0] } } } },
  ]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c]));
  res.json({
    success: true,
    data: users.map((u) => ({ ...u, requests: map[String(u._id)]?.requests || 0, spent: round2(map[String(u._id)]?.spent || 0) })),
    meta: pageMeta(total, page, limit),
  });
});

/* =========================== Collection requests =========================== */
router.get('/requests', async (req, res) => {
  const result = await listRequests({}, req.query, { searchCustomer: true });
  res.json({ success: true, ...result });
});

router.get('/requests/:id', async (req, res) => {
  const data = await CollectionRequest.findById(toId(req.params.id)).lean();
  if (!data) throw notFound('Request not found');
  const payments = await Payment.find({ request: data._id }).sort({ createdAt: -1 }).lean();
  res.json({ success: true, data: { ...data, payments } });
});

async function activeOperator(operatorId) {
  const op = await User.findOne({ _id: toId(operatorId), role: 'operator', isActive: { $ne: false } }).lean();
  if (!op) throw badRequest('Select an active operator');
  return op;
}

router.patch('/requests/:id/approve', async (req, res) => {
  const op = await activeOperator(req.body?.operatorId);
  const doc = await CollectionRequest.findById(toId(req.params.id));
  if (!doc) throw notFound('Request not found');
  if (doc.status !== REQUEST_STATUS.REQUESTED) throw conflict(`Only REQUESTED requests can be approved (current: ${doc.status})`);
  doc.operator = op._id;
  doc.operatorInfo = { name: op.name, email: op.email, phone: op.phone };
  doc.approvedAt = new Date();
  doc.pushStatus(REQUEST_STATUS.APPROVED, req.user, `Approved and assigned to ${op.name}`);
  await doc.save();
  await Promise.all([
    notify(doc.customer, { title: 'Request approved', message: `${doc.requestNumber} was approved. Operator ${op.name} will schedule your pickup.`, type: 'approved', link: `/dashboard/requests/${doc._id}` }),
    notify(op._id, { title: 'New assignment', message: `You were assigned ${doc.requestNumber} in ${doc.pickup.areaName}.`, type: 'assigned', link: `/operator/requests/${doc._id}` }),
  ]);
  res.json({ success: true, message: 'Request approved and operator assigned', data: doc });
});

router.patch('/requests/:id/assign', async (req, res) => {
  const op = await activeOperator(req.body?.operatorId);
  const doc = await CollectionRequest.findById(toId(req.params.id));
  if (!doc) throw notFound('Request not found');
  if (![REQUEST_STATUS.APPROVED, REQUEST_STATUS.SCHEDULED].includes(doc.status))
    throw conflict('Operators can only be reassigned before collection starts');
  if (String(doc.operator) === String(op._id)) throw badRequest('This operator is already assigned');
  const previous = doc.operator;
  doc.operator = op._id;
  doc.operatorInfo = { name: op.name, email: op.email, phone: op.phone };
  // New operator must confirm the schedule again
  doc.schedule = undefined;
  doc.pushStatus(REQUEST_STATUS.APPROVED, req.user, `Reassigned to ${op.name}`);
  await doc.save();
  await Promise.all([
    notify(previous, { title: 'Assignment removed', message: `${doc.requestNumber} was reassigned to another operator.`, type: 'info' }),
    notify(op._id, { title: 'New assignment', message: `You were assigned ${doc.requestNumber} in ${doc.pickup.areaName}.`, type: 'assigned', link: `/operator/requests/${doc._id}` }),
    notify(doc.customer, { title: 'Operator changed', message: `${doc.requestNumber} is now handled by ${op.name}.`, type: 'info', link: `/dashboard/requests/${doc._id}` }),
  ]);
  res.json({ success: true, message: 'Operator reassigned', data: doc });
});

router.patch('/requests/:id/reject', async (req, res) => {
  const reason = String(req.body?.reason || '').trim();
  if (reason.length < 5) throw badRequest('Enter a rejection reason (at least 5 characters)');
  const doc = await CollectionRequest.findById(toId(req.params.id));
  if (!doc) throw notFound('Request not found');
  if (!PRE_COLLECTION.includes(doc.status)) throw conflict('Requests can only be rejected before collection starts');
  doc.rejectionReason = reason.slice(0, 500);
  doc.pushStatus(REQUEST_STATUS.REJECTED, req.user, reason);
  await doc.save();
  await Promise.all([
    notify(doc.customer, { title: 'Request rejected', message: `${doc.requestNumber} was rejected: ${reason}`, type: 'rejected', link: `/dashboard/requests/${doc._id}` }),
    doc.operator && notify(doc.operator, { title: 'Assignment withdrawn', message: `${doc.requestNumber} was rejected by admin.`, type: 'info' }),
  ]);
  res.json({ success: true, message: 'Request rejected', data: doc });
});

router.patch('/requests/:id/cancel', async (req, res) => {
  const reason = String(req.body?.reason || '').trim() || 'Cancelled by admin';
  const doc = await CollectionRequest.findById(toId(req.params.id));
  if (!doc) throw notFound('Request not found');
  if (!PRE_COLLECTION.includes(doc.status)) throw conflict('Requests can only be cancelled before collection starts');
  doc.cancellationReason = reason.slice(0, 500);
  doc.pushStatus(REQUEST_STATUS.CANCELLED, req.user, reason);
  await doc.save();
  await Promise.all([
    notify(doc.customer, { title: 'Request cancelled', message: `${doc.requestNumber} was cancelled: ${reason}`, type: 'cancel', link: `/dashboard/requests/${doc._id}` }),
    doc.operator && notify(doc.operator, { title: 'Request cancelled', message: `${doc.requestNumber} was cancelled by admin.`, type: 'cancel' }),
  ]);
  res.json({ success: true, message: 'Request cancelled', data: doc });
});

router.delete('/requests/:id', async (req, res) => {
  const id = toId(req.params.id);
  const doc = await CollectionRequest.findById(id).lean();
  if (!doc) throw notFound('Request not found');
  const hasCollection = doc.collectionDetails?.collectedAt || COLLECTED_STATES.includes(doc.status);
  if (hasCollection || (await Payment.exists({ request: id })))
    throw conflict('Requests with collection or payment records cannot be deleted');
  if (![REQUEST_STATUS.REJECTED, REQUEST_STATUS.CANCELLED].includes(doc.status))
    throw conflict('Reject or cancel the request before deleting it');
  await CollectionRequest.deleteOne({ _id: id });
  res.json({ success: true, message: 'Request deleted' });
});

/* =========================== Dashboard stats =========================== */
router.get('/stats', async (_req, res) => {
  res.json({ success: true, data: await adminStats() });
});

export default router;
