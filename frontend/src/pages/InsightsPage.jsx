import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/formatters';

function getInsightBadge(type) {
  if (type === 'alert') {
    return {
      icon: ShieldAlert,
      style: 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-300',
      label: 'Alert',
    };
  }
  if (type === 'warning') {
    return {
      icon: AlertTriangle,
      style: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/60 dark:text-amber-300',
      label: 'Attention',
    };
  }
  if (type === 'positive') {
    return {
      icon: CheckCircle2,
      style: 'border-green-200 bg-green-50 text-green-700 dark:border-green-900/60 dark:bg-green-950/60 dark:text-green-300',
      label: 'Positive',
    };
  }
  return {
    icon: Lightbulb,
    style: 'border-teal-200 bg-teal-50 text-teal-800 dark:border-teal-900/60 dark:bg-teal-950/60 dark:text-teal-300',
    label: 'Insight',
  };
}

export default function InsightsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadInsights = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/insights');
      setData(res.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to compute insights.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadInsights();
  }, [loadInsights]);

  const summary = data?.summary || {};
  const insights = data?.insights || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-900 dark:text-white">
            Financial Insights
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Rule-based calculations computed directly from your Python backend ledger
          </p>
        </div>

        <button type="button" onClick={loadInsights} className="btn-secondary">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Analysis
        </button>
      </div>

      {/* Top Snapshot Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Highest Spending Category</p>
          <p className="mt-1.5 font-display text-lg font-bold">
            {summary.highest_category
              ? `${summary.highest_category.category} (${formatCurrency(
                  summary.highest_category.amount,
                  currency
                )})`
              : '—'}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Income Spent</p>
          <p className="mt-1.5 font-display text-lg font-bold tabular-nums">
            {summary.income_spent_pct ?? 0}%
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Monthly Savings Rate</p>
          <p className="mt-1.5 font-display text-lg font-bold text-teal-600 tabular-nums">
            {summary.savings_rate ?? 0}%
          </p>
        </div>
      </div>

      {/* Insights List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card h-24 animate-pulse bg-slate-200/60 dark:bg-slate-800/60" />
          ))}
        </div>
      ) : (
        <div className="space-y-3.5">
          {insights.map((item) => {
            const badge = getInsightBadge(item.type);
            const Icon = badge.icon;
            return (
              <div key={item.id} className="card flex items-start gap-4 p-5 transition hover:shadow-card">
                <div className={`rounded-xl border p-2.5 ${badge.style}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {item.title}
                    </h3>
                    <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${badge.style}`}>
                      {badge.label}
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.message}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
