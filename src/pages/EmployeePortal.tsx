import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, CalendarCheck } from 'lucide-react';
import { attendancesApi, employeesApi, leavesApi, payrollsApi, tasksApi, timeEntriesApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import type { AttendanceRecord, Employee, LeaveRequest, Payroll, TaskItem, TimeEntry } from '../types/erp';

export const EmployeePortal: React.FC = () => {
  const { user } = useAuth();
  const { notify } = useToast();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmpId, setSelectedEmpId] = useState<number>(0);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([]);
  const [attendances, setAttendances] = useState<AttendanceRecord[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [payrolls, setPayrolls] = useState<Payroll[]>([]);

  const loadData = useCallback(async () => {
    try {
      const [eRes, tRes, teRes, aRes, lRes, pRes] = await Promise.all([
        employeesApi.list(),
        tasksApi.list(),
        timeEntriesApi.list().catch(() => ({ time_entries: [] })),
        attendancesApi.list().catch(() => ({ attendances: [] })),
        leavesApi.list().catch(() => ({ leaves: [] })),
        payrollsApi.list().catch(() => ({ payrolls: [] })),
      ]);
      setEmployees(eRes.employees);
      setTasks(tRes.tasks);
      setTimeEntries(teRes.time_entries);
      setAttendances(aRes.attendances);
      setLeaves(lRes.leaves);
      setPayrolls(pRes.payrolls);
      if (eRes.employees.length > 0 && !selectedEmpId) {
        const matched = eRes.employees.find((e) => e.email.toLowerCase() === user?.email.toLowerCase()) || eRes.employees[0];
        setSelectedEmpId(matched.id);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load portal data.', 'error');
    }
  }, [notify, selectedEmpId, user?.email]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeEmp = employees.find((e) => e.id === selectedEmpId);
  const myTasks = activeEmp ? tasks.filter((t) => (t.assigned_to || '').toLowerCase() === activeEmp.name.toLowerCase()) : [];
  const myTime = activeEmp ? timeEntries.filter((t) => t.employee.toLowerCase() === activeEmp.name.toLowerCase()) : [];
  const myAttendance = attendances.filter((a) => a.employee_id === selectedEmpId);
  const myLeaves = leaves.filter((l) => l.employee_id === selectedEmpId);
  const myPayrolls = activeEmp ? payrolls.filter((p) => p.employee_id === activeEmp.id || p.employee_name.toLowerCase() === activeEmp.name.toLowerCase()) : [];

  const quickCheckIn = async () => {
    if (!selectedEmpId) return;
    const today = new Date().toISOString().slice(0, 10);
    const nowTime = new Date().toTimeString().slice(0, 5);
    try {
      await attendancesApi.create({ employee_id: selectedEmpId, date: today, status: 'Present', check_in: nowTime, check_out: null, notes: 'Portal Check-in' });
      notify('Checked in for today.');
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Already checked in today.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Employee Self-Service Portal</h1>
          <p className="mt-1 text-sm text-slate-500">Assigned deliverables, shift check-ins, time logs, and payroll history.</p>
        </div>
        <div className="flex items-center gap-3">
          {employees.length > 0 && (
            <select value={selectedEmpId} onChange={(e) => setSelectedEmpId(Number(e.target.value))} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700">
              {employees.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.employee_code})</option>)}
            </select>
          )}
          <button type="button" onClick={() => void quickCheckIn()} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
            <CalendarCheck size={16} />
            <span>Check In Today</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Assigned Tasks</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">{myTasks.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Logged Hours</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-blue-600">{myTime.reduce((s, t) => s + Number(t.hours || 0), 0).toFixed(1)}h</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Attendance Logs</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-700">{myAttendance.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Leave Requests</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-amber-600">{myLeaves.length}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900">
            <CheckCircle2 size={17} className="text-blue-600" /> My Tasks
          </h2>
          {myTasks.length === 0 ? (
            <p className="text-sm text-slate-500">No tasks currently assigned.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {myTasks.map((t) => (
                <div key={t.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{t.title}</p>
                    <p className="text-xs text-slate-500">Due {t.due_date || '—'} · {t.priority}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void tasksApi.update(t.id, { status: t.status === 'Completed' ? 'In Progress' : 'Completed' }).then(loadData)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${t.status === 'Completed' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                  >
                    {t.status}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900">
            <Clock size={17} className="text-indigo-600" /> Recent Payrolls
          </h2>
          {myPayrolls.length === 0 ? (
            <p className="text-sm text-slate-500">No payroll payouts recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {myPayrolls.map((p) => (
                <div key={p.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="font-semibold text-slate-900">Month {p.month}</p>
                    <p className="text-xs text-slate-500">Paid {p.payment_date || 'Pending'}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono-num font-bold text-slate-900">{p.currency === 'INR' ? '₹' : '$'}{Number(p.net_salary).toLocaleString()}</p>
                    <p className="text-xs text-emerald-700">{p.status}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
