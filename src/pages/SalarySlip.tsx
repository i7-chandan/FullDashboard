import React, { useCallback, useEffect, useState } from 'react';
import { Printer, Save, Trash2 } from 'lucide-react';
import { employeesApi, salarySlipsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import type { Employee, SalarySlip } from '../types/erp';

export const SalarySlipPage: React.FC = () => {
  const { settings } = useAuth();
  const { notify } = useToast();
  const [slips, setSlips] = useState<SalarySlip[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  const [form, setForm] = useState({
    employee_id: '',
    employee_code: 'VE-EMP-001',
    employee_name: '',
    designation: 'Senior Virtual Assistant',
    department: 'Operations',
    month: new Date().toISOString().slice(0, 7),
    working_days: 30,
    paid_days: 30,
    basic_salary: 40000,
    hra: 12000,
    allowances: 6000,
    bonus: 0,
    deductions: 0,
    tax: 2500,
    payment_date: new Date().toISOString().slice(0, 10),
    currency: 'INR' as 'USD' | 'INR',
  });

  const loadData = useCallback(async () => {
    try {
      const [sRes, eRes] = await Promise.all([salarySlipsApi.list(), employeesApi.list().catch(() => ({ employees: [] }))]);
      setSlips(sRes.salary_slips);
      setEmployees(eRes.employees);
      if (eRes.employees[0]) {
        const emp = eRes.employees[0];
        setForm((prev) => ({
          ...prev,
          employee_id: prev.employee_id || String(emp.id),
          employee_code: prev.employee_name ? prev.employee_code : emp.employee_code,
          employee_name: prev.employee_name || emp.name,
          designation: prev.employee_name ? prev.designation : emp.role,
          department: prev.employee_name ? prev.department : emp.department,
          currency: prev.employee_name ? prev.currency : emp.currency,
        }));
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load salary slips.', 'error');
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const gross = Number(form.basic_salary) + Number(form.hra) + Number(form.allowances) + Number(form.bonus);
  const totalDed = Number(form.deductions) + Number(form.tax);
  const net = gross - totalDed;
  const sym = form.currency === 'INR' ? '₹' : '$';

  const saveSlip = async () => {
    if (!form.employee_name.trim()) {
      notify('Employee name is required.', 'error');
      return;
    }
    try {
      await salarySlipsApi.create({
        ...form,
        employee_id: form.employee_id ? Number(form.employee_id) : null,
      });
      notify('Salary slip saved to archive.');
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save salary slip.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Salary Slip Generator</h1>
          <p className="mt-1 text-sm text-slate-500">Compose payslips, archive monthly records, and print clean PDF statements.</p>
        </div>
        <div className="flex gap-2.5">
          <button type="button" onClick={() => void saveSlip()} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            <Save size={15} /> Save Slip
          </button>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
            <Printer size={15} /> Print / PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="no-print space-y-3 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <h2 className="text-base font-bold text-slate-900">Payslip Details</h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600">Select Employee</label>
              <select
                value={form.employee_id}
                onChange={(e) => {
                  const emp = employees.find((x) => String(x.id) === e.target.value);
                  if (emp) {
                    setForm({
                      ...form,
                      employee_id: String(emp.id),
                      employee_code: emp.employee_code,
                      employee_name: emp.name,
                      designation: emp.role,
                      department: emp.department,
                      currency: emp.currency,
                      basic_salary: Math.round(Number(emp.pay_rate) * 0.65),
                      hra: Math.round(Number(emp.pay_rate) * 0.2),
                      allowances: Math.round(Number(emp.pay_rate) * 0.15),
                    });
                  }
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="">Custom</option>
                {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Employee Name</label>
              <input value={form.employee_name} onChange={(e) => setForm({ ...form, employee_name: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Month</label>
              <input type="month" value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Basic Salary</label>
              <input type="number" value={form.basic_salary} onChange={(e) => setForm({ ...form, basic_salary: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">HRA</label>
              <input type="number" value={form.hra} onChange={(e) => setForm({ ...form, hra: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Allowances</label>
              <input type="number" value={form.allowances} onChange={(e) => setForm({ ...form, allowances: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Bonus</label>
              <input type="number" value={form.bonus} onChange={(e) => setForm({ ...form, bonus: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Deductions</label>
              <input type="number" value={form.deductions} onChange={(e) => setForm({ ...form, deductions: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Tax</label>
              <input type="number" value={form.tax} onChange={(e) => setForm({ ...form, tax: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
          </div>
        </div>

        <div className="print-only-area rounded-xl border border-slate-200 bg-white p-8 lg:col-span-7">
          <div className="flex items-start justify-between border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">{settings.businessName || 'VirtualEases'}</h2>
              <p className="text-xs text-slate-500">{settings.businessAddress} · {settings.businessEmail}</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold uppercase tracking-wider text-blue-600">Salary Slip</p>
              <p className="font-mono-num text-xs text-slate-500">Period: {form.month}</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 border-b border-slate-200 pb-4 text-xs">
            <div><span className="text-slate-500">Employee:</span> <strong className="text-slate-900">{form.employee_name || '—'}</strong></div>
            <div><span className="text-slate-500">Code:</span> <strong className="font-mono-num text-slate-900">{form.employee_code}</strong></div>
            <div><span className="text-slate-500">Designation:</span> <strong className="text-slate-900">{form.designation}</strong></div>
            <div><span className="text-slate-500">Department:</span> <strong className="text-slate-900">{form.department}</strong></div>
            <div><span className="text-slate-500">Paid Days:</span> <strong className="tabular-nums text-slate-900">{form.paid_days} / {form.working_days}</strong></div>
            <div><span className="text-slate-500">Payment Date:</span> <strong className="tabular-nums text-slate-900">{form.payment_date}</strong></div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-6 text-sm">
            <div>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Earnings</h3>
              <div className="space-y-1.5">
                <div className="flex justify-between"><span>Basic Salary</span><span className="font-mono-num">{sym}{form.basic_salary.toLocaleString()}</span></div>
                <div className="flex justify-between"><span>HRA</span><span className="font-mono-num">{sym}{form.hra.toLocaleString()}</span></div>
                <div className="flex justify-between"><span>Allowances</span><span className="font-mono-num">{sym}{form.allowances.toLocaleString()}</span></div>
                <div className="flex justify-between"><span>Bonus</span><span className="font-mono-num">{sym}{form.bonus.toLocaleString()}</span></div>
                <div className="flex justify-between border-t border-slate-200 pt-1.5 font-bold"><span>Gross Earnings</span><span className="font-mono-num">{sym}{gross.toLocaleString()}</span></div>
              </div>
            </div>
            <div>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Deductions</h3>
              <div className="space-y-1.5">
                <div className="flex justify-between"><span>Deductions</span><span className="font-mono-num">{sym}{form.deductions.toLocaleString()}</span></div>
                <div className="flex justify-between"><span>Tax (TDS)</span><span className="font-mono-num">{sym}{form.tax.toLocaleString()}</span></div>
                <div className="flex justify-between border-t border-slate-200 pt-1.5 font-bold"><span>Total Deductions</span><span className="font-mono-num">{sym}{totalDed.toLocaleString()}</span></div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between rounded-lg bg-slate-900 px-5 py-3.5 text-white">
            <span className="text-sm font-semibold">Net Payable Salary</span>
            <span className="font-mono-num text-xl font-bold">{sym}{net.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {slips.length > 0 && (
        <div className="no-print rounded-xl border border-slate-200 bg-white overflow-x-auto">
          <div className="border-b border-slate-200 px-5 py-3.5 text-sm font-bold text-slate-900">Saved Salary Slips</div>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Employee</th>
                <th className="px-4 py-2.5">Month</th>
                <th className="px-4 py-2.5">Gross</th>
                <th className="px-4 py-2.5">Net Payable</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {slips.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">{s.employee_name}</td>
                  <td className="px-4 py-2.5 font-mono-num text-slate-600">{s.month}</td>
                  <td className="px-4 py-2.5 font-mono-num">{s.currency === 'INR' ? '₹' : '$'}{Number(s.gross_salary).toLocaleString()}</td>
                  <td className="px-4 py-2.5 font-mono-num font-bold text-emerald-700">{s.currency === 'INR' ? '₹' : '$'}{Number(s.net_salary).toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-right">
                    <button type="button" onClick={() => void salarySlipsApi.remove(s.id).then(loadData)} className="rounded-md p-1 text-slate-400 hover:text-red-600"><Trash2 size={15} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
