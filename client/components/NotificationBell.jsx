'use client';
import Link from 'next/link';
import { useEffect, useState, useCallback } from 'react';
import { FiBell, FiCheckCircle } from 'react-icons/fi';
import { api } from '@/lib/api';
import { timeAgo } from '@/lib/format';

export default function NotificationBell() {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await api('/api/notifications?limit=15');
      setItems(res.data);
      setUnread(res.unread);
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: fetch / sync from external data
    load();
    const t = setInterval(load, 45_000); // simple polling, no websockets needed
    return () => clearInterval(t);
  }, [load]);

  async function markAll() {
    await api('/api/notifications/read-all', { method: 'PATCH' }).catch(() => {});
    setItems((x) => x.map((n) => ({ ...n, isRead: true })));
    setUnread(0);
  }
  async function markOne(n) {
    if (n.isRead) return;
    setItems((x) => x.map((i) => (i._id === n._id ? { ...i, isRead: true } : i)));
    setUnread((u) => Math.max(0, u - 1));
    api(`/api/notifications/${n._id}/read`, { method: 'PATCH' }).catch(() => {});
  }

  return (
    <div className="dropdown dropdown-end">
      <button tabIndex={0} className="btn btn-circle btn-ghost" aria-label="Notifications">
        <div className="indicator">
          <FiBell className="text-xl" />
          {unread > 0 && <span className="badge indicator-item badge-error badge-xs h-4 min-w-4 px-1 text-[10px] text-white">{unread > 9 ? '9+' : unread}</span>}
        </div>
      </button>
      <div tabIndex={0} className="dropdown-content z-50 mt-3 w-80 max-w-[90vw] rounded-2xl border border-base-300 bg-base-100 shadow-xl">
        <div className="flex items-center justify-between border-b border-base-200 px-4 py-3">
          <p className="font-semibold text-neutral">Notifications</p>
          {unread > 0 && (
            <button className="btn btn-ghost btn-xs text-primary" onClick={markAll}>
              <FiCheckCircle /> Mark all read
            </button>
          )}
        </div>
        <ul className="max-h-96 overflow-y-auto">
          {loading && <li className="p-4 text-sm text-base-content/50">Loading…</li>}
          {!loading && items.length === 0 && <li className="p-6 text-center text-sm text-base-content/50">You&apos;re all caught up.</li>}
          {items.map((n) => {
            const body = (
              <div className={`flex gap-3 px-4 py-3 transition hover:bg-base-200 ${n.isRead ? '' : 'bg-primary/5'}`}>
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.isRead ? 'bg-transparent' : 'bg-primary'}`} />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-neutral">{n.title}</p>
                  <p className="text-xs text-base-content/70">{n.message}</p>
                  <p className="mt-1 text-[11px] text-base-content/40">{timeAgo(n.createdAt)}</p>
                </div>
              </div>
            );
            return (
              <li key={n._id} className="border-b border-base-200 last:border-0" onClick={() => markOne(n)}>
                {n.link ? <Link href={n.link}>{body}</Link> : body}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
