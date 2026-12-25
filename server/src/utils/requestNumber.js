import crypto from 'node:crypto';
import { CollectionRequest } from '../models/CollectionRequest.js';

export async function generateRequestNumber() {
  const d = new Date();
  const date = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  for (let i = 0; i < 5; i++) {
    const rand = crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 5);
    const num = `WC-${date}-${rand}`;
    if (!(await CollectionRequest.exists({ requestNumber: num }))) return num;
  }
  return `WC-${date}-${Date.now().toString(36).toUpperCase()}`;
}
