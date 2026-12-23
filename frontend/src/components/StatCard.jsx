import { ArrowDownRight, ArrowUpRight } from 'lucide-react';

export default function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  trendLabel = 'vs last month',
  accent = 'blue',
  invertTrendColor = false,
}) {
  const accentStyles = {
    blue: 'bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400',
    green: 'bg-green-50 text-green-600 dark:bg-green-950/60 dark:text-green-400',
    red: 'bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    navy: 'bg-slate-100 text-navy-900 dark:bg-slate-800 dark:text-slate-200',
  };

  const hasTrend = trend !== undefined && trend !== null;
  const isUp = Number(trend) > 0;
  const isDown = Number(trend) < 0;
  const isPositiveOutcome = invertTrendColor ? isDown : isUp;
  const isNegativeOutcome = invertTrendColor ? isUp : isDown;

  return (
    <div className="card p-5 transition hover:shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="mt-2 truncate font-display text-2xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              accentStyles[accent] || accentStyles.blue
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>

      {hasTrend && (
        <div className="mt-3 flex items-center gap-1.5 text-xs">
          <span
            className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-semibold tabular-nums ${
              isPositiveOutcome
                ? 'bg-green-50 text-green-700 dark:bg-green-950/70 dark:text-green-400'
                : isNegativeOutcome
                  ? 'bg-red-50 text-red-700 dark:bg-red-950/70 dark:text-red-400'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            {isUp && <ArrowUpRight className="h-3.5 w-3.5" />}
            {isDown && <ArrowDownRight className="h-3.5 w-3.5" />}
            {Number(trend) > 0 ? `+${trend}%` : `${trend}%`}
          </span>
          <span className="text-slate-500 dark:text-slate-400">{trendLabel}</span>
        </div>
      )}
    </div>
  );
}
