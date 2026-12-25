import mongoose from 'mongoose';
import { badRequest } from './AppError.js';

export const isId = (v) => mongoose.isValidObjectId(v) && String(new mongoose.Types.ObjectId(v)) === String(v);
export const toId = (v) => {
  if (!isId(v)) throw badRequest('Invalid id');
  return new mongoose.Types.ObjectId(v);
};
export const escapeRegex = (s = '') => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

/** Reads page/limit/sort from query with safe bounds. */
export function paging(query, { defaultSort = '-createdAt', allowedSort = [] } = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 10));
  let sort = defaultSort;
  if (query.sort) {
    const field = String(query.sort).replace(/^-/, '');
    if (allowedSort.includes(field)) sort = String(query.sort);
  }
  const sortObj = sort.startsWith('-') ? { [sort.slice(1)]: -1 } : { [sort]: 1 };
  return { page, limit, skip: (page - 1) * limit, sort: sortObj };
}

export const pageMeta = (total, page, limit) => ({ total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) });

export const slugify = (s) =>
  String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

/** Parse body with a zod schema, throwing a 400 with field errors. */
export function parse(schema, data) {
  const r = schema.safeParse(data);
  if (!r.success) {
    const fields = {};
    for (const issue of r.error.issues) fields[issue.path.join('.') || '_'] ??= issue.message;
    throw badRequest(Object.values(fields)[0] || 'Invalid input', fields);
  }
  return r.data;
}
