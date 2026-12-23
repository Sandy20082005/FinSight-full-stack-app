import { useCallback, useEffect, useState } from 'react';
import { Calendar, Edit2, PartyPopper, Plus, Target, Trash2 } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatCurrency, formatDate } from '../utils/formatters';

export default function GoalsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [form, setForm] = useState({
    name: '',
    target_amount: '',
    current_amount: '0',
    target_date: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  const [depositGoal, setDepositGoal] = useState(null);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositing, setDepositing] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadGoals = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/goals');
      setGoals(data.goals || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load savings goals.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  const openCreateModal = () => {
    setEditingGoal(null);
    const future = new Date();
    future.setMonth(future.getMonth() + 6);
    setForm({
      name: '',
      target_amount: '',
      current_amount: '0',
      target_date: future.toISOString().slice(0, 10),
      notes: '',
    });
    setGoalModalOpen(true);
  };

  const openEditModal = (g) => {
    setEditingGoal(g);
    setForm({
      name: g.name,
      target_amount: String(g.target_amount),
      current_amount: String(g.current_amount),
      target_date: g.target_date || '',
      notes: g.notes || '',
    });
    setGoalModalOpen(true);
  };

  const handleSaveGoal = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        target_amount: Number(form.target_amount),
        current_amount: Number(form.current_amount || 0),
      };
      if (editingGoal) {
        await api.put(`/goals/${editingGoal.id}`, payload);
        toast.success('Savings goal updated.');
      } else {
        await api.post('/goals', payload);
        toast.success('Savings goal created.');
      }
      setGoalModalOpen(false);
      loadGoals();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateProgress = async (e) => {
    e.preventDefault();
    if (!depositGoal) return;
    setDepositing(true);
    try {
      const { data } = await api.put(`/goals/${depositGoal.id}`, {
        add_amount: Number(depositAmount),
      });
      if (data.goal?.achieved) {
        toast.success(`Congratulations! You achieved "${depositGoal.name}"!`);
      } else {
        toast.success('Savings progress updated!');
      }
      setDepositGoal(null);
      setDepositAmount('');
      loadGoals();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setDepositing(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/goals/${deleteTarget.id}`);
      toast.success('Savings goal deleted.');
      setDeleteTarget(null);
      loadGoals();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-900 dark:text-white">
            Savings Goals
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Set targets, track your progress, and celebrate milestones
          </p>
        </div>

        <button type="button" onClick={openCreateModal} className="btn-primary">
          <Plus className="h-4 w-4" />
          New Savings Goal
        </button>
      </div>

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2">
          {[1, 2].map((i) => (
            <div key={i} className="card h-52 animate-pulse bg-slate-200/60 dark:bg-slate-800/60" />
          ))}
        </div>
      ) : goals.length === 0 ? (
        <div className="card flex flex-col items-center justify-center p-12 text-center">
          <Target className="h-10 w-10 text-teal-600" />
          <h3 className="mt-3 font-display text-lg font-bold">No savings goals yet</h3>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            Create your first target (such as an Emergency Fund or New Laptop) and track every
            contribution.
          </p>
          <button type="button" onClick={openCreateModal} className="btn-primary mt-5">
            Create Savings Goal
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {goals.map((g) => (
            <div
              key={g.id}
              className={`card p-5 transition hover:shadow-card ${
                g.achieved
                  ? 'border-green-300 bg-gradient-to-br from-green-50/70 via-white to-teal-50/40 dark:border-green-800 dark:from-green-950/30 dark:via-slate-900 dark:to-slate-900'
                  : ''
              }`}
            >
              {/* Celebration Banner when Goal Achieved */}
              {g.achieved && (
                <div className="mb-3 flex items-center gap-2 rounded-xl border border-green-200 bg-green-100/80 px-3 py-2 text-xs font-bold text-green-800 dark:border-green-800 dark:bg-green-900/50 dark:text-green-200">
                  <PartyPopper className="h-4 w-4 shrink-0 text-green-600 dark:text-green-300" />
                  Goal Achieved! Congratulations on reaching your savings target!
                </div>
              )}

              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {g.name}
                  </h3>
                  {g.target_date && (
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                      <Calendar className="h-3.5 w-3.5" />
                      Target date: {formatDate(g.target_date)}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditModal(g)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-teal-600 dark:hover:bg-slate-800"
                    aria-label="Edit goal"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(g)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/60"
                    aria-label="Delete goal"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {g.notes && <p className="mt-2 text-xs text-slate-500">{g.notes}</p>}

              <div className="mt-4 flex items-baseline justify-between">
                <div>
                  <span className="font-display text-xl font-extrabold tabular-nums">
                    {formatCurrency(g.current_amount, currency)}
                  </span>
                  <span className="ml-1.5 text-xs text-slate-500">
                    of {formatCurrency(g.target_amount, currency)}
                  </span>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                    g.achieved
                      ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200'
                      : 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
                  }`}
                >
                  {g.percentage}%
                </span>
              </div>

              <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all ${
                    g.achieved ? 'bg-green-600' : 'bg-teal-600'
                  }`}
                  style={{ width: `${Math.min(100, g.percentage)}%` }}
                />
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs dark:border-slate-800">
                <span className="font-medium text-slate-500 tabular-nums">
                  Remaining: {formatCurrency(g.remaining_amount, currency)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDepositGoal(g);
                    setDepositAmount('');
                  }}
                  className="btn-primary px-3.5 py-1.5 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Progress
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Goal Create / Edit Modal */}
      <Modal
        isOpen={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title={editingGoal ? 'Edit Savings Goal' : 'Create Savings Goal'}
      >
        <form onSubmit={handleSaveGoal} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Goal Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              className="input-field"
              placeholder="e.g., Emergency Fund"
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Target Amount</label>
              <input
                type="number"
                step="0.01"
                min="1"
                value={form.target_amount}
                onChange={(e) => setForm((p) => ({ ...p, target_amount: e.target.value }))}
                className="input-field tabular-nums"
                placeholder="50000"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">Currently Saved Amount</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.current_amount}
                onChange={(e) => setForm((p) => ({ ...p, current_amount: e.target.value }))}
                className="input-field tabular-nums"
                placeholder="0"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Target Date</label>
            <input
              type="date"
              value={form.target_date}
              onChange={(e) => setForm((p) => ({ ...p, target_date: e.target.value }))}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Notes (Optional)</label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              className="input-field"
              placeholder="Goal purpose or milestone..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setGoalModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingGoal ? 'Update Goal' : 'Create Goal'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Update Progress Modal */}
      <Modal
        isOpen={Boolean(depositGoal)}
        onClose={() => setDepositGoal(null)}
        title={`Update Progress – ${depositGoal?.name || ''}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleUpdateProgress} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Amount to Add</label>
            <input
              type="number"
              step="0.01"
              min="1"
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
              className="input-field tabular-nums"
              placeholder="5000"
              required
            />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setDepositGoal(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={depositing} className="btn-primary">
              {depositing ? 'Updating...' : 'Add Savings'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete Savings Goal"
        message={`Delete "${deleteTarget?.name}"?`}
      />
    </div>
  );
}
