import { useCallback, useEffect, useState } from 'react';
import { FileSpreadsheet, FileText } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { currentMonthStr, formatCurrency, formatDate } from '../utils/formatters';

export default function ReportsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const [mode, setMode] = useState('monthly');
  const [month, setMonth] = useState(currentMonthStr());
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const buildParams = useCallback(() => {
    if (mode === 'custom') {
      return { start_date: startDate, end_date: endDate };
    }
    return { month };
  }, [mode, month, startDate, endDate]);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/reports', { params: buildParams() });
      setReport(data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load financial report.'));
    } finally {
      setLoading(false);
    }
  }, [buildParams, toast]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleDownloadCsv = async () => {
    setDownloading(true);
    try {
      const response = await api.get('/reports', {
        params: { ...buildParams(), format: 'csv' },
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `finsight-report-${report?.slug || month}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success('CSV report downloaded.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to download CSV report.'));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-900 dark:text-white">
            Financial Reports
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Review monthly summaries and download transaction reports as CSV
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadCsv}
          disabled={downloading}
          className="btn-primary"
        >
          <FileSpreadsheet className="h-4 w-4" />
          {downloading ? 'Downloading...' : 'Download CSV Report'}
        </button>
      </div>

      {/* Filters */}
      <div className="card flex flex-wrap items-end justify-between gap-4 p-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setMode('monthly')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                mode === 'monthly'
                  ? 'bg-white text-teal-600 shadow-sm dark:bg-slate-900'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setMode('custom')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                mode === 'custom'
                  ? 'bg-white text-teal-600 shadow-sm dark:bg-slate-900'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Custom Range
            </button>
          </div>

          {mode === 'monthly' ? (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">Select Month</label>
              <input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="input-field py-1.5 text-sm"
              />
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="input-field py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">End Date</label>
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
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <FileText className="h-4 w-4 text-teal-600" />
          Period: <strong className="text-slate-900 dark:text-white">{report?.period_label}</strong>
        </div>
      </div>

      {loading ? (
        <div className="card h-64 animate-pulse bg-slate-200/60 dark:bg-slate-800/60" />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="card p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">Total Income</p>
              <p className="mt-1.5 font-display text-xl font-bold text-green-600 tabular-nums">
                {formatCurrency(report?.summary?.total_income || 0, currency)}
              </p>
            </div>
            <div className="card p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">Total Expenses</p>
              <p className="mt-1.5 font-display text-xl font-bold text-red-500 tabular-nums">
                {formatCurrency(report?.summary?.total_expenses || 0, currency)}
              </p>
            </div>
            <div className="card p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">Total Savings</p>
              <p className="mt-1.5 font-display text-xl font-bold text-teal-600 tabular-nums">
                {formatCurrency(report?.summary?.total_savings || 0, currency)}
              </p>
            </div>
          </div>

          <div className="card p-5">
            <h2 className="font-display text-base font-bold">Category-Wise Expense Summary</h2>
            <div className="mt-4 space-y-2.5">
              {(report?.category_summary || []).length === 0 ? (
                <p className="text-sm text-slate-500">No expenses recorded in this period.</p>
              ) : (
                report.category_summary.map((c) => (
                  <div key={c.category} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: c.color }}
                      />
                      <span>{c.category}</span>
                      <span className="text-xs text-slate-400">({c.count} items)</span>
                    </div>
                    <div className="tabular-nums">
                      <span className="font-semibold">{formatCurrency(c.amount, currency)}</span>
                      <span className="ml-2 text-xs text-slate-500">{c.percentage}%</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
              <h2 className="font-display text-base font-bold">
                Transaction History ({report?.transactions?.length || 0})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/50">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Description</th>
                    <th className="px-4 py-3 font-semibold">Category</th>
                    <th className="px-4 py-3 font-semibold">Type</th>
                    <th className="px-4 py-3 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(report?.transactions || []).length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                        No transactions in this period.
                      </td>
                    </tr>
                  ) : (
                    report.transactions.map((t) => (
                      <tr key={t.id}>
                        <td className="px-4 py-3 text-xs text-slate-500">{formatDate(t.date)}</td>
                        <td className="px-4 py-3 font-medium">{t.description}</td>
                        <td className="px-4 py-3 text-xs">{t.category}</td>
                        <td className="px-4 py-3 text-xs font-semibold capitalize">
                          <span className={t.type === 'income' ? 'text-green-600' : 'text-red-500'}>
                            {t.type}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">
                          {formatCurrency(t.amount, currency)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
