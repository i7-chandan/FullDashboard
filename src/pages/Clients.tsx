import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Edit2, Trash2, Download, X } from 'lucide-react';
import { clientsApi, employeesApi, exportCsv } from '../services/api';
import { useToast } from '../components/Toast';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { Client, CurrencyCode, Employee } from '../types/erp';

export const Clients: React.FC = () => {
  const { notify } = useToast();
  const [clients, setClients] = useState<Client[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);

  const [form, setForm] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    country: 'United States',
    service: 'Executive Virtual Assistance',
    assistant: 'Unassigned',
    currency: 'USD' as CurrencyCode,
    status: 'Active' as 'Active' | 'Inactive',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, eRes] = await Promise.all([clientsApi.list(), employeesApi.list().catch(() => ({ employees: [] }))]);
      setClients(cRes.clients);
      setEmployees(eRes.employees);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load clients.', 'error');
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
      company: '',
      email: '',
      phone: '',
      country: 'United States',
      service: 'Executive Virtual Assistance',
      assistant: employees[0]?.name || 'Unassigned',
      currency: 'USD',
      status: 'Active',
    });
    setShowModal(true);
  };

  const openEdit = (c: Client) => {
    setEditing(c);
    setForm({
      name: c.name,
      company: c.company,
      email: c.email,
      phone: c.phone || '',
      country: c.country,
      service: c.service,
      assistant: c.assistant || 'Unassigned',
      currency: c.currency,
      status: c.status,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { ...form, phone: form.phone.trim() || null };
      if (editing) {
        await clientsApi.update(editing.id, payload);
        notify('Client updated.');
      } else {
        await clientsApi.create(payload);
        notify('Client created.');
      }
      setShowModal(false);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save client.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await clientsApi.remove(deleteTarget.id);
      notify('Client removed.');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete client.', 'error');
    }
  };

  const filtered = clients.filter((c) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.company.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.country.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Clients</h1>
          <p className="mt-1 text-sm text-slate-500">Manage client organizations, service retainers, and assigned virtual assistants.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              exportCsv(
                [['Name', 'Company', 'Email', 'Country', 'Service', 'Assistant', 'Currency', 'Status'],
                 ...filtered.map((c) => [c.name, c.company, c.email, c.country, c.service, c.assistant, c.currency, c.status])],
                'clients.csv'
              )
            }
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download size={15} />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={16} />
            <span>Add Client</span>
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
          <div className="relative min-w-[240px] flex-1 max-w-md">
            <Search size={16} className="absolute top-3 left-3 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search client, company, or email..."
              className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm outline-none focus:border-blue-600"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-600"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Client & Company</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Assigned VA</th>
                <th className="px-4 py-3">Currency</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">Loading clients...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">No clients found.</td></tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900">{c.company}</div>
                      <div className="text-xs text-slate-500">{c.name} · {c.country}</div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      <div>{c.email}</div>
                      <div className="text-xs text-slate-400">{c.phone || '—'}</div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{c.service}</td>
                    <td className="px-4 py-3.5 text-slate-700">{c.assistant}</td>
                    <td className="px-4 py-3.5 font-mono-num text-xs font-semibold text-slate-700">{c.currency}</td>
                    <td className="px-4 py-3.5">
                      <span className={`text-xs font-semibold ${c.status === 'Active' ? 'text-emerald-700' : 'text-slate-500'}`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex gap-1">
                        <button type="button" onClick={() => openEdit(c)} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600">
                          <Edit2 size={15} />
                        </button>
                        <button type="button" onClick={() => setDeleteTarget(c)} className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600">
                          <Trash2 size={15} />
                        </button>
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
              <h3 className="text-lg font-bold text-slate-900">{editing ? 'Edit Client' : 'Add Client'}</h3>
              <button type="button" onClick={() => setShowModal(false)} className="rounded-md p-1 text-slate-400 hover:bg-slate-100">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Contact Name *</label>
                  <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Company *</label>
                  <input required value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Email *</label>
                  <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Phone</label>
                  <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Country *</label>
                  <input required value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Service *</label>
                  <input required value={form.service} onChange={(e) => setForm({ ...form, service: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Assigned Assistant</label>
                  <input value={form.assistant} onChange={(e) => setForm({ ...form, assistant: e.target.value })} list="employee-names" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                  <datalist id="employee-names">
                    {employees.map((e) => <option key={e.id} value={e.name} />)}
                  </datalist>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Currency</label>
                    <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value as CurrencyCode })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-blue-600">
                      <option value="USD">USD</option>
                      <option value="INR">INR</option>
                      <option value="GBP">GBP</option>
                      <option value="EUR">EUR</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Status</label>
                    <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as 'Active' | 'Inactive' })} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-blue-600">
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
                <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">Save Client</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Client"
        message={`Delete client "${deleteTarget?.company}"? Linked records will remain preserved.`}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
