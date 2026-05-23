import { maxByCount } from '../utils/format';

const Card = ({ title, subtitle, children }) => (
  <div className="rounded-[28px] bg-white p-6 shadow-soft">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="font-display text-xl font-semibold text-brand-dark">{title}</p>
        {subtitle ? <p className="mt-1 text-sm text-brand-light">{subtitle}</p> : null}
      </div>
    </div>
    <div className="mt-6">{children}</div>
  </div>
);

export const MiniBarChart = ({ title, subtitle, items, valueKey = 'count', labelKey = 'label' }) => {
  const max = maxByCount(items, valueKey);

  return (
    <Card title={title} subtitle={subtitle}>
      <div className="space-y-4">
        {items.map((item) => (
          <div key={item[labelKey]} className="space-y-2">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="font-medium text-brand-dark">{item[labelKey]}</span>
              <span className="text-brand-light">{item[valueKey]}</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-primary to-brand-secondary"
                style={{ width: `${(Number(item[valueKey] || 0) / max) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
};

export const DonutComparison = ({ title, subtitle, items }) => {
  const total = items.reduce((sum, item) => sum + Number(item.count || 0), 0) || 1;
  let cursor = 0;
  const colors = ['#2563EB', '#22C55E', '#0EA5E9', '#F59E0B'];
  const segments = items.map((item, index) => {
    const value = Number(item.count || 0);
    const size = (value / total) * 100;
    const start = cursor;
    cursor += size;
    return { ...item, color: colors[index % colors.length], start, end: cursor };
  });

  const gradient = segments
    .map((segment) => `${segment.color} ${segment.start}% ${segment.end}%`)
    .join(', ');

  return (
    <Card title={title} subtitle={subtitle}>
      <div className="flex flex-col items-center gap-6 lg:flex-row">
        <div
          className="grid h-40 w-40 place-items-center rounded-full"
          style={{
            background: `conic-gradient(${gradient})`,
          }}
        >
          <div className="grid h-24 w-24 place-items-center rounded-full bg-white text-center">
            <span className="text-xs uppercase tracking-[0.18em] text-brand-light">Total</span>
            <span className="font-display text-2xl font-bold text-brand-dark">{total}</span>
          </div>
        </div>
        <div className="w-full space-y-3">
          {segments.map((segment) => (
            <div key={segment.label} className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: segment.color }} />
                <span className="font-medium text-brand-dark">{segment.label}</span>
              </div>
              <span className="text-sm text-brand-light">{segment.count}</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
};
