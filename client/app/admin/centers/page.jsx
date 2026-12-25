'use client';
import SimpleCrudPage from '@/components/dashboard/SimpleCrudPage';

export default function AdminCenters() {
  return (
    <SimpleCrudPage
      title="Recycling centers"
      singular="Center"
      subtitle="Operators select an active recycling center when recording sorted waste."
      endpoint="/api/admin/centers"
      sorts={[['name', 'Name A–Z'], ['-createdAt', 'Newest']]}
      fields={[
        { name: 'name', label: 'Center name', required: true, min: 2 },
        { name: 'address', label: 'Address', required: true, min: 5 },
        { name: 'phone', label: 'Phone' },
        { name: 'acceptedCategories', label: 'Accepted categories (comma separated)', type: 'tags', placeholder: 'Plastic, Metal' },
      ]}
      columns={[
        { label: 'Center', render: (c) => <><p className="font-semibold text-neutral">{c.name}</p><p className="text-xs text-base-content/50">{c.phone}</p></> },
        { label: 'Address', render: (c) => <p className="max-w-xs truncate text-sm">{c.address}</p> },
        { label: 'Accepts', render: (c) => <div className="flex max-w-xs flex-wrap gap-1">{(c.acceptedCategories || []).map((a) => <span key={a} className="badge badge-ghost badge-sm">{a}</span>)}</div> },
      ]}
    />
  );
}
