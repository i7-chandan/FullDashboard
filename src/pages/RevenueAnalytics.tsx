import React, { useCallback, useEffect, useState } from 'react';
import { Printer, RotateCcw } from 'lucide-react';
import { invoicesApi, paymentsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  FinancialPrintFooter,
  FinancialPrintHeader,
  formatMoney,
  triggerPdfPrint,
} from '../components/FinancialPrintHeader';
import type { Invoice, Payment } from '../types/erp';

export const RevenueAnalytics: React.FC = () => {
  const { user, settings } = useAuth();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(() => {
    setLoading(true);
    setError(null);
    Promise.all([paymentsApi.list(), invoicesApi.list()])
      .then(([pRes, iRes]) => {
        setPayments(pRes.payments);
        setInvoices(iRes.invoices);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load revenue analytics.');
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const completedUSD = payments
    .filter((p) => p.status === 'Completed' && p.currency === 'USD')
    .reduce((s, p) => s + Number(p.amount), 0);
  const completedINR = payments
    .filter((p) => p.status === 'Completed' && p.currency === 'INR')
    .reduce((s, p) => s + Number(p.amount), 0);
  const pendingReceivables = invoices
    .filter((i) => i.status === 'Pending' || i.status === 'Overdue')
    .reduce((s, i) => s + Number(i.total), 0);

  const byClient = new Map<string, number>();
  for (const p of payments.filter((x) => x.status === 'Completed')) {
    byClient.set(p.client, (byClient.get(p.client) || 0) + Number(p.amount));
  }
  const clientLeaderboard = Array.from(byClient.entries()).sort((a, b) => b[1] - a[1]);

  if (loading) return <div className="p-8 text-sm text-slate-500">Loading revenue analytics...</div>;

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-white p-6">
        <p className="text-sm font-semibold text-red-700">{error}</p>
        <button
          type="button"
          onClick={loadData}
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <RotateCcw size={14} /> Retry
        </button>
      </div>
    );
  }

  return (
    <div className="print-sheet space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Revenue Analytics</h1>
          <p className="mt-1 text-sm text-slate-500">
            Real-time collection totals, outstanding receivables, and top revenue accounts.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            triggerPdfPrint(`${(settings.businessName || 'FHS').replace(/\s+/g, '-')}-Revenue-${new Date().toISOString().slice(0, 10)}`)
          }
          className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Printer size={15} />
          <span>Export PDF</span>
        </button>
      </div>

      <FinancialPrintHeader
        title="Revenue Analytics Report"
        subtitle="Collections, Open Receivables & Top Accounts"
        periodLabel="All Recorded Dates"
        currencyLabel="USD & INR"
        preparedBy={user?.name || 'Administrator'}
        settings={settings}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="print-flat rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Collected Revenue (USD)</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-emerald-700">{formatMoney(completedUSD, 'USD')}</p>
        </div>
        <div className="print-flat rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Collected Revenue (INR)</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-blue-600">{formatMoney(completedINR, 'INR')}</p>
        </div>
        <div className="print-flat rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Open Receivables</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-amber-600">{formatMoney(pendingReceivables, 'USD')}</p>
        </div>
      </div>

      <div className="print-flat rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-4 text-base font-bold text-slate-900">Revenue by Client</h2>
        {clientLeaderboard.length === 0 ? (
          <p className="text-sm text-slate-500">No completed payment records yet.</p>
        ) : (
          <div className="space-y-3">
            {clientLeaderboard.map(([client, total]) => {
              const max = clientLeaderboard[0][1] || 1;
              const pct = Math.round((total / max) * 100);
              return (
                <div key={client}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="font-semibold text-slate-800">{client}</span>
                    <span className="font-mono-num font-bold text-slate-900">${total.toLocaleString()}</span>
                  </div>
                  <progress value={pct} max={100} className="h-2 w-full overflow-hidden rounded-full [&::-webkit-progress-bar]:bg-slate-100 [&::-webkit-progress-value]:bg-blue-600 [&::-moz-progress-bar]:bg-blue-600" />
                </div>
              );
            })}
          </div>
        )}
      </div>

      <FinancialPrintFooter businessName={settings.businessName} preparedBy={user?.name || 'Administrator'} />
    </div>
  );
};
