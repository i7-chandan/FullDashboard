import React, { useEffect, useState } from 'react';
import { expensesApi, paymentsApi, payrollsApi } from '../services/api';
import type { Expense, Payment, Payroll } from '../types/erp';

export const ProfitLoss: React.FC = () => {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [payrolls, setPayrolls] = useState<Payroll[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([paymentsApi.list(), expensesApi.list(), payrollsApi.list()])
      .then(([pRes, eRes, prRes]) => {
        setPayments(pRes.payments);
        setExpenses(eRes.expenses);
        setPayrolls(prRes.payrolls);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-sm text-slate-500">Calculating Profit & Loss statement...</div>;

  const usdInflow = payments.filter((p) => p.status === 'Completed' && p.currency === 'USD').reduce((s, p) => s + Number(p.amount), 0);
  const usdExpenses = expenses.filter((e) => e.currency === 'USD').reduce((s, e) => s + Number(e.amount), 0);
  const usdPayroll = payrolls.filter((p) => p.status === 'Paid' && p.currency === 'USD').reduce((s, p) => s + Number(p.net_salary), 0);
  const usdNet = usdInflow - usdExpenses - usdPayroll;

  const inrInflow = payments.filter((p) => p.status === 'Completed' && p.currency === 'INR').reduce((s, p) => s + Number(p.amount), 0);
  const inrExpenses = expenses.filter((e) => e.currency === 'INR').reduce((s, e) => s + Number(e.amount), 0);
  const inrPayroll = payrolls.filter((p) => p.status === 'Paid' && p.currency === 'INR').reduce((s, p) => s + Number(p.net_salary), 0);
  const inrNet = inrInflow - inrExpenses - inrPayroll;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Profit & Loss Statement</h1>
        <p className="mt-1 text-sm text-slate-500">Consolidated ledger comparing completed revenue against expenses and payroll payouts.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="mb-4 text-base font-bold text-slate-900">USD Ledger</h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-600">Gross Collected Revenue</span>
              <span className="font-mono-num font-bold text-emerald-700">+${usdInflow.toLocaleString()}</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-600">Operating Expenses</span>
              <span className="font-mono-num font-semibold text-red-600">-${usdExpenses.toLocaleString()}</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-600">Paid Payroll</span>
              <span className="font-mono-num font-semibold text-red-600">-${usdPayroll.toLocaleString()}</span>
            </div>
            <div className="flex justify-between pt-2 text-base font-bold">
              <span className="text-slate-900">Net Profit / (Loss)</span>
              <span className={`font-mono-num ${usdNet >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                ${usdNet.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="mb-4 text-base font-bold text-slate-900">INR Ledger</h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-600">Gross Collected Revenue</span>
              <span className="font-mono-num font-bold text-emerald-700">+₹{inrInflow.toLocaleString()}</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-600">Operating Expenses</span>
              <span className="font-mono-num font-semibold text-red-600">-₹{inrExpenses.toLocaleString()}</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-600">Paid Payroll</span>
              <span className="font-mono-num font-semibold text-red-600">-₹{inrPayroll.toLocaleString()}</span>
            </div>
            <div className="flex justify-between pt-2 text-base font-bold">
              <span className="text-slate-900">Net Profit / (Loss)</span>
              <span className={`font-mono-num ${inrNet >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                ₹{inrNet.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
