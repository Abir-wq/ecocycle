import { FiCheck, FiX } from 'react-icons/fi';
import { FLOW, STATUS_META, dateTime } from '@/lib/format';

/** Simple progress timeline of the normal workflow plus terminal states. */
export default function StatusTimeline({ request }) {
  const history = request.statusHistory || [];
  const terminal = ['REJECTED', 'CANCELLED'].includes(request.status);
  const reached = new Map();
  history.forEach((h) => reached.set(h.status, h.at));
  const currentIdx = FLOW.indexOf(request.status);

  const steps = terminal
    ? [...FLOW.filter((s) => reached.has(s)), request.status]
    : FLOW;

  return (
    <ol className="relative space-y-0">
      {steps.map((s, i) => {
        const done = terminal ? true : FLOW.indexOf(s) <= currentIdx;
        const isCurrent = s === request.status;
        const bad = ['REJECTED', 'CANCELLED'].includes(s);
        return (
          <li key={s} className="relative flex gap-4 pb-6 last:pb-0">
            {i < steps.length - 1 && <span className={`absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5 ${done ? 'bg-primary' : 'bg-base-300'}`} />}
            <span
              className={`z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 text-sm ${
                bad ? 'border-error bg-error text-white' : done ? 'border-primary bg-primary text-white' : 'border-base-300 bg-base-100 text-base-content/40'
              } ${isCurrent && !bad ? 'ring-4 ring-primary/20' : ''}`}
            >
              {bad ? <FiX /> : done ? <FiCheck /> : i + 1}
            </span>
            <div className="pt-1">
              <p className={`text-sm font-semibold ${done ? 'text-neutral' : 'text-base-content/50'}`}>{STATUS_META[s]?.label}</p>
              {reached.get(s) && <p className="text-xs text-base-content/50">{dateTime(reached.get(s))}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
