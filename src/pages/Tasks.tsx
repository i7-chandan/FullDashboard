import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Edit2, Trash2, CheckCircle2, X } from 'lucide-react';
import { clientsApi, employeesApi, projectsApi, tasksApi } from '../services/api';
import { useToast } from '../components/Toast';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { Client, Employee, Project, TaskItem } from '../types/erp';

const PRIORITIES: TaskItem['priority'][] = ['Low', 'Medium', 'High', 'Urgent'];
const STATUSES: TaskItem['status'][] = ['To Do', 'In Progress', 'Review', 'Completed'];

export const Tasks: React.FC = () => {
  const { notify } = useToast();
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<TaskItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TaskItem | null>(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    project_id: '',
    client_id: '',
    client: '',
    assigned_to: '',
    priority: 'Medium' as TaskItem['priority'],
    status: 'To Do' as TaskItem['status'],
    due_date: new Date().toISOString().slice(0, 10),
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, pRes, cRes, eRes] = await Promise.all([
        tasksApi.list(),
        projectsApi.list().catch(() => ({ projects: [] })),
        clientsApi.list().catch(() => ({ clients: [] })),
        employeesApi.list().catch(() => ({ employees: [] })),
      ]);
      setTasks(tRes.tasks);
      setProjects(pRes.projects);
      setClients(cRes.clients);
      setEmployees(eRes.employees);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load tasks.', 'error');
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
      title: '',
      description: '',
      project_id: projects[0] ? String(projects[0].id) : '',
      client_id: clients[0] ? String(clients[0].id) : '',
      client: clients[0]?.company || '',
      assigned_to: employees[0]?.name || '',
      priority: 'Medium',
      status: 'To Do',
      due_date: new Date().toISOString().slice(0, 10),
    });
    setShowModal(true);
  };

  const openEdit = (t: TaskItem) => {
    setEditing(t);
    setForm({
      title: t.title,
      description: t.description || '',
      project_id: t.project_id ? String(t.project_id) : '',
      client_id: t.client_id ? String(t.client_id) : '',
      client: t.client || '',
      assigned_to: t.assigned_to || '',
      priority: t.priority,
      status: t.status,
      due_date: t.due_date || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        project_id: form.project_id ? Number(form.project_id) : null,
        client_id: form.client_id ? Number(form.client_id) : null,
        client: form.client.trim() || null,
        assigned_to: form.assigned_to.trim() || null,
        priority: form.priority,
        status: form.status,
        due_date: form.due_date || null,
      };
      if (editing) {
        await tasksApi.update(editing.id, payload);
        notify('Task updated.');
      } else {
        await tasksApi.create(payload);
        notify('Task created.');
      }
      setShowModal(false);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save task.', 'error');
    }
  };

  const toggleComplete = async (t: TaskItem) => {
    const nextStatus: TaskItem['status'] = t.status === 'Completed' ? 'To Do' : 'Completed';
    try {
      await tasksApi.update(t.id, { status: nextStatus });
      notify(`Task marked as ${nextStatus}.`);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update task.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await tasksApi.remove(deleteTarget.id);
      notify('Task deleted.');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete task.', 'error');
    }
  };

  const filtered = tasks.filter((t) => {
    const q = search.toLowerCase();
    const matchesSearch = !q || t.title.toLowerCase().includes(q) || (t.assigned_to || '').toLowerCase().includes(q) || (t.client || '').toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'All' || t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Tasks</h1>
          <p className="mt-1 text-sm text-slate-500">Assign deliverables, prioritize deadlines, and monitor team execution.</p>
        </div>
        <button type="button" onClick={openCreate} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
          <Plus size={16} />
          <span>Add Task</span>
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
          <div className="relative min-w-[240px] flex-1 max-w-md">
            <Search size={16} className="absolute top-3 left-3 text-slate-400" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tasks, assignees, or clients..." className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm outline-none focus:border-blue-600" />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-600">
            <option value="All">All Statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Task</th>
                <th className="px-4 py-3">Assignee</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">Loading tasks...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">No tasks found.</td></tr>
              ) : (
                filtered.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className={`font-semibold ${t.status === 'Completed' ? 'line-through text-slate-400' : 'text-slate-900'}`}>{t.title}</div>
                      {t.description && <div className="line-clamp-1 text-xs text-slate-400">{t.description}</div>}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{t.assigned_to || 'Unassigned'}</td>
                    <td className="px-4 py-3.5 text-slate-600">{t.client || 'Internal'}</td>
                    <td className="px-4 py-3.5 text-xs tabular-nums text-slate-500">{t.due_date || '—'}</td>
                    <td className="px-4 py-3.5">
                      <span className={`text-xs font-semibold ${t.priority === 'Urgent' ? 'text-red-600' : t.priority === 'High' ? 'text-amber-600' : 'text-slate-600'}`}>
                        {t.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`text-xs font-semibold ${t.status === 'Completed' ? 'text-emerald-700' : 'text-blue-600'}`}>{t.status}</span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex gap-1">
                        <button type="button" onClick={() => void toggleComplete(t)} title="Toggle Complete" className="rounded-md p-1.5 text-slate-500 hover:bg-emerald-50 hover:text-emerald-600"><CheckCircle2 size={15} /></button>
                        <button type="button" onClick={() => openEdit(t)} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600"><Edit2 size={15} /></button>
                        <button type="button" onClick={() => setDeleteTarget(t)} className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 size={15} /></button>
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
              <h3 className="text-lg font-bold text-slate-900">{editing ? 'Edit Task' : 'Create Task'}</h3>
              <button type="button" onClick={() => setShowModal(false)} className="rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Task Title *</label>
                  <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Project</label>
                  <select value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600">
                    <option value="">No Linked Project</option>
                    {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Client</label>
                  <select
                    value={form.client_id}
                    onChange={(e) => {
                      const c = clients.find((x) => String(x.id) === e.target.value);
                      setForm({ ...form, client_id: e.target.value, client: c?.company || '' });
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600"
                  >
                    <option value="">Internal</option>
                    {clients.map((c) => <option key={c.id} value={c.id}>{c.company}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Assigned To</label>
                  <input value={form.assigned_to} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })} list="task-assignees" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                  <datalist id="task-assignees">{employees.map((e) => <option key={e.id} value={e.name} />)}</datalist>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Due Date</label>
                  <input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Priority</label>
                  <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as TaskItem['priority'] })} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600">
                    {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Status</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as TaskItem['status'] })} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600">
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Description</label>
                  <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                </div>
              </div>
              <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
                <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">Save Task</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Task" message={`Delete task "${deleteTarget?.title}"?`} onConfirm={() => void handleDelete()} onCancel={() => setDeleteTarget(null)} />
    </div>
  );
};
