'use client';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, Legend, AreaChart, Area } from 'recharts';
import { STATUS_META, monthLabel } from '@/lib/format';

export const PALETTE = ['#0f8a5f', '#1f6f8b', '#f2a93b', '#7a6ff0', '#ef7aa1', '#7cc95b', '#8d9aa8', '#3aa6d8'];

export function ChartCard({ title, subtitle, children, className = '' }) {
  return (
    <div className={`card-soft p-5 ${className}`}>
      <h3 className="font-semibold text-neutral">{title}</h3>
      {subtitle && <p className="text-xs text-base-content/50">{subtitle}</p>}
      <div className="mt-4 h-72 w-full">{children}</div>
    </div>
  );
}

function Empty() {
  return <div className="grid h-full place-items-center text-sm text-base-content/40">No data yet</div>;
}

const tooltipStyle = { borderRadius: 12, border: '1px solid #e1ede6', fontSize: 12 };

export function MonthlyBar({ data, dataKey, name, color = PALETTE[0], format }) {
  if (!data?.length) return <Empty />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ left: -10, right: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e8efe9" vertical={false} />
        <XAxis dataKey="month" tickFormatter={monthLabel} tick={{ fontSize: 11 }} />
        <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
        <Tooltip contentStyle={tooltipStyle} labelFormatter={monthLabel} formatter={(v) => [format ? format(v) : v, name]} />
        <Bar dataKey={dataKey} name={name} fill={color} radius={[6, 6, 0, 0]} maxBarSize={36} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function MonthlyArea({ data, dataKey, name, color = PALETTE[1], format }) {
  if (!data?.length) return <Empty />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ left: -4, right: 8 }}>
        <defs>
          <linearGradient id={`g-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity={0.35} />
            <stop offset="1" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#e8efe9" vertical={false} />
        <XAxis dataKey="month" tickFormatter={monthLabel} tick={{ fontSize: 11 }} />
        <YAxis tick={{ fontSize: 11 }} />
        <Tooltip contentStyle={tooltipStyle} labelFormatter={monthLabel} formatter={(v) => [format ? format(v) : v, name]} />
        <Area type="monotone" dataKey={dataKey} name={name} stroke={color} strokeWidth={2.5} fill={`url(#g-${dataKey})`} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function Donut({ data, nameKey = 'name', valueKey = 'value', colors, format }) {
  const rows = (data || []).filter((d) => d[valueKey] > 0);
  if (!rows.length) return <Empty />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={rows} dataKey={valueKey} nameKey={nameKey} innerRadius="55%" outerRadius="80%" paddingAngle={2}>
          {rows.map((r, i) => <Cell key={i} fill={colors?.[i] || r.color || PALETTE[i % PALETTE.length]} />)}
        </Pie>
        <Tooltip contentStyle={tooltipStyle} formatter={(v, n) => [format ? format(v) : v, n]} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function StatusDonut({ data }) {
  const rows = (data || []).map((d) => ({ name: STATUS_META[d.status]?.label || d.status, value: d.count, color: STATUS_META[d.status]?.color }));
  return <Donut data={rows} />;
}

export function HorizontalBars({ data, nameKey = 'name', bars, format }) {
  if (!data?.length) return <Empty />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ left: 20, right: 12 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e8efe9" horizontal={false} />
        <XAxis type="number" tick={{ fontSize: 11 }} />
        <YAxis type="category" dataKey={nameKey} tick={{ fontSize: 11 }} width={110} />
        <Tooltip contentStyle={tooltipStyle} formatter={(v, n) => [format ? format(v) : v, n]} />
        {bars.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
        {bars.map((b, i) => (
          <Bar key={b.key} dataKey={b.key} name={b.name} stackId={b.stack} fill={b.color || PALETTE[i]} radius={b.stack ? 0 : [0, 6, 6, 0]} maxBarSize={22} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
