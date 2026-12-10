import React, { useCallback, useEffect, useState } from 'react';
import { Plus, CheckCircle2, Trash2, X } from 'lucide-react';
import { employeesApi, payrollsApi } from '../services/api';
import { useToast } from '../components/Toast';
import type { Employee, Payroll } from '../types/erp';

export const PayrollPage: React.FC = () => {
  const { notify } = useToast();
  const [payrolls, setPayrolls] = useState<Payroll[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    employee_id: '',
    employee_name: '',
    month: new Date().toISOString().slice(0, 7),
    salary_type: 'Monthly',
    basic_salary: 45000,
    bonus: 0,
    deductions: 0,
    currency: 'INR' as 'USD' | 'INR',
    payment_date: new Date().toISOString().slice(0, 10),
    status: 'Pending' as Payroll['status'],
    notes: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, eRes] = await Promise.all([payrollsApi.list(), employeesApi.list().catch(() => ({ employees: [] }))]);
      setPayrolls(pRes.payrolls);
      setEmployees(eRes.employees);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load payroll.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreate = () => {
    const e = employees[0];
    setForm({
      employee_id: e ? String(e.id) : '',
      employee_name: e?.name || '',
      month: new Date().toISOString().slice(0, 7),
      salary_type: e?.payment_type || 'Monthly',
      basic_salary: e ? Number(e.pay_rate) : 45000,
      bonus: 0,
      deductions: 0,
      currency: e?.currency || 'INR',
      payment_date: new Date().toISOString().slice(0, 10),
      status: 'Pending',
      notes: '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await payrollsApi.create({
        ...form,
        employee_id: form.employee_id ? Number(form.employee_id) : null,
        payment_date: form.payment_date || null,
        notes: form.notes || null,
      });
      setShowModal(false);
      notify('Payroll entry saved.');
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save payroll.', 'error');
    }
  };

  const markPaid = async (p: Payroll) => {
    try {
      await payrollsApi.update(p.id, { ...p, status: 'Paid', payment_date: new Date().toISOString().slice(0, 10) });
      notify(`Payroll marked paid for ${p.employee_name}.`);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update payroll.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Payroll</h1>
          <p className="mt-1 text-sm text-slate-500">Calculate net employee payouts with bonuses, deductions, and disbursement tracking.</p>
        </div>
        <button type="button" onClick={openCreate} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
          <Plus size={16} /> Run Payroll Entry
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Month</th>
              <th className="px-4 py-3">Basic</th>
              <th className="px-4 py-3">Bonus / Ded.</th>
              <th className="px-4 py-3">Net Salary</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">Loading payroll...</td></tr>
            ) : payrolls.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">No payroll runs recorded.</td></tr>
            ) : (
              payrolls.map((p) => {
                const sym = p.currency === 'INR' ? '₹' : '$';
                return (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-semibold text-slate-900">{p.employee_name}</td>
                    <td className="px-4 py-3.5 font-mono-num text-slate-600">{p.month}</td>
                    <td className="px-4 py-3.5 font-mono-num text-slate-700">{sym}{Number(p.basic_salary).toLocaleString()}</td>
                    <td className="px-4 py-3.5 font-mono-num text-xs">
                      <span className="text-emerald-700">+{sym}{Number(p.bonus).toLocaleString()}</span> / <span className="text-red-600">-{sym}{Number(p.deductions).toLocaleString()}</span>
                    </td>
                    <td className="px-4 py-3.5 font-mono-num font-bold text-slate-900">{sym}{Number(p.net_salary).toLocaleString()}</td>
                    <td className="px-4 py-3.5">
                      <span className={`text-xs font-semibold ${p.status === 'Paid' ? 'text-emerald-700' : 'text-amber-600'}`}>{p.status}</span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex gap-1">
                        {p.status !== 'Paid' && (
                          <button type="button" onClick={() => void markPaid(p)} title="Mark Paid" className="rounded-md p-1.5 text-emerald-600 hover:bg-emerald-50">
                            <CheckCircle2 size={15} />
                          </button>
                        )}
                        <button type="button" onClick={() => void payrollsApi.remove(p.id).then(loadData)} className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Run Payroll</h3>
              <button type="button" onClick={() => setShowModal(false)} className="rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Employee</label>
                  <select
                    value={form.employee_id}
                    onChange={(e) => {
                      const emp = employees.find((x) => String(x.id) === e.target.value);
                      setForm({
                        ...form,
                        employee_id: e.target.value,
                        employee_name: emp?.name || form.employee_name,
                        basic_salary: emp ? Number(emp.pay_rate) : form.basic_salary,
                        currency: emp?.currency || form.currency,
                      });
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="">Custom</option>
                    {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Employee Name *</label>
                  <input required value={form.employee_name} onChange={(e) => setForm({ ...form, employee_name: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Month *</label>
                  <input type="month" required value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Currency</label>
                  <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value as 'USD' | 'INR' })} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                    <option value="INR">INR</option>
                    <option value="USD">USD</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Basic Salary *</label>
                  <input type="number" min="0" required value={form.basic_salary} onChange={(e) => setForm({ ...form, basic_salary: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Bonus</label>
                  <input type="number" min="0" value={form.bonus} onChange={(e) => setForm({ ...form, bonus: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Deductions</label>
                  <input type="number" min="0" value={form.deductions} onChange={(e) => setForm({ ...form, deductions: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Status</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Payroll['status'] })} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                    <option value="Pending">Pending</option>
                    <option value="Processing">Processing</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">Cancel</button>
                <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Save Payroll</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
