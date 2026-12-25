import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';

/** Create in-app notifications for one or many users. Never throws (notifications are best-effort). */
export async function notify(userIds, { title, message, type = 'info', link }) {
  try {
    const ids = [].concat(userIds).filter(Boolean);
    if (!ids.length) return;
    await Notification.insertMany(ids.map((user) => ({ user, title, message, type, link })));
  } catch (err) {
    console.error('notify failed', err.message);
  }
}

export async function notifyAdmins(payload) {
  const admins = await User.find({ role: 'admin', isActive: { $ne: false } }, { _id: 1 }).lean();
  return notify(admins.map((a) => a._id), payload);
}
