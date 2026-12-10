import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Edit2, Trash2, X } from 'lucide-react';
import { employeesApi } from '../services/api';
import { useToast } from '../components/Toast';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { Employee } from '../types/erp';

export const Employees: React.FC = () => {
  const { notify } = useToast();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'Virtual Assistant',
    department: 'Client Operations',
    employment_type: 'Full-time' as Employee['employment_type'],
    payment_type: 'Monthly' as Employee['payment_type'],
    currency: 'INR' as Employee['currency'],
    pay_rate: 45000,
    start_date: new Date().toISOString().slice(0, 10),
    status: 'Active' as Employee['status'],
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await employeesApi.list();
      setEmployees(res.employees);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load employees.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '',
      email: '',
      phone: '',
      role: 'Virtual Assistant',
      department: 'Client Operations',
      employment_type: 'Full-time',
      payment_type: 'Monthly',
      currency: 'INR',
      pay_rate: 45000,
      start_date: new Date().toISOString().slice(0, 10),
      status: 'Active',
    });
    setShowModal(true);
  };

  const openEdit = (emp: Employee) => {
    setEditing(emp);
    setForm({
      name: emp.name,
      email: emp.email,
      phone: emp.phone || '',
      role: emp.role,
      department: emp.department,
      employment_type: emp.employment_type,
      payment_type: emp.payment_type,
      currency: emp.currency,
      pay_rate: Number(emp.pay_rate || 0),
      start_date: emp.start_date || '',
      status: emp.status,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { ...form, phone: form.phone.trim() || null, start_date: form.start_date || null };
      if (editing) {
        await employeesApi.update(editing.id, payload);
        notify('Employee updated.');
      } else {
        await employeesApi.create(payload);
        notify('Employee added.');
      }
      setShowModal(false);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save employee.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await employeesApi.remove(deleteTarget.id);
      notify('Employee removed.');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete employee.', 'error');
    }
  };

  const filtered = employees.filter((e) => {
    const q = search.toLowerCase();
    return !q || e.name.toLowerCase().includes(q) || e.email.toLowerCase().includes(q) || e.department.toLowerCase().includes(q) || e.employee_code.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Employees</h1>
          <p className="mt-1 text-sm text-slate-500">Directory of virtual assistants, specialists, compensation rates, and departments.</p>
        </div>
        <button type="button" onClick={openCreate} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
          <Plus size={16} />
          <span>Add Employee</span>
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 p-4">
          <div className="relative max-w-md">
            <Search size={16} className="absolute top-3 left-3 text-slate-400" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search code, name, department..." className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm outline-none focus:border-blue-600" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Role & Dept</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Compensation</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">Loading employees...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">No employees found.</td></tr>
              ) : (
                filtered.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-mono-num text-xs font-semibold text-slate-600">{emp.employee_code}</td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900">{emp.name}</div>
                      <div className="text-xs text-slate-500">{emp.email}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-slate-800">{emp.role}</div>
                      <div className="text-xs text-slate-400">{emp.department}</div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{emp.employment_type}</td>
                    <td className="px-4 py-3.5 font-mono-num font-semibold text-slate-900">
                      {emp.currency === 'INR' ? '₹' : '$'}{Number(emp.pay_rate).toLocaleString()} / {emp.payment_type === 'Hourly' ? 'hr' : 'mo'}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`text-xs font-semibold ${emp.status === 'Active' ? 'text-emerald-700' : 'text-slate-500'}`}>{emp.status}</span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex gap-1">
                        <button type="button" onClick={() => openEdit(emp)} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600"><Edit2 size={15} /></button>
                        <button type="button" onClick={() => setDeleteTarget(emp)} className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">{editing ? 'Edit Employee' : 'Add Employee'}</h3>
              <button type="button" onClick={() => setShowModal(false)} className="rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Full Name *</label>
                  <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Email *</label>
                  <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Role / Title *</label>
                  <input required value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Department *</label>
                  <input required value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Employment Type</label>
                  <select value={form.employment_type} onChange={(e) => setForm({ ...form, employment_type: e.target.value as Employee['employment_type'] })} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Freelancer">Freelancer</option>
                    <option value="Contract">Contract</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Payment Schedule</label>
                  <select value={form.payment_type} onChange={(e) => setForm({ ...form, payment_type: e.target.value as Employee['payment_type'] })} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                    <option value="Monthly">Monthly</option>
                    <option value="Hourly">Hourly</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Currency & Rate *</label>
                  <div className="flex gap-2">
                    <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value as Employee['currency'] })} className="w-24 rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm">
                      <option value="INR">INR</option>
                      <option value="USD">USD</option>
                    </select>
                    <input type="number" min="1" step="0.01" required value={form.pay_rate} onChange={(e) => setForm({ ...form, pay_rate: Number(e.target.value) })} className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Status</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Employee['status'] })} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">Cancel</button>
                <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Save Employee</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Employee" message={`Delete employee "${deleteTarget?.name}"?`} onConfirm={() => void handleDelete()} onCancel={() => setDeleteTarget(null)} />
    </div>
  );
};
