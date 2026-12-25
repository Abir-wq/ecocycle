'use client';
import SimpleCrudPage from '@/components/dashboard/SimpleCrudPage';

export default function AdminAreas() {
  return (
    <SimpleCrudPage
      title="Service areas"
      singular="Area"
      subtitle="Customers can only request pickups from active service areas."
      endpoint="/api/admin/areas"
      defaultSort="city"
      sorts={[['city', 'City A–Z'], ['name', 'Area A–Z'], ['-createdAt', 'Newest']]}
      fields={[
        { name: 'name', label: 'Area name', required: true, min: 2, placeholder: 'Dhanmondi' },
        { name: 'city', label: 'City / district', required: true, min: 2, placeholder: 'Dhaka' },
        { name: 'description', label: 'Short description', type: 'textarea', placeholder: 'Coverage details' },
      ]}
      columns={[
        { label: 'Area', render: (a) => <p className="font-semibold text-neutral">{a.name}</p> },
        { label: 'City / district', render: (a) => a.city },
        { label: 'Description', render: (a) => <p className="max-w-xs truncate text-sm text-base-content/60">{a.description || '—'}</p> },
        { label: 'Requests', className: 'text-right', render: (a) => a.usageCount },
      ]}
    />
  );
}
