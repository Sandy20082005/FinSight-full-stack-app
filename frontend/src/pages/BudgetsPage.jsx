import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Edit2, Plus, Trash2, Wallet } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import {
  EXPENSE_CATEGORIES,
  currentMonthStr,
  formatCurrency,
  getBudgetColors,
} from '../utils/formatters';

export default function BudgetsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const [monthFilter, setMonthFilter] = useState(currentMonthStr());
  const [showAllMonths, setShowAllMonths] = useState(false);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  const [form, setForm] = useState({
    name: '',
    category: EXPENSE_CATEGORIES[0],
    limit: '',
    month: currentMonthStr(),
  });
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadBudgets = useCallback(async () => {
    setLoading(true);
    try {
      const params = showAllMonths ? {} : { month: monthFilter };
      const { data } = await api.get('/budgets', { params });
      setBudgets(data.budgets || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load budgets.'));
    } finally {
      setLoading(false);
    }
  }, [monthFilter, showAllMonths, toast]);

  useEffect(() => {
    loadBudgets();
  }, [loadBudgets]);

  const openCreateModal = () => {
    setEditingBudget(null);
    setForm({
      name: '',
      category: EXPENSE_CATEGORIES[0],
      limit: '',
      month: monthFilter || currentMonthStr(),
    });
    setModalOpen(true);
  };

  const openEditModal = (b) => {
    setEditingBudget(b);
    setForm({
      name: b.name,
      category: b.category,
      limit: String(b.limit),
      month: b.month,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, limit: Number(form.limit) };
      if (editingBudget) {
        await api.put(`/budgets/${editingBudget.id}`, payload);
        toast.success('Budget updated.');
      } else {
        await api.post('/budgets', payload);
        toast.success('Budget created.');
      }
      setModalOpen(false);
      loadBudgets();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/budgets/${deleteTarget.id}`);
      toast.success('Budget deleted.');
      setDeleteTarget(null);
      loadBudgets();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const warningBudgets = budgets.filter((b) => b.percentage >= 75);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-900 dark:text-white">
            Budget Management
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Set monthly or category-specific spending limits and monitor utilization
          </p>
        </div>

        <button type="button" onClick={openCreateModal} className="btn-primary">
          <Plus className="h-4 w-4" />
          Create Budget
        </button>
      </div>

      {/* Filter Bar */}
      <div className="card flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-semibold uppercase text-slate-500">Month:</label>
          <input
            type="month"
            value={monthFilter}
            disabled={showAllMonths}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="input-field w-auto py-1.5 text-sm disabled:opacity-50"
          />
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={showAllMonths}
              onChange={(e) => setShowAllMonths(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-teal-600"
            />
            Show all months
          </label>
        </div>
        <span className="text-xs text-slate-500">{budgets.length} budget(s)</span>
      </div>

      {/* Warnings Banner */}
      {warningBudgets.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/60 dark:bg-amber-950/40">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <h2 className="text-sm font-bold text-amber-950 dark:text-amber-100">
                Spending Alerts ({warningBudgets.length})
              </h2>
              <ul className="mt-1 space-y-1 text-xs text-amber-900 dark:text-amber-200">
                {warningBudgets.map((b) => (
                  <li key={b.id}>
                    &bull; <strong>{b.name}</strong> ({b.category}): {b.percentage}% used (
                    {formatCurrency(b.spent, currency)} of {formatCurrency(b.allocated, currency)})
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Budgets Grid */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((i) => (
            <div key={i} className="card h-44 animate-pulse bg-slate-200/60 dark:bg-slate-800/60" />
          ))}
        </div>
      ) : budgets.length === 0 ? (
        <div className="card flex flex-col items-center justify-center p-12 text-center">
          <Wallet className="h-10 w-10 text-teal-600" />
          <h3 className="mt-3 font-display text-lg font-bold">No budgets found</h3>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            Create a monthly or category budget to monitor spending and receive alerts before
            overspending.
          </p>
          <button type="button" onClick={openCreateModal} className="btn-primary mt-5">
            Create First Budget
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {budgets.map((b) => {
            const colors = getBudgetColors(b.percentage);
            return (
              <div key={b.id} className="card p-5 transition hover:shadow-card">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {b.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {b.category} &middot; {b.month}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(b)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-teal-600 dark:hover:bg-slate-800"
                      aria-label="Edit budget"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(b)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/60"
                      aria-label="Delete budget"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${colors.badge}`}
                  >
                    {colors.label}
                  </span>
                  <span className="font-display text-sm font-bold tabular-nums">
                    {b.percentage}% utilized
                  </span>
                </div>

                <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all ${colors.bar}`}
                    style={{ width: `${Math.min(100, b.percentage)}%` }}
                  />
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                  <div>
                    <p className="text-slate-500">Allocated</p>
                    <p className="mt-0.5 font-semibold tabular-nums">
                      {formatCurrency(b.allocated, currency)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Spent</p>
                    <p className="mt-0.5 font-semibold tabular-nums">
                      {formatCurrency(b.spent, currency)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-slate-500">
                      {b.remaining >= 0 ? 'Remaining' : 'Over by'}
                    </p>
                    <p
                      className={`mt-0.5 font-semibold tabular-nums ${
                        b.remaining < 0 ? 'text-red-500' : 'text-teal-600'
                      }`}
                    >
                      {formatCurrency(Math.abs(b.remaining), currency)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingBudget ? 'Edit Budget' : 'Create Budget'}
        subtitle="Track spending automatically against expenses in the selected month."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Budget Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              className="input-field"
              placeholder="e.g., Monthly Food Budget"
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="input-field"
              >
                <option value="All Categories">All Categories (Overall Monthly)</option>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">Allocated Limit</label>
              <input
                type="number"
                step="0.01"
                min="1"
                value={form.limit}
                onChange={(e) => setForm((p) => ({ ...p, limit: e.target.value }))}
                className="input-field tabular-nums"
                placeholder="10000"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Month</label>
            <input
              type="month"
              value={form.month}
              onChange={(e) => setForm((p) => ({ ...p, month: e.target.value }))}
              className="input-field"
              required
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingBudget ? 'Update Budget' : 'Create Budget'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete Budget"
        message={`Delete "${deleteTarget?.name}"? Your recorded transactions will not be affected.`}
      />
    </div>
  );
}
