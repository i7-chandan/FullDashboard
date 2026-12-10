import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { goalsApi } from '../services/api';
import { useToast } from '../components/Toast';
import type { GoalKpi } from '../types/erp';

export const GoalsKPI: React.FC = () => {
  const { notify } = useToast();
  const [goals, setGoals] = useState<GoalKpi[]>([]);
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    title: '',
    category: 'Revenue',
    owner: 'Operations',
    period: 'Monthly' as GoalKpi['period'],
    target: 10000,
    achieved: 2500,
    unit: 'USD',
    status: 'In Progress' as GoalKpi['status'],
    due_date: '',
  });

  const loadData = useCallback(async () => {
    try {
      const res = await goalsApi.list();
      setGoals(res.goals);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load goals.', 'error');
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await goalsApi.create({ ...form, owner: form.owner || null, due_date: form.due_date || null });
      setShowModal(false);
      setForm((prev) => ({ ...prev, title: '' }));
      notify('Goal created.');
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create goal.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Goals & KPIs</h1>
          <p className="mt-1 text-sm text-slate-500">Track quarterly OKRs, revenue targets, and client retention benchmarks.</p>
        </div>
        <button type="button" onClick={() => setShowModal(true)} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
          <Plus size={16} /> Add Goal
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {goals.map((g) => {
          const pct = Math.min(100, Math.round((Number(g.achieved) / Math.max(1, Number(g.target))) * 100));
          return (
            <div key={g.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">{g.title}</h3>
                  <p className="text-xs text-slate-500">{g.category} · {g.period} · {g.owner || 'Team'}</p>
                </div>
                <button type="button" onClick={() => void goalsApi.remove(g.id).then(loadData)} className="rounded-md p-1 text-slate-400 hover:text-red-600">
                  <Trash2 size={15} />
                </button>
              </div>
              <div className="mt-4 flex items-baseline justify-between text-sm">
                <span className="font-mono-num font-bold text-slate-900">
                  {Number(g.achieved).toLocaleString()} / {Number(g.target).toLocaleString()} {g.unit}
                </span>
                <span className="font-mono-num text-xs font-bold text-blue-600">{pct}%</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div className="h-full bg-blue-600" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Add KPI Goal</h3>
              <button type="button" onClick={() => setShowModal(false)} className="rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Goal Title *</label>
                <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Target *</label>
                  <input type="number" min="1" required value={form.target} onChange={(e) => setForm({ ...form, target: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Current Achieved</label>
                  <input type="number" min="0" value={form.achieved} onChange={(e) => setForm({ ...form, achieved: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Unit</label>
                  <input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Period</label>
                  <select value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value as GoalKpi['period'] })} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                    <option value="Monthly">Monthly</option>
                    <option value="Quarterly">Quarterly</option>
                    <option value="Yearly">Yearly</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">Cancel</button>
                <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Save Goal</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
