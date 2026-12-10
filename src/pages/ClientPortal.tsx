import React, { useCallback, useEffect, useState } from 'react';
import { FolderKanban, FileText, LifeBuoy, Plus } from 'lucide-react';
import { clientsApi, invoicesApi, projectsApi, supportTicketsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import type { Client, Invoice, Project, SupportTicket } from '../types/erp';

export const ClientPortal: React.FC = () => {
  const { user } = useAuth();
  const { notify } = useToast();
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<number>(0);
  const [projects, setProjects] = useState<Project[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketDescription, setTicketDescription] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [cRes, pRes, iRes, tRes] = await Promise.all([
        clientsApi.list(),
        projectsApi.list().catch(() => ({ projects: [] })),
        invoicesApi.list().catch(() => ({ invoices: [] })),
        supportTicketsApi.list().catch(() => ({ tickets: [] })),
      ]);
      setClients(cRes.clients);
      setProjects(pRes.projects);
      setInvoices(iRes.invoices);
      setTickets(tRes.tickets);
      if (cRes.clients.length > 0 && !selectedClientId) {
        const matched = cRes.clients.find((c) => c.email.toLowerCase() === user?.email.toLowerCase()) || cRes.clients[0];
        setSelectedClientId(matched.id);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load client portal.', 'error');
    }
  }, [notify, selectedClientId, user?.email]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeClient = clients.find((c) => c.id === selectedClientId);
  const clientProjects = activeClient ? projects.filter((p) => p.client_id === activeClient.id || p.client === activeClient.company) : [];
  const clientInvoices = activeClient ? invoices.filter((i) => i.client_id === activeClient.id || i.client === activeClient.company) : [];
  const clientTickets = activeClient ? tickets.filter((t) => t.client_id === activeClient.id || t.client === activeClient.company) : [];

  const submitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClient) return;
    try {
      await supportTicketsApi.create({
        client_id: activeClient.id,
        client: activeClient.company,
        subject: ticketSubject.trim(),
        category: 'Client Portal Request',
        priority: 'Medium',
        status: 'Open',
        description: ticketDescription.trim(),
      });
      setTicketSubject('');
      setTicketDescription('');
      notify('Support request submitted.');
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to submit support request.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Client Portal</h1>
          <p className="mt-1 text-sm text-slate-500">Transparent project milestones, billing statements, and dedicated support.</p>
        </div>
        {clients.length > 0 && (
          <select value={selectedClientId} onChange={(e) => setSelectedClientId(Number(e.target.value))} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700">
            {clients.map((c) => <option key={c.id} value={c.id}>{c.company} ({c.name})</option>)}
          </select>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Active Projects</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">{clientProjects.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Invoices</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-blue-600">{clientInvoices.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Support Tickets</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-amber-600">{clientTickets.length}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900">
            <FolderKanban size={17} className="text-blue-600" /> Projects
          </h2>
          {clientProjects.length === 0 ? (
            <p className="text-sm text-slate-500">No projects for this client.</p>
          ) : (
            <div className="space-y-3">
              {clientProjects.map((p) => (
                <div key={p.id} className="rounded-lg border border-slate-100 p-3">
                  <div className="flex justify-between text-sm font-semibold text-slate-900">
                    <span>{p.name}</span>
                    <span className="tabular-nums text-blue-600">{p.progress}%</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{p.status} · Due {p.deadline || 'TBD'}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900">
            <FileText size={17} className="text-emerald-600" /> Billing Statements
          </h2>
          {clientInvoices.length === 0 ? (
            <p className="text-sm text-slate-500">No invoices issued yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {clientInvoices.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="font-mono-num font-semibold text-slate-900">{inv.invoice_number}</p>
                    <p className="text-xs text-slate-500">Due {inv.due_date}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono-num font-bold text-slate-900">{inv.currency === 'INR' ? '₹' : '$'}{Number(inv.total).toLocaleString()}</p>
                    <p className={`text-xs font-semibold ${inv.status === 'Paid' ? 'text-emerald-700' : 'text-amber-600'}`}>{inv.status}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={submitTicket} className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <LifeBuoy size={17} className="text-amber-600" /> Request Support
          </h2>
          <input required value={ticketSubject} onChange={(e) => setTicketSubject(e.target.value)} placeholder="Subject" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
          <textarea required rows={3} value={ticketDescription} onChange={(e) => setTicketDescription(e.target.value)} placeholder="Describe what your account team can help with..." className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600" />
          <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-2 text-sm font-semibold text-white hover:bg-blue-700">
            <Plus size={15} />
            <span>Submit Ticket</span>
          </button>
        </form>
      </div>
    </div>
  );
};
