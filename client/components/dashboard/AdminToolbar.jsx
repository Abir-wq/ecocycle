'use client';
import { FiSearch } from 'react-icons/fi';

/** Search + active/inactive filter + sort for admin management tables. */
export default function AdminToolbar({ value, onChange, placeholder = 'Search…', sorts = [], showStatus = true }) {
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value, page: 1 });
  return (
    <div className="card-soft mb-4 flex flex-col gap-3 p-4 md:flex-row md:flex-wrap md:items-center">
      <label className="input input-bordered flex w-full items-center gap-2 md:w-auto md:min-w-60 md:flex-1">
        <FiSearch className="text-base-content/50" />
        <input type="search" className="grow" placeholder={placeholder} value={value.search} onChange={set('search')} aria-label="Search" />
      </label>
      <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
        {showStatus && (
          <select className="select select-bordered w-full sm:w-40" value={value.status} onChange={set('status')} aria-label="Filter by status">
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        )}
        {sorts.length > 0 && (
          <select className="select select-bordered w-full sm:w-44" value={value.sort} onChange={set('sort')} aria-label="Sort">
            {sorts.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        )}
      </div>
    </div>
  );
}
