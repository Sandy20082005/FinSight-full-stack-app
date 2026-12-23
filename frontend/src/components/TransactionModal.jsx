import { useEffect, useState } from 'react';
import Modal from './Modal';
import api, { getApiErrorMessage } from '../services/api';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  todayStr,
} from '../utils/formatters';
import { useToast } from '../context/ToastContext';

export default function TransactionModal({
  isOpen,
  onClose,
  onSaved,
  initialTransaction = null,
  defaultType = 'expense',
}) {
  const toast = useToast();
  const isEditing = Boolean(initialTransaction?.id);

  const [form, setForm] = useState({
    description: '',
    amount: '',
    type: defaultType,
    category: defaultType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0],
    date: todayStr(),
    payment_method: 'UPI',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const categoryOptions = form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  useEffect(() => {
    if (!isOpen) return;
    if (initialTransaction) {
      setForm({
        description: initialTransaction.description || '',
        amount: String(initialTransaction.amount ?? ''),
        type: initialTransaction.type || 'expense',
        category: initialTransaction.category || EXPENSE_CATEGORIES[0],
        date: initialTransaction.date || todayStr(),
        payment_method: initialTransaction.payment_method || 'UPI',
        notes: initialTransaction.notes || '',
      });
    } else {
      setForm({
        description: '',
        amount: '',
        type: defaultType,
        category: defaultType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0],
        date: todayStr(),
        payment_method: 'UPI',
        notes: '',
      });
    }
  }, [isOpen, initialTransaction, defaultType]);

  const handleTypeChange = (type) => {
    const nextCats = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    setForm((prev) => ({
      ...prev,
      type,
      category: nextCats.includes(prev.category) ? prev.category : nextCats[0],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        amount: Number(form.amount),
      };
      if (isEditing) {
        await api.put(`/transactions/${initialTransaction.id}`, payload);
        toast.success('Transaction updated.');
      } else {
        await api.post('/transactions', payload);
        toast.success('Transaction added.');
      }
      onSaved?.();
      onClose();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Transaction' : 'Quick Add Transaction'}
      subtitle="Saved directly to your personal JSON ledger via Flask."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          {['expense', 'income'].map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => handleTypeChange(type)}
              className={`rounded-lg py-2 text-sm font-semibold capitalize transition ${
                form.type === type
                  ? type === 'income'
                    ? 'bg-green-600 text-white shadow-sm'
                    : 'bg-red-500 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium">Description</label>
          <input
            type="text"
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            className="input-field"
            placeholder={
              form.type === 'income' ? 'e.g., Monthly Salary' : 'e.g., Supermarket Groceries'
            }
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Amount</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={form.amount}
              onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
              className="input-field tabular-nums"
              placeholder="0.00"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              className="input-field"
              required
            >
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Date</label>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Payment Method</label>
            <select
              value={form.payment_method}
              onChange={(e) => setForm((p) => ({ ...p, payment_method: e.target.value }))}
              className="input-field"
              required
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>
                  {pm}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium">Optional Notes</label>
          <textarea
            rows={2}
            value={form.notes}
            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
            className="input-field"
            placeholder="Merchant details or memo..."
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Saving...' : isEditing ? 'Update Transaction' : 'Save Transaction'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
