import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Plus, X } from 'lucide-react';
import { tasksApi } from '../services/api';
import { useToast } from '../components/Toast';
import type { TaskItem } from '../types/erp';

const COLUMNS: TaskItem['status'][] = ['To Do', 'In Progress', 'Review', 'Completed'];

export const ProjectKanban: React.FC = () => {
  const { notify } = useToast();
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ title: '', assigned_to: '', priority: 'Medium' as TaskItem['priority'], status: 'To Do' as TaskItem['status'], due_date: '' });

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await tasksApi.list();
      setTasks(res.tasks);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load board.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  const moveTask = async (task: TaskItem, nextStatus: TaskItem['status']) => {
    try {
      await tasksApi.update(task.id, { status: nextStatus });
      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)));
      notify(`Moved to ${nextStatus}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to move task.', 'error');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await tasksApi.create({
        title: form.title.trim(),
        description: null,
        project_id: null,
        client_id: null,
        client: null,
        assigned_to: form.assigned_to.trim() || null,
        priority: form.priority,
        status: form.status,
        due_date: form.due_date || null,
      });
      setShowModal(false);
      setForm({ title: '', assigned_to: '', priority: 'Medium', status: 'To Do', due_date: '' });
      await loadTasks();
      notify('Task added to board.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create task.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Project Kanban</h1>
          <p className="mt-1 text-sm text-slate-500">Visual workflow across backlog, execution, review, and completion.</p>
        </div>
        <button type="button" onClick={() => setShowModal(true)} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
          <Plus size={16} />
          <span>Quick Task</span>
        </button>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Loading board...</div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {COLUMNS.map((col, idx) => {
            const colTasks = tasks.filter((t) => t.status === col);
            const nextCol = COLUMNS[idx + 1];
            return (
              <div key={col} className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-800">{col}</h2>
                  <span className="text-xs font-semibold tabular-nums text-slate-500">{colTasks.length}</span>
                </div>
                <div className="space-y-2.5">
                  {colTasks.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400">
                      No tasks
                    </div>
                  ) : (
                    colTasks.map((t) => (
                      <div key={t.id} className="rounded-lg border border-slate-200 bg-white p-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-slate-900">{t.title}</p>
                          <span className={`shrink-0 text-[11px] font-semibold ${t.priority === 'Urgent' ? 'text-red-600' : t.priority === 'High' ? 'text-amber-600' : 'text-slate-500'}`}>
                            {t.priority}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-slate-500">
                          {t.assigned_to || 'Unassigned'} {t.due_date ? `· ${t.due_date}` : ''}
                        </p>
                        {nextCol && (
                          <button
                            type="button"
                            onClick={() => void moveTask(t, nextCol)}
                            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                          >
                            <span>Move to {nextCol}</span>
                            <ArrowRight size={12} />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Quick Task</h3>
              <button type="button" onClick={() => setShowModal(false)} className="rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Title *</label>
                <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Assignee</label>
                <input value={form.assigned_to} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Priority</label>
                  <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as TaskItem['priority'] })} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Due Date</label>
                  <input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">Cancel</button>
                <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Add Task</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
