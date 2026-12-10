import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { clientsApi, paymentsApi } from '../services/api';
import { useToast } from '../components/Toast';
import type { Client, Payment } from '../types/erp';

export const Payments: React.FC = () => {
  const { notify } = useToast();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    client_id: '',
    client: '',
    invoice_number: '',
    date: new Date().toISOString().slice(0, 10),
    amount: 1500,
    currency: 'USD' as 'USD' | 'INR',
    method: 'Bank Transfer',
    status: 'Completed' as Payment['status'],
    reference: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, cRes] = await Promise.all([paymentsApi.list(), clientsApi.list().catch(() => ({ clients: [] }))]);
      setPayments(pRes.payments);
      setClients(cRes.clients);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load payments.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await paymentsApi.create({
        ...form,
        client_id: form.client_id ? Number(form.client_id) : null,
        invoice_number: form.invoice_number || null,
        reference: form.reference || null,
      });
      setShowModal(false);
      notify('Payment recorded.');
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to record payment.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Payments</h1>
          <p className="mt-1 text-sm text-slate-500">Ledger of incoming client settlements, wire transfers, and gateway transactions.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            const c = clients[0];
            setForm((prev) => ({ ...prev, client_id: c ? String(c.id) : '', client: c?.company || '' }));
            setShowModal(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus size={16} /> Record Payment
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Transaction ID</th>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Method & Ref</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">Loading payments...</td></tr>
            ) : payments.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">No payments logged yet.</td></tr>
            ) : (
              payments.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3.5 font-mono-num font-bold text-slate-900">{p.transaction_id}</td>
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-slate-900">{p.client}</div>
                    {p.invoice_number && <div className="text-xs text-slate-400">Ref: {p.invoice_number}</div>}
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">
                    <div>{p.method}</div>
                    {p.reference && <div className="text-xs text-slate-400">{p.reference}</div>}
                  </td>
                  <td className="px-4 py-3.5 text-xs tabular-nums text-slate-500">{p.date}</td>
                  <td className="px-4 py-3.5 font-mono-num font-bold text-slate-900">
                    {p.currency === 'INR' ? '₹' : '$'}{Number(p.amount).toLocaleString()}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={`text-xs font-semibold ${p.status === 'Completed' ? 'text-emerald-700' : p.status === 'Failed' ? 'text-red-600' : 'text-amber-600'}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <button type="button" onClick={() => void paymentsApi.remove(p.id).then(loadData)} className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600">
                      <Trash2 size={15} />
                    </button>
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
              <h3 className="text-lg font-bold text-slate-900">Record Payment</h3>
              <button type="button" onClick={() => setShowModal(false)} className="rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Client</label>
                  <select
                    value={form.client_id}
                    onChange={(e) => {
                      const c = clients.find((x) => String(x.id) === e.target.value);
                      setForm({ ...form, client_id: e.target.value, client: c?.company || form.client });
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="">Custom</option>
                    {clients.map((c) => <option key={c.id} value={c.id}>{c.company}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Client Name *</label>
                  <input required value={form.client} onChange={(e) => setForm({ ...form, client: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Amount *</label>
                  <input type="number" step="0.01" min="0.01" required value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Currency</label>
                  <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value as 'USD' | 'INR' })} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                    <option value="USD">USD</option>
                    <option value="INR">INR</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Method</label>
                  <select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Stripe">Stripe</option>
                    <option value="Wise">Wise</option>
                    <option value="UPI">UPI</option>
                    <option value="PayPal">PayPal</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Date</label>
                  <input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Invoice #</label>
                  <input value={form.invoice_number} onChange={(e) => setForm({ ...form, invoice_number: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Status</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Payment['status'] })} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                    <option value="Completed">Completed</option>
                    <option value="Pending">Pending</option>
                    <option value="Failed">Failed</option>
                    <option value="Refunded">Refunded</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">Cancel</button>
                <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Save Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
