import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Send, Trash2, X } from 'lucide-react';
import { clientsApi, supportTicketsApi } from '../services/api';
import { useToast } from '../components/Toast';
import type { Client, SupportTicket } from '../types/erp';

export const SupportTickets: React.FC = () => {
  const { notify } = useToast();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [selected, setSelected] = useState<SupportTicket | null>(null);
  const [replyText, setReplyText] = useState('');
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    client_id: '',
    client: '',
    subject: '',
    category: 'Operations Support',
    priority: 'Medium' as SupportTicket['priority'],
    description: '',
  });

  const loadData = useCallback(async () => {
    try {
      const [tRes, cRes] = await Promise.all([supportTicketsApi.list(), clientsApi.list().catch(() => ({ clients: [] }))]);
      setTickets(tRes.tickets);
      setClients(cRes.clients);
      setSelected((prev) => (prev ? tRes.tickets.find((x) => x.id === prev.id) || tRes.tickets[0] || null : tRes.tickets[0] || null));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load tickets.', 'error');
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const createTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await supportTicketsApi.create({
        ...form,
        client_id: form.client_id ? Number(form.client_id) : null,
        client: form.client || null,
        status: 'Open',
      });
      setShowModal(false);
      setForm({ client_id: '', client: '', subject: '', category: 'Operations Support', priority: 'Medium', description: '' });
      notify('Ticket opened.');
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create ticket.', 'error');
    }
  };

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !replyText.trim()) return;
    try {
      await supportTicketsApi.addReply(selected.id, replyText.trim());
      setReplyText('');
      notify('Reply added.');
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to post reply.', 'error');
    }
  };

  const updateStatus = async (ticket: SupportTicket, status: SupportTicket['status']) => {
    try {
      await supportTicketsApi.update(ticket.id, { status });
      notify(`Ticket marked ${status}.`);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update status.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Support Tickets</h1>
          <p className="mt-1 text-sm text-slate-500">Client helpdesk queue with threaded team replies and status resolution.</p>
        </div>
        <button type="button" onClick={() => setShowModal(true)} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
          <Plus size={16} /> New Ticket
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 lg:col-span-5">
          {tickets.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No support tickets found.</div>
          ) : (
            tickets.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelected(t)}
                className={`block w-full p-4 text-left transition hover:bg-slate-50 ${selected?.id === t.id ? 'bg-blue-50/60' : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-slate-900">{t.subject}</p>
                  <span className={`shrink-0 text-xs font-semibold ${t.status === 'Resolved' || t.status === 'Closed' ? 'text-emerald-700' : 'text-amber-600'}`}>
                    {t.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">{t.client || 'Internal'} · {t.priority} Priority</p>
              </button>
            ))
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
          {!selected ? (
            <div className="py-12 text-center text-sm text-slate-500">Select a ticket to view conversation details.</div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{selected.subject}</h2>
                  <p className="text-xs text-slate-500">{selected.client || 'Internal'} · {selected.category} · {selected.priority}</p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={selected.status}
                    onChange={(e) => void updateStatus(selected, e.target.value as SupportTicket['status'])}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    <option value="Open">Open</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Closed">Closed</option>
                  </select>
                  <button type="button" onClick={() => void supportTicketsApi.remove(selected.id).then(loadData)} className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 p-3.5 text-sm text-slate-700">{selected.description}</div>

              <div className="space-y-2.5">
                {selected.replies?.map((r) => (
                  <div key={r.id} className="rounded-lg border border-slate-200 p-3 text-sm">
                    <div className="flex justify-between text-xs text-slate-500">
                      <span className="font-semibold text-slate-800">{r.author}</span>
                      <span>{r.created_at?.slice(0, 16).replace('T', ' ')}</span>
                    </div>
                    <p className="mt-1 text-slate-700">{r.message}</p>
                  </div>
                ))}
              </div>

              <form onSubmit={sendReply} className="flex gap-2 border-t border-slate-100 pt-3">
                <input required value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Write a reply..." className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
                <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
                  <Send size={14} /> Reply
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Open Support Ticket</h3>
              <button type="button" onClick={() => setShowModal(false)} className="rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <form onSubmit={createTicket} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Client</label>
                <select
                  value={form.client_id}
                  onChange={(e) => {
                    const c = clients.find((x) => String(x.id) === e.target.value);
                    setForm({ ...form, client_id: e.target.value, client: c?.company || '' });
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Internal / General</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.company}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Subject *</label>
                <input required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Category</label>
                  <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Priority</label>
                  <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as SupportTicket['priority'] })} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Description *</label>
                <textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">Cancel</button>
                <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Create Ticket</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
