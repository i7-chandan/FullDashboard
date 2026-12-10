import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { exportCsv, reportsApi } from '../services/api';
import type { ReportSummary } from '../types/erp';

export const Reports: React.FC = () => {
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    reportsApi
      .summary()
      .then((res) => setSummary(res.summary))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !summary) return <div className="p-8 text-sm text-slate-500">Generating operational reports...</div>;

  const exportReport = () => {
    exportCsv(
      [
        ['Metric', 'Value'],
        ['Total Clients', summary.clients.total],
        ['Active Clients', summary.clients.active],
        ['Total Employees', summary.employees.total],
        ['Active Employees', summary.employees.active],
        ['Total Projects', summary.projects.total],
        ['Active Projects', summary.projects.active],
        ['Completed Tasks', summary.projects.tasks_completed],
        ['Total Invoiced', summary.finance.invoiced_total],
        ['Completed Payments', summary.finance.payments_completed],
        ['Total Expenses', summary.finance.expenses_total],
        ['Total Payroll', summary.finance.payroll_total],
      ],
      'virtualeases-report.csv'
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Executive Reports</h1>
          <p className="mt-1 text-sm text-slate-500">Cross-departmental metrics across clients, delivery, HR, and finance.</p>
        </div>
        <button type="button" onClick={exportReport} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
          <Download size={15} /> Export Summary CSV
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 text-base font-bold text-slate-900">Client & Delivery Health</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-slate-600">Total / Active Clients</span><span className="font-mono-num font-bold">{summary.clients.total} / {summary.clients.active}</span></div>
            <div className="flex justify-between"><span className="text-slate-600">Active / Completed Projects</span><span className="font-mono-num font-bold">{summary.projects.active} / {summary.projects.completed}</span></div>
            <div className="flex justify-between"><span className="text-slate-600">Tasks Completed</span><span className="font-mono-num font-bold">{summary.projects.tasks_completed} / {summary.projects.tasks_total}</span></div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 text-base font-bold text-slate-900">Workforce & Financial Summary</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-slate-600">Active Employees</span><span className="font-mono-num font-bold">{summary.employees.active} / {summary.employees.total}</span></div>
            <div className="flex justify-between"><span className="text-slate-600">Payments Collected</span><span className="font-mono-num font-bold text-emerald-700">${summary.finance.payments_completed.toLocaleString()}</span></div>
            <div className="flex justify-between"><span className="text-slate-600">Expenses & Payroll</span><span className="font-mono-num font-bold text-slate-900">${(summary.finance.expenses_total + summary.finance.payroll_total).toLocaleString()}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
};
