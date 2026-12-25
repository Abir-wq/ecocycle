import { FiMapPin, FiCalendar, FiUser, FiPhone, FiMail, FiFileText } from 'react-icons/fi';
import { RiRecycleLine } from 'react-icons/ri';
import { StatusBadge, PaymentBadge } from '@/components/ui/Badges';
import StatusTimeline from '@/components/ui/Timeline';
import { money, kg, date, dateTime } from '@/lib/format';

export function InfoCard({ title, icon: Icon, children }) {
  return (
    <div className="card-soft p-5">
      <h3 className="mb-3 flex items-center gap-2 font-semibold text-neutral">{Icon && <Icon className="text-primary" />} {title}</h3>
      <div className="space-y-1.5 text-sm text-base-content/75">{children}</div>
    </div>
  );
}

export function Person({ info, empty = 'Not assigned yet' }) {
  if (!info?.name) return <p className="text-base-content/50">{empty}</p>;
  return (
    <>
      <p className="flex items-center gap-2 font-medium text-neutral"><FiUser /> {info.name}</p>
      {info.phone && <p className="flex items-center gap-2"><FiPhone /> <a href={`tel:${info.phone}`} className="hover:text-primary">{info.phone}</a></p>}
      {info.email && <p className="flex items-center gap-2 break-all"><FiMail /> {info.email}</p>}
    </>
  );
}

export function RequestHeader({ r, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div>
        <p className="text-xs uppercase tracking-wider text-base-content/50">Collection request</p>
        <h1 className="font-mono text-2xl font-bold text-neutral md:text-3xl">{r.requestNumber}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <StatusBadge status={r.status} />
          <PaymentBadge status={r.paymentStatus} />
          <span className="text-xs text-base-content/50">Submitted {dateTime(r.createdAt)}</span>
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function ItemsTable({ r }) {
  const totalEst = r.items.reduce((s, i) => s + i.estimatedWeight, 0);
  const collected = r.items.every((i) => i.actualWeight != null);
  const totalAct = collected ? r.items.reduce((s, i) => s + i.actualWeight, 0) : null;
  return (
    <div className="card-soft overflow-hidden">
      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr><th>Waste category</th><th className="text-right">Estimated</th><th className="text-right">Actual</th><th className="text-right">Unit price</th><th className="text-right">Subtotal</th></tr>
          </thead>
          <tbody>
            {r.items.map((i) => (
              <tr key={i._id}>
                <td>
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {(i.image || i.categoryImage) && <img src={i.image || i.categoryImage} alt="" className="h-10 w-10 rounded-lg object-cover" />}
                    <div>
                      <p className="font-medium text-neutral">{i.categoryName}</p>
                      {i.description && <p className="max-w-56 truncate text-xs text-base-content/50">{i.description}</p>}
                    </div>
                  </div>
                </td>
                <td className="text-right">{kg(i.estimatedWeight)}</td>
                <td className="text-right font-medium">{kg(i.actualWeight)}</td>
                <td className="text-right">{money(i.unitPrice)}</td>
                <td className="text-right">{money((i.actualWeight ?? i.estimatedWeight) * i.unitPrice)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td className="text-neutral">Totals</td>
              <td className="text-right text-neutral">{kg(totalEst)}</td>
              <td className="text-right text-neutral">{kg(totalAct)}</td>
              <td />
              <td className="text-right text-neutral">
                <p className="text-xs font-normal text-base-content/50">Estimated {money(r.estimatedFee)}</p>
                <p className="text-base font-bold text-primary">Final {money(r.finalFee)}</p>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

export function RecyclingSummary({ r }) {
  const any = r.items.some((i) => i.processingStatus === 'PROCESSED');
  if (!any) return null;
  const rec = r.items.reduce((s, i) => s + (i.recyclableWeight || 0), 0);
  const non = r.items.reduce((s, i) => s + (i.nonRecyclableWeight || 0), 0);
  const rate = rec + non > 0 ? Math.round((rec / (rec + non)) * 100) : 0;
  return (
    <div className="card-soft p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 font-semibold text-neutral"><RiRecycleLine className="text-primary" /> Recycling summary</h3>
        <span className="badge badge-success badge-soft">{rate}% recycled</span>
      </div>
      <div className="mb-4 h-3 w-full overflow-hidden rounded-full bg-base-300">
        <div className="h-full bg-success" style={{ width: `${rate}%` }} />
      </div>
      <div className="overflow-x-auto">
        <table className="table table-sm">
          <thead><tr><th>Category</th><th className="text-right">Collected</th><th className="text-right">Recyclable</th><th className="text-right">Non-recyclable</th><th>Center</th><th>Status</th></tr></thead>
          <tbody>
            {r.items.map((i) => (
              <tr key={i._id}>
                <td className="font-medium">
                  {i.categoryName}
                  {i.processingNotes && <p className="max-w-64 whitespace-normal text-xs font-normal text-base-content/60">{i.processingNotes}</p>}
                </td>
                <td className="text-right">{kg(i.actualWeight)}</td>
                <td className="text-right text-success">{kg(i.recyclableWeight)}</td>
                <td className="text-right">{kg(i.nonRecyclableWeight)}</td>
                <td className="text-sm">{i.recyclingCenterName || '—'}</td>
                <td><span className={`badge badge-sm ${i.processingStatus === 'PROCESSED' ? 'badge-success' : 'badge-ghost'}`}>{i.processingStatus}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Info grid + items + recycling + timeline. `aside` renders above the timeline (action panels). */
export default function RequestDetails({ r, showCustomer = true, showOperator = true, aside }) {
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
      <div className="min-w-0 space-y-6">
        {r.status === 'REJECTED' && r.rejectionReason && (
          <div role="alert" className="alert alert-error alert-soft"><span><b>Rejected:</b> {r.rejectionReason}</span></div>
        )}
        {r.status === 'CANCELLED' && (
          <div role="alert" className="alert alert-soft"><span><b>Cancelled:</b> {r.cancellationReason || 'No reason given'}</span></div>
        )}
        <ItemsTable r={r} />
        <div className="grid gap-6 md:grid-cols-2">
          <InfoCard title="Pickup" icon={FiMapPin}>
            <p className="text-neutral">{r.pickup.address}</p>
            <p>{r.pickup.areaName}, {r.pickup.city}</p>
            <p className="pt-2"><span className="text-base-content/50">Preferred:</span> {date(r.pickup.preferredDate)} · {r.pickup.preferredTimeSlot}</p>
            {r.pickup.instructions && <p className="rounded-lg bg-base-200 p-2 text-xs">“{r.pickup.instructions}”</p>}
          </InfoCard>
          <InfoCard title="Schedule & collection" icon={FiCalendar}>
            <p><span className="text-base-content/50">Scheduled pickup:</span> {r.schedule?.date ? `${date(r.schedule.date)} · ${r.schedule.timeSlot}` : 'Not scheduled yet'}</p>
            <p><span className="text-base-content/50">Collected on:</span> {date(r.collectionDetails?.collectedAt)}</p>
            {r.collectionDetails?.notes && <p className="rounded-lg bg-base-200 p-2 text-xs"><FiFileText className="mr-1 inline" />{r.collectionDetails.notes}</p>}
            {r.collectionDetails?.proofImage && (
              <a href={r.collectionDetails.proofImage} target="_blank" rel="noopener noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.collectionDetails.proofImage} alt="Collection proof" className="mt-2 h-28 w-full rounded-lg object-cover" />
              </a>
            )}
          </InfoCard>
          {showCustomer && <InfoCard title="Customer" icon={FiUser}><Person info={r.customerInfo} /></InfoCard>}
          {showOperator && <InfoCard title="Assigned operator" icon={FiUser}><Person info={r.operatorInfo} /></InfoCard>}
        </div>
        <RecyclingSummary r={r} />
      </div>
      <div className="space-y-6">
        {aside}
        <div className="card-soft p-5">
          <h3 className="mb-4 font-semibold text-neutral">Progress</h3>
          <StatusTimeline request={r} />
        </div>
        {r.statusHistory?.length > 0 && (
          <div className="card-soft p-5">
            <h3 className="mb-3 font-semibold text-neutral">Activity log</h3>
            <ul className="space-y-3 text-xs">
              {[...r.statusHistory].reverse().map((h, i) => (
                <li key={i} className="border-l-2 border-primary/30 pl-3">
                  <p className="text-base-content/80">{h.note || h.status}</p>
                  <p className="text-base-content/40">{dateTime(h.at)} · {h.byRole || 'system'}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
