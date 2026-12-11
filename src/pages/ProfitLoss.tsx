import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Eye, EyeOff, Printer, RotateCcw } from 'lucide-react';
import { expensesApi, exportCsv, paymentsApi, payrollsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  FinancialPrintFooter,
  FinancialPrintHeader,
  formatMoney,
  isDateInRange,
  resolveDateRange,
  triggerPdfPrint,
  type CurrencyFilter,
  type DateRangePreset,
} from '../components/FinancialPrintHeader';
import type { Expense, Payment, Payroll } from '../types/erp';

interface CurrencyStatement {
  currency: 'USD' | 'INR';
  completedPayments: Payment[];
  expenses: Expense[];
  paidPayrolls: Payroll[];
  revenueByClient: [string, number][];
  expensesByCategory: [string, number][];
  totalRevenue: number;
  totalExpenses: number;
  totalPayroll: number;
  operatingProfit: number;
  netProfit: number;
  netMargin: number;
}

function buildStatement(
  currency: 'USD' | 'INR',
  payments: Payment[],
  expenses: Expense[],
  payrolls: Payroll[]
): CurrencyStatement {
  const completedPayments = payments.filter((p) => p.status === 'Completed' && p.currency === currency);
  const filteredExpenses = expenses.filter((e) => e.currency === currency);
  const paidPayrolls = payrolls.filter((p) => p.status === 'Paid' && p.currency === currency);

  const clientMap = new Map<string, number>();
  for (const p of completedPayments) {
    clientMap.set(p.client, (clientMap.get(p.client) || 0) + Number(p.amount));
  }

  const categoryMap = new Map<string, number>();
  for (const e of filteredExpenses) {
    const key = e.category || 'General Operating';
    categoryMap.set(key, (categoryMap.get(key) || 0) + Number(e.amount));
  }

  const totalRevenue = completedPayments.reduce((s, p) => s + Number(p.amount), 0);
  const totalExpenses = filteredExpenses.reduce((s, e) => s + Number(e.amount), 0);
  const totalPayroll = paidPayrolls.reduce((s, p) => s + Number(p.net_salary), 0);
  const operatingProfit = totalRevenue - totalExpenses;
  const netProfit = operatingProfit - totalPayroll;
  const netMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

  return {
    currency,
    completedPayments,
    expenses: filteredExpenses,
    paidPayrolls,
    revenueByClient: Array.from(clientMap.entries()).sort((a, b) => b[1] - a[1]),
    expensesByCategory: Array.from(categoryMap.entries()).sort((a, b) => b[1] - a[1]),
    totalRevenue,
    totalExpenses,
    totalPayroll,
    operatingProfit,
    netProfit,
    netMargin,
  };
}

export const ProfitLoss: React.FC = () => {
  const { user, settings } = useAuth();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [payrolls, setPayrolls] = useState<Payroll[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [preset, setPreset] = useState<DateRangePreset>('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [currencyFilter, setCurrencyFilter] = useState<CurrencyFilter>('ALL');
  const [includeSchedule, setIncludeSchedule] = useState(true);
  const [previewMode, setPreviewMode] = useState(false);

  const loadData = useCallback(() => {
    setLoading(true);
    setError(null);
    Promise.all([paymentsApi.list(), expensesApi.list(), payrollsApi.list()])
      .then(([pRes, eRes, prRes]) => {
        setPayments(pRes.payments);
        setExpenses(eRes.expenses);
        setPayrolls(prRes.payrolls);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load Profit & Loss records.');
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const range = useMemo(
    () => resolveDateRange(preset, customStart, customEnd),
    [preset, customStart, customEnd]
  );

  const scopedPayments = useMemo(
    () => payments.filter((p) => isDateInRange(p.date, range.start, range.end)),
    [payments, range]
  );

  const scopedExpenses = useMemo(
    () => expenses.filter((e) => isDateInRange(e.date, range.start, range.end)),
    [expenses, range]
  );

  const scopedPayrolls = useMemo(
    () => payrolls.filter((p) => isDateInRange(p.payment_date || `${p.month}-01`, range.start, range.end)),
    [payrolls, range]
  );

  const statements = useMemo(() => {
    const currencies: ('USD' | 'INR')[] = currencyFilter === 'ALL' ? ['USD', 'INR'] : [currencyFilter];
    return currencies.map((cur) => buildStatement(cur, scopedPayments, scopedExpenses, scopedPayrolls));
  }, [currencyFilter, scopedPayments, scopedExpenses, scopedPayrolls]);

  const handleExportPdf = () => {
    const brand = (settings.businessName || 'FHS').replace(/\s+/g, '-');
    const dateTag = new Date().toISOString().slice(0, 10);
    triggerPdfPrint(`${brand}-Profit-Loss-${dateTag}`);
  };

  const handleExportCsv = () => {
    const rows: (string | number)[][] = [
      ['Currency', 'Section', 'Line Item', 'Amount'],
    ];
    for (const st of statements) {
      for (const [client, amt] of st.revenueByClient) {
        rows.push([st.currency, 'Revenue', client, amt]);
      }
      rows.push([st.currency, 'Revenue', 'Total Gross Collected Revenue', st.totalRevenue]);
      for (const [cat, amt] of st.expensesByCategory) {
        rows.push([st.currency, 'Operating Expense', cat, -amt]);
      }
      rows.push([st.currency, 'Operating Expense', 'Total Operating Expenses', -st.totalExpenses]);
      rows.push([st.currency, 'Payroll', `Paid Payroll (${st.paidPayrolls.length} entries)`, -st.totalPayroll]);
      rows.push([st.currency, 'Summary', 'Net Profit / (Loss)', st.netProfit]);
      rows.push([st.currency, 'Summary', 'Net Margin (%)', Number(st.netMargin.toFixed(2))]);
    }
    exportCsv(rows, `profit-loss-${new Date().toISOString().slice(0, 10)}.csv`);
  };

  if (loading) {
    return <div className="p-8 text-sm text-slate-500">Calculating Profit & Loss statement...</div>;
  }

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

  const preparedBy = user?.name || 'Administrator';
  const currencyLabel = currencyFilter === 'ALL' ? 'USD & INR (Separate Ledgers)' : `${currencyFilter} Only`;

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Profit & Loss Statement</h1>
          <p className="mt-1 text-sm text-slate-500">
            Consolidated income statement comparing collected revenue against operating expenses and paid payroll.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewMode((prev) => !prev)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            {previewMode ? <EyeOff size={15} /> : <Eye size={15} />}
            <span>{previewMode ? 'Exit Preview' : 'Print Preview'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download size={15} />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Printer size={15} />
            <span>Export P&amp;L PDF</span>
          </button>
        </div>
      </div>

      <div className="no-print flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Period</label>
          <select
            value={preset}
            onChange={(e) => setPreset(e.target.value as DateRangePreset)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-600"
          >
            <option value="all">All Time</option>
            <option value="this_month">This Month</option>
            <option value="last_month">Last Month</option>
            <option value="this_quarter">This Quarter</option>
            <option value="ytd">Year to Date</option>
            <option value="custom">Custom Range</option>
          </select>
        </div>

        {preset === 'custom' && (
          <>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Start Date</label>
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">End Date</label>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600"
              />
            </div>
          </>
        )}

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Currency</label>
          <select
            value={currencyFilter}
            onChange={(e) => setCurrencyFilter(e.target.value as CurrencyFilter)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-600"
          >
            <option value="ALL">All (USD &amp; INR)</option>
            <option value="USD">USD ($)</option>
            <option value="INR">INR (₹)</option>
          </select>
        </div>

        <label className="ml-auto flex items-center gap-2 py-2 text-sm text-slate-700 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={includeSchedule}
            onChange={(e) => setIncludeSchedule(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
          />
          <span>Include itemized ledger schedules</span>
        </label>
      </div>

      <div
        className={`print-sheet space-y-6 ${
          previewMode
            ? 'mx-auto max-w-4xl rounded-xl border border-slate-300 bg-white p-8 shadow-sm'
            : ''
        }`}
      >
        <FinancialPrintHeader
          title="Profit & Loss Statement"
          subtitle="Income, Operating Expenses & Net Margin"
          periodLabel={range.label}
          currencyLabel={currencyLabel}
          preparedBy={preparedBy}
          settings={settings}
          alwaysVisible={previewMode}
        />

        {statements.map((st, idx) => (
          <section
            key={st.currency}
            className={`space-y-4 ${idx > 0 && includeSchedule ? 'print-page-break' : ''}`}
          >
            <div className="print-flat rounded-xl border border-slate-200 bg-white p-6">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-3">
                <h2 className="text-base font-bold text-slate-900">
                  {st.currency} Income Statement
                </h2>
                <span className="text-xs text-slate-500 tabular-nums">
                  {st.completedPayments.length} payments · {st.expenses.length} expenses · {st.paidPayrolls.length} payrolls
                </span>
              </div>

              <div className="mb-5 grid grid-cols-2 gap-4 border-b border-slate-100 pb-5 sm:grid-cols-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Gross Revenue</p>
                  <p className="mt-1 font-mono-num text-lg font-bold text-emerald-700">
                    {formatMoney(st.totalRevenue, st.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Operating Expenses</p>
                  <p className="mt-1 font-mono-num text-lg font-bold text-slate-900">
                    {formatMoney(st.totalExpenses, st.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Paid Payroll</p>
                  <p className="mt-1 font-mono-num text-lg font-bold text-slate-900">
                    {formatMoney(st.totalPayroll, st.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Net Profit / Margin</p>
                  <p className={`mt-1 font-mono-num text-lg font-bold ${st.netProfit >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                    {formatMoney(st.netProfit, st.currency)}
                  </p>
                  <p className="text-[11px] font-mono-num text-slate-500">
                    {st.totalRevenue > 0 ? `${st.netMargin.toFixed(1)}% margin` : 'No revenue in range'}
                  </p>
                </div>
              </div>

              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="pb-2">Account / Line Item</th>
                    <th className="pb-2 text-right">Amount ({st.currency})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr className="bg-slate-50/80">
                    <td colSpan={2} className="py-2 px-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                      Revenue (Completed Payments)
                    </td>
                  </tr>
                  {st.revenueByClient.length === 0 ? (
                    <tr>
                      <td className="py-2 pl-4 text-slate-400">No completed revenue recorded</td>
                      <td className="py-2 text-right font-mono-num text-slate-400">{formatMoney(0, st.currency)}</td>
                    </tr>
                  ) : (
                    st.revenueByClient.map(([client, amt]) => (
                      <tr key={client}>
                        <td className="py-2 pl-4 text-slate-700">{client}</td>
                        <td className="py-2 text-right font-mono-num text-slate-900">{formatMoney(amt, st.currency)}</td>
                      </tr>
                    ))
                  )}
                  <tr className="font-semibold">
                    <td className="py-2.5 text-slate-900">Total Gross Revenue</td>
                    <td className="py-2.5 text-right font-mono-num text-emerald-700">{formatMoney(st.totalRevenue, st.currency)}</td>
                  </tr>

                  <tr className="bg-slate-50/80">
                    <td colSpan={2} className="py-2 px-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                      Operating Expenses
                    </td>
                  </tr>
                  {st.expensesByCategory.length === 0 ? (
                    <tr>
                      <td className="py-2 pl-4 text-slate-400">No operating expenses recorded</td>
                      <td className="py-2 text-right font-mono-num text-slate-400">{formatMoney(0, st.currency)}</td>
                    </tr>
                  ) : (
                    st.expensesByCategory.map(([category, amt]) => (
                      <tr key={category}>
                        <td className="py-2 pl-4 text-slate-700">{category}</td>
                        <td className="py-2 text-right font-mono-num text-slate-900">{formatMoney(-amt, st.currency)}</td>
                      </tr>
                    ))
                  )}
                  <tr className="font-semibold">
                    <td className="py-2.5 text-slate-900">Total Operating Expenses</td>
                    <td className="py-2.5 text-right font-mono-num text-red-600">{formatMoney(-st.totalExpenses, st.currency)}</td>
                  </tr>

                  <tr>
                    <td className="py-2.5 font-semibold text-slate-800">Operating Profit Before Payroll</td>
                    <td className="py-2.5 text-right font-mono-num font-semibold text-slate-900">
                      {formatMoney(st.operatingProfit, st.currency)}
                    </td>
                  </tr>

                  <tr className="bg-slate-50/80">
                    <td colSpan={2} className="py-2 px-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                      Payroll &amp; Compensation (Paid)
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 pl-4 text-slate-700">
                      Disbursed Salaries &amp; Bonuses ({st.paidPayrolls.length} {st.paidPayrolls.length === 1 ? 'payout' : 'payouts'})
                    </td>
                    <td className="py-2 text-right font-mono-num text-red-600">
                      {formatMoney(-st.totalPayroll, st.currency)}
                    </td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-900 text-base font-bold">
                    <td className="pt-3 text-slate-900">Net Profit / (Loss)</td>
                    <td className={`pt-3 text-right font-mono-num ${st.netProfit >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                      {formatMoney(st.netProfit, st.currency)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {includeSchedule && (st.completedPayments.length > 0 || st.expenses.length > 0 || st.paidPayrolls.length > 0) && (
              <div className="print-flat rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="mb-3 text-sm font-bold text-slate-900">
                  {st.currency} Supporting Transaction Schedule
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-3 py-2">Date</th>
                        <th className="px-3 py-2">Type</th>
                        <th className="px-3 py-2">Description / Account</th>
                        <th className="px-3 py-2">Method / Ref</th>
                        <th className="px-3 py-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {st.completedPayments.map((p) => (
                        <tr key={`pay-${p.id}`}>
                          <td className="px-3 py-2 tabular-nums text-slate-600">{p.date}</td>
                          <td className="px-3 py-2 font-medium text-emerald-700">Revenue</td>
                          <td className="px-3 py-2 text-slate-900">
                            {p.client}{p.invoice_number ? ` · ${p.invoice_number}` : ''}
                          </td>
                          <td className="px-3 py-2 text-slate-500">{p.method}</td>
                          <td className="px-3 py-2 text-right font-mono-num font-medium text-emerald-700">
                            {formatMoney(Number(p.amount), st.currency)}
                          </td>
                        </tr>
                      ))}
                      {st.expenses.map((e) => (
                        <tr key={`exp-${e.id}`}>
                          <td className="px-3 py-2 tabular-nums text-slate-600">{e.date}</td>
                          <td className="px-3 py-2 font-medium text-red-600">Expense</td>
                          <td className="px-3 py-2 text-slate-900">
                            {e.title} · {e.category}
                          </td>
                          <td className="px-3 py-2 text-slate-500">{e.method}</td>
                          <td className="px-3 py-2 text-right font-mono-num font-medium text-red-600">
                            {formatMoney(-Number(e.amount), st.currency)}
                          </td>
                        </tr>
                      ))}
                      {st.paidPayrolls.map((pr) => (
                        <tr key={`pr-${pr.id}`}>
                          <td className="px-3 py-2 tabular-nums text-slate-600">{pr.payment_date || pr.month}</td>
                          <td className="px-3 py-2 font-medium text-slate-700">Payroll</td>
                          <td className="px-3 py-2 text-slate-900">
                            {pr.employee_name} · {pr.month}
                          </td>
                          <td className="px-3 py-2 text-slate-500">{pr.salary_type}</td>
                          <td className="px-3 py-2 text-right font-mono-num font-medium text-red-600">
                            {formatMoney(-Number(pr.net_salary), st.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        ))}

        <FinancialPrintFooter
          businessName={settings.businessName}
          preparedBy={preparedBy}
          alwaysVisible={previewMode}
        />
      </div>
    </div>
  );
};
