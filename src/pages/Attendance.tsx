import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, Check, X as XIcon } from 'lucide-react';
import { attendancesApi, employeesApi, leavesApi } from '../services/api';
import { useToast } from '../components/Toast';
import type { AttendanceRecord, Employee, LeaveRequest } from '../types/erp';

export const Attendance: React.FC = () => {
  const { notify } = useToast();
  const [tab, setTab] = useState<'attendance' | 'leaves'>('attendance');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [attendances, setAttendances] = useState<AttendanceRecord[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const [attForm, setAttForm] = useState({
    employee_id: '',
    date: new Date().toISOString().slice(0, 10),
    status: 'Present' as AttendanceRecord['status'],
    check_in: '09:30',
    check_out: '18:00',
    notes: '',
  });

  const [leaveForm, setLeaveForm] = useState({
    employee_id: '',
    leave_type: 'Paid Leave',
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date().toISOString().slice(0, 10),
    reason: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [eRes, aRes, lRes] = await Promise.all([employeesApi.list(), attendancesApi.list(), leavesApi.list()]);
      setEmployees(eRes.employees);
      setAttendances(aRes.attendances);
      setLeaves(lRes.leaves);
      if (eRes.employees[0]) {
        setAttForm((f) => ({ ...f, employee_id: f.employee_id || String(eRes.employees[0].id) }));
        setLeaveForm((f) => ({ ...f, employee_id: f.employee_id || String(eRes.employees[0].id) }));
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load attendance data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const empName = (id: number) => employees.find((e) => e.id === id)?.name || `Employee #${id}`;

  const submitAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await attendancesApi.create({
        employee_id: Number(attForm.employee_id),
        date: attForm.date,
        status: attForm.status,
        check_in: attForm.check_in || null,
        check_out: attForm.check_out || null,
        notes: attForm.notes || null,
      });
      notify('Attendance logged.');
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to log attendance.', 'error');
    }
  };

  const submitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await leavesApi.create({
        employee_id: Number(leaveForm.employee_id),
        leave_type: leaveForm.leave_type,
        start_date: leaveForm.start_date,
        end_date: leaveForm.end_date,
        reason: leaveForm.reason || null,
      });
      notify('Leave request submitted.');
      setLeaveForm((prev) => ({ ...prev, reason: '' }));
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to submit leave request.', 'error');
    }
  };

  const reviewLeave = async (id: number, status: 'Approved' | 'Rejected') => {
    try {
      await leavesApi.update(id, { status });
      notify(`Leave ${status.toLowerCase()}.`);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update leave.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Attendance & Leave</h1>
          <p className="mt-1 text-sm text-slate-500">Monitor daily check-ins, work shifts, and employee leave approvals.</p>
        </div>
        <div className="flex rounded-lg border border-slate-200 bg-white p-1">
          <button type="button" onClick={() => setTab('attendance')} className={`rounded-md px-3.5 py-1.5 text-sm font-medium ${tab === 'attendance' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}>
            Daily Attendance
          </button>
          <button type="button" onClick={() => setTab('leaves')} className={`rounded-md px-3.5 py-1.5 text-sm font-medium ${tab === 'leaves' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}>
            Leave Requests ({leaves.filter((l) => l.status === 'Pending').length})
          </button>
        </div>
      </div>

      {tab === 'attendance' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <form onSubmit={submitAttendance} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-bold text-slate-900">Log Daily Attendance</h2>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Employee *</label>
              <select required value={attForm.employee_id} onChange={(e) => setAttForm({ ...attForm, employee_id: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                {employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Date *</label>
                <input type="date" required value={attForm.date} onChange={(e) => setAttForm({ ...attForm, date: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Status</label>
                <select value={attForm.status} onChange={(e) => setAttForm({ ...attForm, status: e.target.value as AttendanceRecord['status'] })} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                  <option value="Present">Present</option>
                  <option value="Half Day">Half Day</option>
                  <option value="Absent">Absent</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Check In</label>
                <input type="time" value={attForm.check_in} onChange={(e) => setAttForm({ ...attForm, check_in: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Check Out</label>
                <input type="time" value={attForm.check_out} onChange={(e) => setAttForm({ ...attForm, check_out: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
            </div>
            <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
              <Plus size={16} />
              <span>Save Attendance</span>
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white lg:col-span-2">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Employee</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Shift</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Loading attendance...</td></tr>
                  ) : attendances.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No attendance logs yet.</td></tr>
                  ) : (
                    attendances.map((a) => (
                      <tr key={a.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-semibold text-slate-900">{empName(a.employee_id)}</td>
                        <td className="px-4 py-3 tabular-nums text-slate-600">{a.date}</td>
                        <td className="px-4 py-3 tabular-nums text-slate-600">{a.check_in || '—'} – {a.check_out || '—'}</td>
                        <td className="px-4 py-3">
                          <span className={`text-xs font-semibold ${a.status === 'Present' ? 'text-emerald-700' : a.status === 'Absent' ? 'text-red-600' : 'text-amber-600'}`}>{a.status}</span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button type="button" onClick={() => void attendancesApi.remove(a.id).then(loadData)} className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600">
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <form onSubmit={submitLeave} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-bold text-slate-900">Submit Leave Request</h2>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Employee *</label>
              <select required value={leaveForm.employee_id} onChange={(e) => setLeaveForm({ ...leaveForm, employee_id: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                {employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Leave Type</label>
              <select value={leaveForm.leave_type} onChange={(e) => setLeaveForm({ ...leaveForm, leave_type: e.target.value })} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                <option value="Paid Leave">Paid Leave</option>
                <option value="Sick Leave">Sick Leave</option>
                <option value="Casual Leave">Casual Leave</option>
                <option value="Unpaid Leave">Unpaid Leave</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Start Date *</label>
                <input type="date" required value={leaveForm.start_date} onChange={(e) => setLeaveForm({ ...leaveForm, start_date: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">End Date *</label>
                <input type="date" required value={leaveForm.end_date} onChange={(e) => setLeaveForm({ ...leaveForm, end_date: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Reason</label>
              <textarea rows={2} value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <button type="submit" className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
              Submit Request
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white lg:col-span-2">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Employee</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Dates</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leaves.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No leave requests found.</td></tr>
                  ) : (
                    leaves.map((l) => (
                      <tr key={l.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          <div>{empName(l.employee_id)}</div>
                          {l.reason && <div className="text-xs font-normal text-slate-400">{l.reason}</div>}
                        </td>
                        <td className="px-4 py-3 text-slate-700">{l.leave_type}</td>
                        <td className="px-4 py-3 text-xs tabular-nums text-slate-600">{l.start_date} → {l.end_date}</td>
                        <td className="px-4 py-3">
                          <span className={`text-xs font-semibold ${l.status === 'Approved' ? 'text-emerald-700' : l.status === 'Rejected' ? 'text-red-600' : 'text-amber-600'}`}>{l.status}</span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-1">
                            {l.status === 'Pending' && (
                              <>
                                <button type="button" onClick={() => void reviewLeave(l.id, 'Approved')} title="Approve" className="rounded-md p-1.5 text-emerald-600 hover:bg-emerald-50"><Check size={15} /></button>
                                <button type="button" onClick={() => void reviewLeave(l.id, 'Rejected')} title="Reject" className="rounded-md p-1.5 text-red-600 hover:bg-red-50"><XIcon size={15} /></button>
                              </>
                            )}
                            <button type="button" onClick={() => void leavesApi.remove(l.id).then(loadData)} className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={15} /></button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
