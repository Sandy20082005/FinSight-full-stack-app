import { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCompactCurrency, formatCurrency } from '../utils/formatters';

export default function AnalyticsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const [filterMode, setFilterMode] = useState('range');
  const [rangeKey, setRangeKey] = useState('6m');
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const params =
        filterMode === 'month'
          ? { month }
          : filterMode === 'custom'
            ? { start_date: startDate, end_date: endDate }
            : { range: rangeKey };

      const { data } = await api.get('/analytics', { params });
      setAnalytics(data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to load analytics.'));
    } finally {
      setLoading(false);
    }
  }, [filterMode, rangeKey, month, startDate, endDate, toast]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const metrics = analytics?.metrics || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-900 dark:text-white">
            Financial Analytics
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Interactive charts computed directly from your Flask JSON ledger
          </p>
        </div>

        {/* Filter Selector */}
        <div className="flex flex-wrap items-center gap-2">
          {['3m', '6m', '12m', 'all'].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setFilterMode('range');
                setRangeKey(r);
              }}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                filterMode === 'range' && rangeKey === r
                  ? 'border-teal-600 bg-teal-600 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {r === 'all' ? 'All Time' : `Last ${r.toUpperCase()}`}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setFilterMode('month')}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              filterMode === 'month'
                ? 'border-teal-600 bg-teal-600 text-white'
                : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            Specific Month
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('custom')}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              filterMode === 'custom'
                ? 'border-teal-600 bg-teal-600 text-white'
                : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            Date Range
          </button>
        </div>
      </div>

      {filterMode === 'month' && (
        <div className="card flex items-center gap-3 p-4">
          <label className="text-xs font-semibold text-slate-500">Select Month:</label>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="input-field w-auto py-1.5 text-sm"
          />
        </div>
      )}

      {filterMode === 'custom' && (
        <div className="card flex flex-wrap items-end gap-4 p-4">
          <div>
            <label className="mb-1 block text-xs font-medium">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="input-field py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">End Date</label>
            <input
              type="date"
              value={endDate}
              min={startDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="input-field py-1.5 text-sm"
            />
          </div>
        </div>
      )}

      {/* Summary Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Total Income</p>
          <p className="mt-1 font-display text-lg font-bold text-green-600 tabular-nums">
            {loading ? '...' : formatCurrency(metrics.total_income || 0, currency)}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Total Expenses</p>
          <p className="mt-1 font-display text-lg font-bold text-red-500 tabular-nums">
            {loading ? '...' : formatCurrency(metrics.total_expenses || 0, currency)}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Net Savings</p>
          <p className="mt-1 font-display text-lg font-bold text-teal-600 tabular-nums">
            {loading ? '...' : formatCurrency(metrics.net_savings || 0, currency)}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Savings Rate</p>
          <p className="mt-1 font-display text-lg font-bold tabular-nums">
            {loading ? '...' : `${metrics.savings_rate ?? 0}%`}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Top Category</p>
          <p className="mt-1 truncate font-display text-lg font-bold">
            {loading ? '...' : metrics.top_category?.category || '—'}
          </p>
        </div>
      </div>

      {/* 1. Monthly Income vs Expenses & 2. Category Distribution */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="card p-5 lg:col-span-7">
          <h2 className="font-display text-base font-bold">Monthly Income vs Expenses</h2>
          <p className="mb-4 text-xs text-slate-500">Spending comparison across months</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.monthly_income_vs_expenses || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.35} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis
                  tick={{ fontSize: 11 }}
                  stroke="#64748b"
                  tickFormatter={(v) => formatCompactCurrency(v, currency)}
                />
                <Tooltip formatter={(v) => formatCurrency(v, currency)} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="income" name="Income" fill="#0D9488" radius={[5, 5, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill="#EF4444" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5 lg:col-span-5">
          <h2 className="font-display text-base font-bold">Category-Wise Expense Distribution</h2>
          <p className="mb-3 text-xs text-slate-500">Share of total expenses by category</p>
          {(analytics?.category_distribution || []).length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-500">
              No expense records in this selection.
            </div>
          ) : (
            <div className="grid items-center gap-4 sm:grid-cols-2">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.category_distribution}
                      dataKey="amount"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={76}
                      paddingAngle={2}
                    >
                      {analytics.category_distribution.map((c) => (
                        <Cell key={c.category} fill={c.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => formatCurrency(v, currency)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {analytics.category_distribution.map((c) => (
                  <div key={c.category} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 truncate">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: c.color }}
                      />
                      <span className="truncate">{c.category}</span>
                    </div>
                    <span className="font-semibold tabular-nums">{c.percentage}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3. Monthly Savings Trends & 4. Income vs Expense Breakdown */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="font-display text-base font-bold">Monthly Savings Trends</h2>
          <p className="mb-4 text-xs text-slate-500">Net monthly savings progression</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics?.monthly_savings_trends || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.35} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis
                  tick={{ fontSize: 11 }}
                  stroke="#64748b"
                  tickFormatter={(v) => formatCompactCurrency(v, currency)}
                />
                <Tooltip formatter={(v) => formatCurrency(v, currency)} />
                <Area
                  type="monotone"
                  dataKey="savings"
                  name="Net Savings"
                  stroke="#0D9488"
                  fill="#0D9488"
                  fillOpacity={0.18}
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="font-display text-base font-bold">Income vs Expense Breakdown</h2>
          <p className="mb-4 text-xs text-slate-500">Total inflow compared to total outflow</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.income_vs_expense_breakdown || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.35} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#64748b" />
                <YAxis
                  tick={{ fontSize: 11 }}
                  stroke="#64748b"
                  tickFormatter={(v) => formatCompactCurrency(v, currency)}
                />
                <Tooltip formatter={(v) => formatCurrency(v, currency)} />
                <Bar dataKey="amount" name="Amount" radius={[8, 8, 0, 0]} barSize={72}>
                  {(analytics?.income_vs_expense_breakdown || []).map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 5. Highest Spending Categories */}
      <div className="card p-5">
        <h2 className="font-display text-base font-bold">Highest Spending Categories</h2>
        <p className="mb-4 text-xs text-slate-500">Top expense categories ranked by total amount</p>
        {(analytics?.highest_spending_categories || []).length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">No expense categories recorded.</p>
        ) : (
          <div className="space-y-3">
            {analytics.highest_spending_categories.map((item, idx) => (
              <div key={item.category} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold">
                    {idx + 1}. {item.category}
                  </span>
                  <span className="tabular-nums">
                    {formatCurrency(item.amount, currency)} ({item.percentage}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, item.percentage)}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
