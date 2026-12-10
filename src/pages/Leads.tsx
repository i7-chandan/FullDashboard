import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Edit2, Trash2, UserCheck, X } from 'lucide-react';
import { clientsApi, leadsApi } from '../services/api';
import { useToast } from '../components/Toast';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { Lead } from '../types/erp';

const LEAD_STATUSES: Lead['status'][] = ['New', 'Contacted', 'Qualified', 'Proposal', 'Won', 'Lost'];

export const Leads: React.FC = () => {
  const { notify } = useToast();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Lead | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null);

  const [form, setForm] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    country: 'United States',
    source: 'LinkedIn',
    status: 'New' as Lead['status'],
    value: 2500,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await leadsApi.list();
      setLeads(res.leads);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load leads.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', company: '', email: '', phone: '', country: 'United States', source: 'LinkedIn', status: 'New', value: 2500 });
    setShowModal(true);
  };

  const openEdit = (l: Lead) => {
    setEditing(l);
    setForm({
      name: l.name,
      company: l.company,
      email: l.email,
      phone: l.phone || '',
      country: l.country || '',
      source: l.source,
      status: l.status,
      value: Number(l.value || 0),
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { ...form, phone: form.phone.trim() || null, country: form.country.trim() || null };
      if (editing) {
        await leadsApi.update(editing.id, payload);
        notify('Lead updated.');
      } else {
        await leadsApi.create(payload);
        notify('Lead added.');
      }
      setShowModal(false);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save lead.', 'error');
    }
  };

  const convertToClient = async (lead: Lead) => {
    try {
      await clientsApi.create({
        name: lead.name,
        company: lead.company,
        email: lead.email,
        phone: lead.phone,
        country: lead.country || 'United States',
        service: 'Virtual Assistance Retainer',
        assistant: 'Unassigned',
        currency: 'USD',
        status: 'Active',
      });
      await leadsApi.update(lead.id, { ...lead, status: 'Won' });
      notify(`${lead.company} converted to active client.`);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to convert lead.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await leadsApi.remove(deleteTarget.id);
      notify('Lead deleted.');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete lead.', 'error');
    }
  };

  const filtered = leads.filter((l) => {
    const q = search.toLowerCase();
    const matchesSearch = !q || l.name.toLowerCase().includes(q) || l.company.toLowerCase().includes(q) || l.email.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'All' || l.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const pipelineValue = filtered.filter((l) => l.status !== 'Lost').reduce((sum, l) => sum + Number(l.value || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Leads & CRM Pipeline</h1>
          <p className="mt-1 text-sm text-slate-500">Track prospective accounts and convert won deals directly into clients.</p>
        </div>
        <button type="button" onClick={openCreate} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
          <Plus size={16} />
          <span>Add Lead</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Leads</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">{filtered.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Active Pipeline Value</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-blue-600">${pipelineValue.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Won Deals</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-700">{filtered.filter((l) => l.status === 'Won').length}</p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
          <div className="relative min-w-[240px] flex-1 max-w-md">
            <Search size={16} className="absolute top-3 left-3 text-slate-400" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search leads..." className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm outline-none focus:border-blue-600" />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-600">
            <option value="All">All Stages</option>
            {LEAD_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Lead</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Est. Value</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Loading leads...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No leads found.</td></tr>
              ) : (
                filtered.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900">{l.company}</div>
                      <div className="text-xs text-slate-500">{l.name}</div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      <div>{l.email}</div>
                      <div className="text-xs text-slate-400">{l.phone || '—'}</div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{l.source}</td>
                    <td className="px-4 py-3.5 font-mono-num font-semibold text-slate-900">${Number(l.value || 0).toLocaleString()}</td>
                    <td className="px-4 py-3.5">
                      <span className={`text-xs font-semibold ${l.status === 'Won' ? 'text-emerald-700' : l.status === 'Lost' ? 'text-red-600' : 'text-blue-600'}`}>
                        {l.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        {l.status !== 'Won' && (
                          <button type="button" onClick={() => void convertToClient(l)} title="Convert to Client" className="rounded-md p-1.5 text-emerald-600 hover:bg-emerald-50">
                            <UserCheck size={15} />
                          </button>
                        )}
                        <button type="button" onClick={() => openEdit(l)} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600"><Edit2 size={15} /></button>
                        <button type="button" onClick={() => setDeleteTarget(l)} className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 size={15} /></button>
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
              <h3 className="text-lg font-bold text-slate-900">{editing ? 'Edit Lead' : 'Add Lead'}</h3>
              <button type="button" onClick={() => setShowModal(false)} className="rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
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
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Source *</label>
                  <input required value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Deal Value ($)</label>
                  <input type="number" min="0" value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Country</label>
                  <input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Stage</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Lead['status'] })} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600">
                    {LEAD_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
                <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">Save Lead</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Lead" message={`Delete lead "${deleteTarget?.company}"?`} onConfirm={() => void handleDelete()} onCancel={() => setDeleteTarget(null)} />
    </div>
  );
};
