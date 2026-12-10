import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Edit2, Trash2, X } from 'lucide-react';
import { clientsApi, projectsApi } from '../services/api';
import { useToast } from '../components/Toast';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { Client, Project } from '../types/erp';

const PROJECT_STATUSES: Project['status'][] = ['Planning', 'In Progress', 'On Hold', 'Completed'];

export const Projects: React.FC = () => {
  const { notify } = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);

  const [form, setForm] = useState({
    name: '',
    client_id: '' as string,
    client: '',
    description: '',
    start_date: new Date().toISOString().slice(0, 10),
    deadline: '',
    progress: 0,
    status: 'Planning' as Project['status'],
    budget: 0,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, cRes] = await Promise.all([projectsApi.list(), clientsApi.list().catch(() => ({ clients: [] }))]);
      setProjects(pRes.projects);
      setClients(cRes.clients);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load projects.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    const firstClient = clients[0];
    setForm({
      name: '',
      client_id: firstClient ? String(firstClient.id) : '',
      client: firstClient?.company || '',
      description: '',
      start_date: new Date().toISOString().slice(0, 10),
      deadline: '',
      progress: 0,
      status: 'Planning',
      budget: 2500,
    });
    setShowModal(true);
  };

  const openEdit = (p: Project) => {
    setEditing(p);
    setForm({
      name: p.name,
      client_id: p.client_id ? String(p.client_id) : '',
      client: p.client,
      description: p.description || '',
      start_date: p.start_date || '',
      deadline: p.deadline || '',
      progress: Number(p.progress || 0),
      status: p.status,
      budget: Number(p.budget || 0),
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        name: form.name.trim(),
        client_id: form.client_id ? Number(form.client_id) : null,
        client: form.client.trim(),
        description: form.description.trim() || null,
        start_date: form.start_date || null,
        deadline: form.deadline || null,
        progress: Number(form.progress),
        status: form.status,
        budget: Number(form.budget),
      };
      if (editing) {
        await projectsApi.update(editing.id, payload);
        notify('Project updated.');
      } else {
        await projectsApi.create(payload);
        notify('Project created.');
      }
      setShowModal(false);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save project.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await projectsApi.remove(deleteTarget.id);
      notify('Project deleted.');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete project.', 'error');
    }
  };

  const filtered = projects.filter((p) => {
    const q = search.toLowerCase();
    const matchesSearch = !q || p.name.toLowerCase().includes(q) || p.client.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Projects</h1>
          <p className="mt-1 text-sm text-slate-500">Track delivery timelines, budgets, and milestone completion.</p>
        </div>
        <button type="button" onClick={openCreate} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
          <Plus size={16} />
          <span>New Project</span>
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
          <div className="relative min-w-[240px] flex-1 max-w-md">
            <Search size={16} className="absolute top-3 left-3 text-slate-400" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search project or client..." className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm outline-none focus:border-blue-600" />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-600">
            <option value="All">All Statuses</option>
            {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Timeline</th>
                <th className="px-4 py-3">Budget</th>
                <th className="px-4 py-3">Progress</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">Loading projects...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">No projects found.</td></tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900">{p.name}</div>
                      {p.description && <div className="line-clamp-1 text-xs text-slate-400">{p.description}</div>}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{p.client}</td>
                    <td className="px-4 py-3.5 text-xs tabular-nums text-slate-500">
                      {p.start_date || '—'} → {p.deadline || '—'}
                    </td>
                    <td className="px-4 py-3.5 font-mono-num font-semibold text-slate-900">${Number(p.budget || 0).toLocaleString()}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                          <div className="h-full bg-blue-600" style={{ width: `${p.progress}%` }} />
                        </div>
                        <span className="text-xs font-medium tabular-nums text-slate-600">{p.progress}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`text-xs font-semibold ${p.status === 'Completed' ? 'text-emerald-700' : p.status === 'On Hold' ? 'text-amber-700' : 'text-blue-600'}`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex gap-1">
                        <button type="button" onClick={() => openEdit(p)} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600"><Edit2 size={15} /></button>
                        <button type="button" onClick={() => setDeleteTarget(p)} className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 size={15} /></button>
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
              <h3 className="text-lg font-bold text-slate-900">{editing ? 'Edit Project' : 'New Project'}</h3>
              <button type="button" onClick={() => setShowModal(false)} className="rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Project Name *</label>
                  <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Client *</label>
                  {clients.length > 0 ? (
                    <select
                      value={form.client_id}
                      onChange={(e) => {
                        const c = clients.find((x) => String(x.id) === e.target.value);
                        setForm({ ...form, client_id: e.target.value, client: c?.company || form.client });
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600"
                    >
                      <option value="">Custom Client</option>
                      {clients.map((c) => <option key={c.id} value={c.id}>{c.company}</option>)}
                    </select>
                  ) : (
                    <input required value={form.client} onChange={(e) => setForm({ ...form, client: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                  )}
                </div>
                {!form.client_id && clients.length > 0 && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Client Name *</label>
                    <input required value={form.client} onChange={(e) => setForm({ ...form, client: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                  </div>
                )}
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Status</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Project['status'] })} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600">
                    {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Start Date</label>
                  <input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Deadline</label>
                  <input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Budget ($)</label>
                  <input type="number" min="0" value={form.budget} onChange={(e) => setForm({ ...form, budget: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Progress ({form.progress}%)</label>
                  <input type="range" min="0" max="100" value={form.progress} onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })} className="mt-2 w-full" />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Description</label>
                  <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                </div>
              </div>
              <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
                <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">Save Project</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Project" message={`Delete project "${deleteTarget?.name}"?`} onConfirm={() => void handleDelete()} onCancel={() => setDeleteTarget(null)} />
    </div>
  );
};
