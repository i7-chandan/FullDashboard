import React, { useEffect, useState } from 'react';
import { invoicesApi, paymentsApi } from '../services/api';
import type { Invoice, Payment } from '../types/erp';

export const RevenueAnalytics: React.FC = () => {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([paymentsApi.list(), invoicesApi.list()])
      .then(([pRes, iRes]) => {
        setPayments(pRes.payments);
        setInvoices(iRes.invoices);
      })
      .finally(() => setLoading(false));
  }, []);

  const completedUSD = payments.filter((p) => p.status === 'Completed' && p.currency === 'USD').reduce((s, p) => s + Number(p.amount), 0);
  const completedINR = payments.filter((p) => p.status === 'Completed' && p.currency === 'INR').reduce((s, p) => s + Number(p.amount), 0);
  const pendingReceivables = invoices.filter((i) => i.status === 'Pending' || i.status === 'Overdue').reduce((s, i) => s + Number(i.total), 0);

  const byClient = new Map<string, number>();
  for (const p of payments.filter((x) => x.status === 'Completed')) {
    byClient.set(p.client, (byClient.get(p.client) || 0) + Number(p.amount));
  }
  const clientLeaderboard = Array.from(byClient.entries()).sort((a, b) => b[1] - a[1]);

  if (loading) return <div className="p-8 text-sm text-slate-500">Loading revenue analytics...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Revenue Analytics</h1>
        <p className="mt-1 text-sm text-slate-500">Real-time collection totals, outstanding receivables, and top revenue accounts.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Collected Revenue (USD)</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-700">${completedUSD.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Collected Revenue (INR)</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-blue-600">₹{completedINR.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Open Receivables</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-amber-600">${pendingReceivables.toLocaleString()}</p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-4 text-base font-bold text-slate-900">Revenue by Client</h2>
        {clientLeaderboard.length === 0 ? (
          <p className="text-sm text-slate-500">No completed payment records yet.</p>
        ) : (
          <div className="space-y-3">
            {clientLeaderboard.map(([client, total]) => {
              const max = clientLeaderboard[0][1] || 1;
              return (
                <div key={client}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="font-semibold text-slate-800">{client}</span>
                    <span className="font-mono-num font-bold text-slate-900">${total.toLocaleString()}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full bg-blue-600" style={{ width: `${Math.round((total / max) * 100)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
