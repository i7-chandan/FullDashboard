import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { employeesApi, performanceApi } from '../services/api';
import { useToast } from '../components/Toast';
import type { Employee, PerformanceReview } from '../types/erp';

export const Performance: React.FC = () => {
  const { notify } = useToast();
  const [reviews, setReviews] = useState<PerformanceReview[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    employee_id: '',
    review_date: new Date().toISOString().slice(0, 10),
    period: 'Monthly' as PerformanceReview['period'],
    productivity: 85,
    quality: 88,
    attendance: 95,
    communication: 90,
    goals: '',
    feedback: '',
    status: 'Completed' as PerformanceReview['status'],
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [rRes, eRes] = await Promise.all([performanceApi.list(), employeesApi.list()]);
      setReviews(rRes.reviews);
      setEmployees(eRes.employees);
      if (eRes.employees[0]) {
        setForm((prev) => ({ ...prev, employee_id: prev.employee_id || String(eRes.employees[0].id) }));
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load reviews.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await performanceApi.create({
        employee_id: Number(form.employee_id),
        review_date: form.review_date,
        period: form.period,
        productivity: Number(form.productivity),
        quality: Number(form.quality),
        attendance: Number(form.attendance),
        communication: Number(form.communication),
        goals: form.goals || null,
        feedback: form.feedback || null,
        status: form.status,
      });
      setShowModal(false);
      notify('Performance review recorded.');
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save review.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Performance Reviews</h1>
          <p className="mt-1 text-sm text-slate-500">Evaluate productivity, delivery quality, communication, and attendance.</p>
        </div>
        <button type="button" onClick={() => setShowModal(true)} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
          <Plus size={16} />
          <span>New Review</span>
        </button>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Loading reviews...</div>
      ) : reviews.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">No performance reviews recorded yet.</div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {reviews.map((r) => {
            const avg = Math.round((r.productivity + r.quality + r.attendance + r.communication) / 4);
            return (
              <div key={r.id} className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{r.employee?.name || `Employee #${r.employee_id}`}</h3>
                    <p className="text-xs text-slate-500">{r.period} Review · {r.review_date}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-bold tabular-nums text-blue-600">{avg}%</span>
                    <button type="button" onClick={() => void performanceApi.remove(r.id).then(loadData)} className="rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-red-600">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs">
                  <div className="rounded-lg bg-slate-50 p-2">
                    <p className="text-slate-500">Productivity</p>
                    <p className="mt-1 font-bold tabular-nums text-slate-900">{r.productivity}%</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2">
                    <p className="text-slate-500">Quality</p>
                    <p className="mt-1 font-bold tabular-nums text-slate-900">{r.quality}%</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2">
                    <p className="text-slate-500">Attendance</p>
                    <p className="mt-1 font-bold tabular-nums text-slate-900">{r.attendance}%</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2">
                    <p className="text-slate-500">Comm.</p>
                    <p className="mt-1 font-bold tabular-nums text-slate-900">{r.communication}%</p>
                  </div>
                </div>
                {r.feedback && <p className="mt-3 text-xs text-slate-600">{r.feedback}</p>}
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Record Performance Review</h3>
              <button type="button" onClick={() => setShowModal(false)} className="rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Employee *</label>
                  <select required value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                    {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Review Date</label>
                  <input type="date" required value={form.review_date} onChange={(e) => setForm({ ...form, review_date: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Productivity ({form.productivity}%)</label>
                  <input type="range" min="0" max="100" value={form.productivity} onChange={(e) => setForm({ ...form, productivity: Number(e.target.value) })} className="w-full" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Quality ({form.quality}%)</label>
                  <input type="range" min="0" max="100" value={form.quality} onChange={(e) => setForm({ ...form, quality: Number(e.target.value) })} className="w-full" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Attendance ({form.attendance}%)</label>
                  <input type="range" min="0" max="100" value={form.attendance} onChange={(e) => setForm({ ...form, attendance: Number(e.target.value) })} className="w-full" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Communication ({form.communication}%)</label>
                  <input type="range" min="0" max="100" value={form.communication} onChange={(e) => setForm({ ...form, communication: Number(e.target.value) })} className="w-full" />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Feedback & Notes</label>
                  <textarea rows={2} value={form.feedback} onChange={(e) => setForm({ ...form, feedback: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">Cancel</button>
                <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Save Review</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
