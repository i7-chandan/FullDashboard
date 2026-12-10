import React, { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck, Trash2, Plus, X } from 'lucide-react';
import { notificationsApi } from '../services/api';
import { useToast } from '../components/Toast';
import type { NotificationItem } from '../types/erp';

export const Notifications: React.FC = () => {
  const { notify } = useToast();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ title: '', message: '', type: 'System' as NotificationItem['type'] });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await notificationsApi.list();
      setItems(res.notifications);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load notifications.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await notificationsApi.create(form);
      setShowModal(false);
      setForm({ title: '', message: '', type: 'System' });
      notify('Announcement created.');
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to post announcement.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Notifications Center</h1>
          <p className="mt-1 text-sm text-slate-500">Workspace alerts, payment confirmations, and operational announcements.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void notificationsApi.markAllRead().then(loadData)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
            <CheckCheck size={15} /> Mark All Read
          </button>
          <button type="button" onClick={() => void notificationsApi.clearAll().then(loadData)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-red-600 hover:bg-red-50">
            <Trash2 size={15} /> Clear All
          </button>
          <button type="button" onClick={() => setShowModal(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-700">
            <Plus size={15} /> Post Alert
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading notifications...</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">All caught up. No notifications.</div>
        ) : (
          items.map((n) => (
            <div key={n.id} className={`flex items-start justify-between gap-4 p-4 ${!n.read ? 'bg-blue-50/40' : ''}`}>
              <div className="flex items-start gap-3">
                <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${!n.read ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-500'}`}>
                  <Bell size={16} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-slate-900">{n.title}</p>
                    <span className="text-xs font-medium text-slate-400">{n.type}</span>
                  </div>
                  <p className="mt-0.5 text-sm text-slate-600">{n.message}</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => void notificationsApi.markRead(n.id, !n.read).then(loadData)} className="rounded-md px-2.5 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50">
                  {n.read ? 'Mark Unread' : 'Mark Read'}
                </button>
                <button type="button" onClick={() => void notificationsApi.remove(n.id).then(loadData)} className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600">
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Post Notification</h3>
              <button type="button" onClick={() => setShowModal(false)} className="rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Title *</label>
                <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Category</label>
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as NotificationItem['type'] })} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                  <option value="System">System</option>
                  <option value="Task">Task</option>
                  <option value="Project">Project</option>
                  <option value="Payment">Payment</option>
                  <option value="Employee">Employee</option>
                  <option value="Client">Client</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Message *</label>
                <textarea required rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">Cancel</button>
                <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Send</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
