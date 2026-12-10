import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, CheckCircle2, X, Download } from 'lucide-react';
import { clientsApi, exportCsv, invoicesApi } from '../services/api';
import { useToast } from '../components/Toast';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { Client, Invoice } from '../types/erp';

export const Invoices: React.FC = () => {
  const { notify } = useToast();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Invoice | null>(null);

  const [form, setForm] = useState({
    client_id: '',
    client: '',
    email: '',
    date: new Date().toISOString().slice(0, 10),
    due_date: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
    currency: 'USD' as 'USD' | 'INR',
    service: 'Virtual Assistance Retainer',
    quantity: 1,
    rate: 1500,
    tax: 0,
    status: 'Pending' as Invoice['status'],
    notes: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [iRes, cRes] = await Promise.all([invoicesApi.list(), clientsApi.list().catch(() => ({ clients: [] }))]);
      setInvoices(iRes.invoices);
      setClients(cRes.clients);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load invoices.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreate = () => {
    const c = clients[0];
    setForm({
      client_id: c ? String(c.id) : '',
      client: c?.company || '',
      email: c?.email || '',
      date: new Date().toISOString().slice(0, 10),
      due_date: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
      currency: c?.currency === 'INR' ? 'INR' : 'USD',
      service: c?.service || 'Virtual Assistance Retainer',
      quantity: 1,
      rate: 1500,
      tax: 0,
      status: 'Pending',
      notes: '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await invoicesApi.create({
        ...form,
        client_id: form.client_id ? Number(form.client_id) : null,
        email: form.email || null,
        notes: form.notes || null,
      });
      setShowModal(false);
      notify('Invoice generated.');
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create invoice.', 'error');
    }
  };

  const markPaid = async (inv: Invoice) => {
    try {
      await invoicesApi.update(inv.id, { status: 'Paid' });
      notify(`${inv.invoice_number} marked as Paid.`);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update invoice.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await invoicesApi.remove(deleteTarget.id);
      notify('Invoice deleted.');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete invoice.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Invoices</h1>
          <p className="mt-1 text-sm text-slate-500">Issue client invoices with automated line-item totals and payment tracking.</p>
        </div>
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={() =>
              exportCsv(
                [['Invoice #', 'Client', 'Date', 'Due Date', 'Service', 'Total', 'Currency', 'Status'],
                 ...invoices.map((i) => [i.invoice_number, i.client, i.date, i.due_date, i.service, i.total, i.currency, i.status])],
                'invoices.csv'
              )
            }
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download size={15} /> Export CSV
          </button>
          <button type="button" onClick={openCreate} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
            <Plus size={16} /> Create Invoice
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Invoice #</th>
              <th className="px-4 py-3">Client & Service</th>
              <th className="px-4 py-3">Dates</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Loading invoices...</td></tr>
            ) : invoices.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No invoices created yet.</td></tr>
            ) : (
              invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3.5 font-mono-num font-bold text-slate-900">{inv.invoice_number}</td>
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-slate-900">{inv.client}</div>
                    <div className="text-xs text-slate-500">{inv.service}</div>
                  </td>
                  <td className="px-4 py-3.5 text-xs tabular-nums text-slate-500">{inv.date} → {inv.due_date}</td>
                  <td className="px-4 py-3.5 font-mono-num font-bold text-slate-900">
                    {inv.currency === 'INR' ? '₹' : '$'}{Number(inv.total).toLocaleString()}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={`text-xs font-semibold ${inv.status === 'Paid' ? 'text-emerald-700' : inv.status === 'Overdue' ? 'text-red-600' : 'text-amber-600'}`}>
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex gap-1">
                      {inv.status !== 'Paid' && (
                        <button type="button" onClick={() => void markPaid(inv)} title="Mark Paid" className="rounded-md p-1.5 text-emerald-600 hover:bg-emerald-50">
                          <CheckCircle2 size={15} />
                        </button>
                      )}
                      <button type="button" onClick={() => setDeleteTarget(inv)} className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600">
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

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Create Invoice</h3>
              <button type="button" onClick={() => setShowModal(false)} className="rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Client *</label>
                  <select
                    value={form.client_id}
                    onChange={(e) => {
                      const c = clients.find((x) => String(x.id) === e.target.value);
                      setForm({ ...form, client_id: e.target.value, client: c?.company || form.client, email: c?.email || form.email });
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="">Custom Client</option>
                    {clients.map((c) => <option key={c.id} value={c.id}>{c.company}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Client Name *</label>
                  <input required value={form.client} onChange={(e) => setForm({ ...form, client: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Service / Description *</label>
                  <input required value={form.service} onChange={(e) => setForm({ ...form, service: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Issue Date</label>
                  <input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Due Date</label>
                  <input type="date" required value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Qty & Rate</label>
                  <div className="flex gap-2">
                    <input type="number" step="0.5" min="0.5" required value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} className="w-20 rounded-lg border border-slate-200 px-2.5 py-2 text-sm" />
                    <input type="number" step="0.01" min="0" required value={form.rate} onChange={(e) => setForm({ ...form, rate: Number(e.target.value) })} className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Tax (%)</label>
                    <input type="number" min="0" max="100" value={form.tax} onChange={(e) => setForm({ ...form, tax: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Currency</label>
                    <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value as 'USD' | 'INR' })} className="w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm">
                      <option value="USD">USD</option>
                      <option value="INR">INR</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">Cancel</button>
                <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Issue Invoice</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Invoice" message={`Delete invoice ${deleteTarget?.invoice_number}?`} onConfirm={() => void handleDelete()} onCancel={() => setDeleteTarget(null)} />
    </div>
  );
};
