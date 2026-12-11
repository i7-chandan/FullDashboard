import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Eye, EyeOff, Printer, RotateCcw } from 'lucide-react';
import {
  clientsApi,
  expensesApi,
  exportCsv,
  invoicesApi,
  paymentsApi,
  payrollsApi,
  projectsApi,
  reportsApi,
} from '../services/api';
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
import type { Client, Expense, Invoice, Payment, Payroll, Project, ReportSummary } from '../types/erp';

type ReportSectionKey = 'executive' | 'pnl' | 'invoices' | 'payments' | 'expenses' | 'payroll' | 'delivery';

const SECTION_OPTIONS: { key: ReportSectionKey; label: string }[] = [
  { key: 'executive', label: 'Executive Summary' },
  { key: 'pnl', label: 'Profit & Loss' },
  { key: 'invoices', label: 'Invoices' },
  { key: 'payments', label: 'Payments' },
  { key: 'expenses', label: 'Expenses' },
  { key: 'payroll', label: 'Payroll' },
  { key: 'delivery', label: 'Clients & Projects' },
];

export const Reports: React.FC = () => {
  const { user, settings } = useAuth();
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [payrolls, setPayrolls] = useState<Payroll[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [preset, setPreset] = useState<DateRangePreset>('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [currencyFilter, setCurrencyFilter] = useState<CurrencyFilter>('ALL');
  const [previewMode, setPreviewMode] = useState(false);
  const [sections, setSections] = useState<Record<ReportSectionKey, boolean>>({
    executive: true,
    pnl: true,
    invoices: true,
    payments: true,
    expenses: true,
    payroll: true,
    delivery: true,
  });

  const loadData = useCallback(() => {
    setLoading(true);
    setError(null);
    Promise.all([
      reportsApi.summary(),
      invoicesApi.list().catch(() => ({ invoices: [] })),
      paymentsApi.list().catch(() => ({ payments: [] })),
      expensesApi.list().catch(() => ({ expenses: [] })),
      payrollsApi.list().catch(() => ({ payrolls: [] })),
      projectsApi.list().catch(() => ({ projects: [] })),
      clientsApi.list().catch(() => ({ clients: [] })),
    ])
      .then(([sRes, iRes, pRes, eRes, prRes, projRes, cRes]) => {
        setSummary(sRes.summary);
        setInvoices(iRes.invoices);
        setPayments(pRes.payments);
        setExpenses(eRes.expenses);
        setPayrolls(prRes.payrolls);
        setProjects(projRes.projects);
        setClients(cRes.clients);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to generate executive reports.');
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

  const matchesCurrency = useCallback(
    (cur: string) => currencyFilter === 'ALL' || cur === currencyFilter,
    [currencyFilter]
  );

  const scopedInvoices = useMemo(
    () => invoices.filter((i) => matchesCurrency(i.currency) && isDateInRange(i.date, range.start, range.end)),
    [invoices, matchesCurrency, range]
  );
  const scopedPayments = useMemo(
    () => payments.filter((p) => matchesCurrency(p.currency) && isDateInRange(p.date, range.start, range.end)),
    [payments, matchesCurrency, range]
  );
  const scopedExpenses = useMemo(
    () => expenses.filter((e) => matchesCurrency(e.currency) && isDateInRange(e.date, range.start, range.end)),
    [expenses, matchesCurrency, range]
  );
  const scopedPayrolls = useMemo(
    () =>
      payrolls.filter(
        (p) => matchesCurrency(p.currency) && isDateInRange(p.payment_date || `${p.month}-01`, range.start, range.end)
      ),
    [payrolls, matchesCurrency, range]
  );

  const activeCurrencies: ('USD' | 'INR')[] = currencyFilter === 'ALL' ? ['USD', 'INR'] : [currencyFilter];

  const ledgerTotals = useMemo(
    () =>
      activeCurrencies.map((cur) => {
        const invoiced = scopedInvoices.filter((i) => i.currency === cur).reduce((s, i) => s + Number(i.total), 0);
        const collected = scopedPayments
          .filter((p) => p.currency === cur && p.status === 'Completed')
          .reduce((s, p) => s + Number(p.amount), 0);
        const expenseSum = scopedExpenses.filter((e) => e.currency === cur).reduce((s, e) => s + Number(e.amount), 0);
        const payrollSum = scopedPayrolls
          .filter((p) => p.currency === cur && p.status === 'Paid')
          .reduce((s, p) => s + Number(p.net_salary), 0);
        const receivables = scopedInvoices
          .filter((i) => i.currency === cur && (i.status === 'Pending' || i.status === 'Overdue'))
          .reduce((s, i) => s + Number(i.total), 0);
        return {
          currency: cur,
          invoiced,
          collected,
          expenseSum,
          payrollSum,
          receivables,
          net: collected - expenseSum - payrollSum,
        };
      }),
    [activeCurrencies, scopedInvoices, scopedPayments, scopedExpenses, scopedPayrolls]
  );

  const toggleSection = (key: ReportSectionKey) => {
    setSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleExportPdf = () => {
    const brand = (settings.businessName || 'FHS').replace(/\s+/g, '-');
    triggerPdfPrint(`${brand}-Financial-Report-${new Date().toISOString().slice(0, 10)}`);
  };

  const exportReportCsv = () => {
    if (!summary) return;
    exportCsv(
      [
        ['Metric', 'Value'],
        ['Reporting Period', range.label],
        ['Total Clients', summary.clients.total],
        ['Active Clients', summary.clients.active],
        ['Total Employees', summary.employees.total],
        ['Active Employees', summary.employees.active],
        ['Total Projects', summary.projects.total],
        ['Active Projects', summary.projects.active],
        ['Completed Tasks', `${summary.projects.tasks_completed} / ${summary.projects.tasks_total}`],
        ...ledgerTotals.flatMap((t) => [
          [`Invoiced (${t.currency})`, t.invoiced],
          [`Collected Revenue (${t.currency})`, t.collected],
          [`Open Receivables (${t.currency})`, t.receivables],
          [`Operating Expenses (${t.currency})`, t.expenseSum],
          [`Paid Payroll (${t.currency})`, t.payrollSum],
          [`Net Profit (${t.currency})`, t.net],
        ]),
      ],
      `fhs-report-${new Date().toISOString().slice(0, 10)}.csv`
    );
  };

  if (loading) {
    return <div className="p-8 text-sm text-slate-500">Generating financial &amp; operational reports...</div>;
  }

  if (error || !summary) {
    return (
      <div className="rounded-xl border border-red-200 bg-white p-6">
        <p className="text-sm font-semibold text-red-700">{error || 'Report data unavailable.'}</p>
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
  const currencyLabel = currencyFilter === 'ALL' ? 'USD & INR' : `${currencyFilter} Only`;
  const anySelected = Object.values(sections).some(Boolean);

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Financial &amp; Executive Reports</h1>
          <p className="mt-1 text-sm text-slate-500">
            Configure reporting scope, preview print formatting, and export clean PDF or CSV packages.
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
            onClick={exportReportCsv}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download size={15} />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            disabled={!anySelected}
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Printer size={15} />
            <span>Export PDF Report</span>
          </button>
        </div>
      </div>

      <div className="no-print space-y-4 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Reporting Period</label>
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
        </div>

        <div className="border-t border-slate-100 pt-3">
          <p className="mb-2 text-xs font-semibold text-slate-600">Included PDF Sections</p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {SECTION_OPTIONS.map((opt) => (
              <label key={opt.key} className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={sections[opt.key]}
                  onChange={() => toggleSection(opt.key)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {!anySelected ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Select at least one report section above to preview or export.
        </div>
      ) : (
        <div
          className={`print-sheet space-y-6 ${
            previewMode
              ? 'mx-auto max-w-4xl rounded-xl border border-slate-300 bg-white p-8 shadow-sm'
              : ''
          }`}
        >
          <FinancialPrintHeader
            title="Financial & Operations Report"
            subtitle="Consolidated Executive Package"
            periodLabel={range.label}
            currencyLabel={currencyLabel}
            preparedBy={preparedBy}
            settings={settings}
            alwaysVisible={previewMode}
          />

          {sections.executive && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="print-flat rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="mb-3 text-base font-bold text-slate-900">Client &amp; Delivery Health</h2>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between border-b border-slate-100 pb-1.5">
                    <span className="text-slate-600">Total / Active Clients</span>
                    <span className="font-mono-num font-bold text-slate-900">
                      {summary.clients.total} / {summary.clients.active}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-slate-100 pb-1.5">
                    <span className="text-slate-600">Active / Completed Projects</span>
                    <span className="font-mono-num font-bold text-slate-900">
                      {summary.projects.active} / {summary.projects.completed}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Tasks Completed</span>
                    <span className="font-mono-num font-bold text-slate-900">
                      {summary.projects.tasks_completed} / {summary.projects.tasks_total}
                    </span>
                  </div>
                </div>
              </div>

              <div className="print-flat rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="mb-3 text-base font-bold text-slate-900">Workforce &amp; Period Snapshot</h2>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between border-b border-slate-100 pb-1.5">
                    <span className="text-slate-600">Active Employees</span>
                    <span className="font-mono-num font-bold text-slate-900">
                      {summary.employees.active} / {summary.employees.total}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-slate-100 pb-1.5">
                    <span className="text-slate-600">Attendance Records Logged</span>
                    <span className="font-mono-num font-bold text-slate-900">
                      {summary.employees.attendance_records}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Transactions in Period</span>
                    <span className="font-mono-num font-bold text-slate-900">
                      {scopedInvoices.length} inv · {scopedPayments.length} pay · {scopedExpenses.length} exp
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {sections.pnl && (
            <div className="print-flat rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="mb-3 text-base font-bold text-slate-900">Profit &amp; Loss Summary</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-3 py-2.5">Currency</th>
                      <th className="px-3 py-2.5 text-right">Invoiced</th>
                      <th className="px-3 py-2.5 text-right">Collected</th>
                      <th className="px-3 py-2.5 text-right">Open Receivables</th>
                      <th className="px-3 py-2.5 text-right">Expenses</th>
                      <th className="px-3 py-2.5 text-right">Paid Payroll</th>
                      <th className="px-3 py-2.5 text-right">Net Profit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ledgerTotals.map((t) => (
                      <tr key={t.currency}>
                        <td className="px-3 py-2.5 font-semibold text-slate-900">{t.currency}</td>
                        <td className="px-3 py-2.5 text-right font-mono-num text-slate-700">{formatMoney(t.invoiced, t.currency)}</td>
                        <td className="px-3 py-2.5 text-right font-mono-num font-semibold text-emerald-700">{formatMoney(t.collected, t.currency)}</td>
                        <td className="px-3 py-2.5 text-right font-mono-num text-amber-700">{formatMoney(t.receivables, t.currency)}</td>
                        <td className="px-3 py-2.5 text-right font-mono-num text-red-600">{formatMoney(t.expenseSum, t.currency)}</td>
                        <td className="px-3 py-2.5 text-right font-mono-num text-red-600">{formatMoney(t.payrollSum, t.currency)}</td>
                        <td className={`px-3 py-2.5 text-right font-mono-num font-bold ${t.net >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                          {formatMoney(t.net, t.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {sections.invoices && (
            <div className="print-flat rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="mb-3 text-base font-bold text-slate-900">
                Invoices Ledger ({scopedInvoices.length})
              </h2>
              {scopedInvoices.length === 0 ? (
                <p className="text-sm text-slate-500">No invoices match the selected filters.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-3 py-2">Invoice #</th>
                        <th className="px-3 py-2">Client</th>
                        <th className="px-3 py-2">Date</th>
                        <th className="px-3 py-2">Due</th>
                        <th className="px-3 py-2">Status</th>
                        <th className="px-3 py-2 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {scopedInvoices.map((inv) => (
                        <tr key={inv.id}>
                          <td className="px-3 py-2 font-mono-num font-semibold text-slate-900">{inv.invoice_number}</td>
                          <td className="px-3 py-2 text-slate-700">{inv.client}</td>
                          <td className="px-3 py-2 tabular-nums text-slate-500">{inv.date}</td>
                          <td className="px-3 py-2 tabular-nums text-slate-500">{inv.due_date}</td>
                          <td className={`px-3 py-2 font-semibold ${inv.status === 'Paid' ? 'text-emerald-700' : inv.status === 'Overdue' ? 'text-red-600' : 'text-amber-700'}`}>
                            {inv.status}
                          </td>
                          <td className="px-3 py-2 text-right font-mono-num font-semibold text-slate-900">
                            {formatMoney(Number(inv.total), inv.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {sections.payments && (
            <div className="print-flat rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="mb-3 text-base font-bold text-slate-900">
                Payments Ledger ({scopedPayments.length})
              </h2>
              {scopedPayments.length === 0 ? (
                <p className="text-sm text-slate-500">No payments match the selected filters.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-3 py-2">Transaction</th>
                        <th className="px-3 py-2">Client</th>
                        <th className="px-3 py-2">Date</th>
                        <th className="px-3 py-2">Method</th>
                        <th className="px-3 py-2">Status</th>
                        <th className="px-3 py-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {scopedPayments.map((p) => (
                        <tr key={p.id}>
                          <td className="px-3 py-2 font-mono-num font-semibold text-slate-900">{p.transaction_id}</td>
                          <td className="px-3 py-2 text-slate-700">{p.client}</td>
                          <td className="px-3 py-2 tabular-nums text-slate-500">{p.date}</td>
                          <td className="px-3 py-2 text-slate-600">{p.method}</td>
                          <td className={`px-3 py-2 font-semibold ${p.status === 'Completed' ? 'text-emerald-700' : p.status === 'Failed' || p.status === 'Refunded' ? 'text-red-600' : 'text-amber-700'}`}>
                            {p.status}
                          </td>
                          <td className="px-3 py-2 text-right font-mono-num font-semibold text-slate-900">
                            {formatMoney(Number(p.amount), p.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {sections.expenses && (
            <div className="print-flat rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="mb-3 text-base font-bold text-slate-900">
                Operating Expenses ({scopedExpenses.length})
              </h2>
              {scopedExpenses.length === 0 ? (
                <p className="text-sm text-slate-500">No expenses match the selected filters.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-3 py-2">Date</th>
                        <th className="px-3 py-2">Title</th>
                        <th className="px-3 py-2">Category</th>
                        <th className="px-3 py-2">Method</th>
                        <th className="px-3 py-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {scopedExpenses.map((e) => (
                        <tr key={e.id}>
                          <td className="px-3 py-2 tabular-nums text-slate-500">{e.date}</td>
                          <td className="px-3 py-2 font-medium text-slate-900">{e.title}</td>
                          <td className="px-3 py-2 text-slate-600">{e.category}</td>
                          <td className="px-3 py-2 text-slate-500">{e.method}</td>
                          <td className="px-3 py-2 text-right font-mono-num font-semibold text-red-600">
                            {formatMoney(Number(e.amount), e.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {sections.payroll && (
            <div className="print-flat rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="mb-3 text-base font-bold text-slate-900">
                Payroll Summary ({scopedPayrolls.length})
              </h2>
              {scopedPayrolls.length === 0 ? (
                <p className="text-sm text-slate-500">No payroll entries match the selected filters.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-3 py-2">Employee</th>
                        <th className="px-3 py-2">Month</th>
                        <th className="px-3 py-2">Status</th>
                        <th className="px-3 py-2 text-right">Basic</th>
                        <th className="px-3 py-2 text-right">Bonus</th>
                        <th className="px-3 py-2 text-right">Deductions</th>
                        <th className="px-3 py-2 text-right">Net Salary</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {scopedPayrolls.map((pr) => (
                        <tr key={pr.id}>
                          <td className="px-3 py-2 font-medium text-slate-900">{pr.employee_name}</td>
                          <td className="px-3 py-2 tabular-nums text-slate-600">{pr.month}</td>
                          <td className={`px-3 py-2 font-semibold ${pr.status === 'Paid' ? 'text-emerald-700' : 'text-amber-700'}`}>
                            {pr.status}
                          </td>
                          <td className="px-3 py-2 text-right font-mono-num text-slate-700">{formatMoney(Number(pr.basic_salary), pr.currency)}</td>
                          <td className="px-3 py-2 text-right font-mono-num text-slate-700">{formatMoney(Number(pr.bonus), pr.currency)}</td>
                          <td className="px-3 py-2 text-right font-mono-num text-slate-700">{formatMoney(Number(pr.deductions), pr.currency)}</td>
                          <td className="px-3 py-2 text-right font-mono-num font-semibold text-slate-900">{formatMoney(Number(pr.net_salary), pr.currency)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {sections.delivery && (
            <div className="print-flat rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="mb-3 text-base font-bold text-slate-900">
                Active Accounts &amp; Projects ({clients.length} clients · {projects.length} projects)
              </h2>
              {projects.length === 0 ? (
                <p className="text-sm text-slate-500">No projects recorded.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-3 py-2">Project</th>
                        <th className="px-3 py-2">Client</th>
                        <th className="px-3 py-2">Deadline</th>
                        <th className="px-3 py-2">Status</th>
                        <th className="px-3 py-2 text-right">Progress</th>
                        <th className="px-3 py-2 text-right">Budget</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {projects.map((p) => (
                        <tr key={p.id}>
                          <td className="px-3 py-2 font-medium text-slate-900">{p.name}</td>
                          <td className="px-3 py-2 text-slate-600">{p.client}</td>
                          <td className="px-3 py-2 tabular-nums text-slate-500">{p.deadline || '—'}</td>
                          <td className="px-3 py-2 font-semibold text-slate-700">{p.status}</td>
                          <td className="px-3 py-2 text-right font-mono-num text-slate-700">{p.progress}%</td>
                          <td className="px-3 py-2 text-right font-mono-num font-semibold text-slate-900">
                            {formatMoney(Number(p.budget || 0), 'USD')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          <FinancialPrintFooter
            businessName={settings.businessName}
            preparedBy={preparedBy}
            alwaysVisible={previewMode}
          />
        </div>
      )}
    </div>
  );
};
