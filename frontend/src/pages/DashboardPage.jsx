import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  FlaskConical,
  PiggyBank,
  Plus,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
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
import StatCard from '../components/StatCard';
import TransactionModal from '../components/TransactionModal';
import {
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  getBudgetColors,
} from '../utils/formatters';

export default function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [txModal, setTxModal] = useState({ open: false, type: 'expense' });

  const loadDashboard = useCallback(async () => {
    try {
      const res = await api.get('/dashboard');
      setData(res.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to load dashboard.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleLoadSample = async () => {
    setSeeding(true);
    try {
      await api.post('/sample-data');
      toast.success('Sample transactions, budgets, and goals loaded!');
      await loadDashboard();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSeeding(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card h-28 animate-pulse bg-slate-200/60 dark:bg-slate-800/60" />
          ))}
        </div>
        <div className="card h-80 animate-pulse bg-slate-200/60 dark:bg-slate-800/60" />
      </div>
    );
  }

  const summary = data?.summary || {};
  const isEmpty = (summary.transaction_count || 0) === 0;

  return (
    <div className="space-y-6">
      {/* Welcome Header & Quick Add */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-900 dark:text-white">
            Welcome back, {user?.full_name}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Financial overview &amp; {summary.current_month_label || 'Current Month'} summary:
            Income{' '}
            <strong className="text-green-600 tabular-nums">
              {formatCurrency(summary.current_month_income || 0, currency)}
            </strong>{' '}
            &middot; Expenses{' '}
            <strong className="text-red-500 tabular-nums">
              {formatCurrency(summary.current_month_expenses || 0, currency)}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setTxModal({ open: true, type: 'income' })}
            className="btn-secondary text-sm"
          >
            <Plus className="h-4 w-4 text-green-600" />
            Add Income
          </button>
          <button
            type="button"
            onClick={() => setTxModal({ open: true, type: 'expense' })}
            className="btn-primary text-sm"
          >
            <Plus className="h-4 w-4" />
            Quick Add Transaction
          </button>
        </div>
      </div>

      {/* Empty State Onboarding */}
      {isEmpty && (
        <div className="card border-teal-200 bg-gradient-to-r from-teal-50/80 via-white to-slate-50 p-6 dark:border-teal-900/50 dark:from-teal-950/30 dark:via-slate-900 dark:to-slate-900">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-3 py-1 text-xs font-semibold text-teal-800 dark:bg-teal-900/60 dark:text-teal-300">
                <Sparkles className="h-3.5 w-3.5" />
                Getting Started
              </span>
              <h2 className="mt-2.5 font-display text-xl font-bold text-navy-900 dark:text-white">
                Your financial ledger is ready
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Add your first transaction to see live charts, budgets, and savings insights—or
                populate realistic sample data with one click.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setTxModal({ open: true, type: 'expense' })}
                className="btn-primary"
              >
                <Plus className="h-4 w-4" />
                Add Transaction
              </button>
              <button
                type="button"
                onClick={handleLoadSample}
                disabled={seeding}
                className="btn-secondary"
              >
                <FlaskConical className="h-4 w-4 text-teal-600" />
                {seeding ? 'Populating...' : 'Populate Sample Data'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4 Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Balance"
          value={formatCurrency(summary.total_balance || 0, currency)}
          icon={Wallet}
          accent="navy"
        />
        <StatCard
          title="Total Income"
          value={formatCurrency(summary.total_income || 0, currency)}
          icon={TrendingUp}
          accent="green"
        />
        <StatCard
          title="Total Expenses"
          value={formatCurrency(summary.total_expenses || 0, currency)}
          icon={TrendingDown}
          accent="red"
        />
        <StatCard
          title="Monthly Savings"
          value={formatCurrency(summary.monthly_savings || 0, currency)}
          icon={PiggyBank}
          trend={summary.savings_rate}
          trendLabel="savings rate this month"
          accent="blue"
        />
      </div>

      {/* Charts Row 1: Monthly Income vs Expenses Bar + Expense Distribution Pie */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="card p-5 lg:col-span-7">
          <div className="mb-4">
            <h2 className="font-display text-base font-bold">Monthly Income vs Expenses</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              6-month cashflow comparison from your stored records
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.monthly_comparison || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.35} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis
                  tick={{ fontSize: 11 }}
                  stroke="#64748b"
                  tickFormatter={(v) => formatCompactCurrency(v, currency)}
                />
                <Tooltip formatter={(v) => formatCurrency(v, currency)} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="income" name="Income" fill="#0D9488" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill="#EF4444" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5 lg:col-span-5">
          <div className="mb-3">
            <h2 className="font-display text-base font-bold">Expense Distribution</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Spending breakdown by category
            </p>
          </div>

          {(data?.expense_distribution || []).length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-500">
              No expense records yet.
            </div>
          ) : (
            <div className="grid items-center gap-4 sm:grid-cols-2">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.expense_distribution}
                      dataKey="amount"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={76}
                      paddingAngle={2}
                    >
                      {data.expense_distribution.map((item) => (
                        <Cell key={item.category} fill={item.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => formatCurrency(v, currency)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {data.expense_distribution.map((cat) => (
                  <div key={cat.category} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 truncate">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="truncate">{cat.category}</span>
                    </div>
                    <span className="font-semibold tabular-nums">{cat.percentage}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Spending Trend Line Chart */}
      <div className="card p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold">Monthly Spending Trend</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Expense trajectory across recent months
            </p>
          </div>
          <Link
            to="/analytics"
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:underline"
          >
            Full Analytics <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data?.monthly_comparison || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.35} />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#64748b" />
              <YAxis
                tick={{ fontSize: 11 }}
                stroke="#64748b"
                tickFormatter={(v) => formatCompactCurrency(v, currency)}
              />
              <Tooltip formatter={(v) => formatCurrency(v, currency)} />
              <Line
                type="monotone"
                dataKey="expenses"
                name="Expenses"
                stroke="#1E3A8A"
                strokeWidth={2.5}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
              />
              <Line
                type="monotone"
                dataKey="savings"
                name="Net Savings"
                stroke="#0D9488"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Transactions + Budget Indicators */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="card p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold">Recent Activity</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Latest recorded income and expenses
              </p>
            </div>
            <Link
              to="/transactions"
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:underline"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {(data?.recent_transactions || []).length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No transactions recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs uppercase text-slate-500 dark:border-slate-800">
                    <th className="pb-2.5 font-semibold">Description</th>
                    <th className="pb-2.5 font-semibold">Category</th>
                    <th className="pb-2.5 font-semibold">Date</th>
                    <th className="pb-2.5 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {data.recent_transactions.map((tx) => {
                    const isInc = tx.type === 'income';
                    return (
                      <tr key={tx.id}>
                        <td className="py-3 pr-2 font-medium text-slate-900 dark:text-white">
                          <div className="flex items-center gap-2">
                            {isInc ? (
                              <ArrowDownLeft className="h-4 w-4 text-green-600" />
                            ) : (
                              <ArrowUpRight className="h-4 w-4 text-red-500" />
                            )}
                            <span>{tx.description}</span>
                          </div>
                        </td>
                        <td className="py-3 pr-2 text-xs text-slate-500">{tx.category}</td>
                        <td className="py-3 pr-2 text-xs text-slate-500">
                          {formatDate(tx.date)}
                        </td>
                        <td
                          className={`py-3 text-right font-semibold tabular-nums ${
                            isInc ? 'text-green-600' : 'text-red-500'
                          }`}
                        >
                          {isInc ? '+' : '-'}
                          {formatCurrency(tx.amount, currency)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold">Budget Utilization</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Active monthly spending indicators
              </p>
            </div>
            <Link
              to="/budgets"
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:underline"
            >
              Manage <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {(data?.budget_indicators || []).length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No budgets set for this month yet.
            </p>
          ) : (
            <div className="space-y-4">
              {data.budget_indicators.slice(0, 4).map((b) => {
                const colors = getBudgetColors(b.percentage);
                return (
                  <div
                    key={b.id}
                    className="rounded-xl border border-slate-100 p-3.5 dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold">{b.name}</p>
                        <p className="text-xs text-slate-500">{b.category}</p>
                      </div>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${colors.badge}`}
                      >
                        {b.percentage}%
                      </span>
                    </div>
                    <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full ${colors.bar}`}
                        style={{ width: `${Math.min(100, b.percentage)}%` }}
                      />
                    </div>
                    <div className="mt-2 flex justify-between text-xs text-slate-500 tabular-nums">
                      <span>Spent: {formatCurrency(b.spent, currency)}</span>
                      <span>Limit: {formatCurrency(b.allocated, currency)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <TransactionModal
        isOpen={txModal.open}
        onClose={() => setTxModal((p) => ({ ...p, open: false }))}
        onSaved={loadDashboard}
        defaultType={txModal.type}
      />
    </div>
  );
}
