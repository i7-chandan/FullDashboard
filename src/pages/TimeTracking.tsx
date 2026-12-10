import React, { useCallback, useEffect, useState } from 'react';
import { Play, Square, Plus, Trash2, Download } from 'lucide-react';
import { clientsApi, employeesApi, exportCsv, projectsApi, timeEntriesApi } from '../services/api';
import { useToast } from '../components/Toast';
import type { Client, Employee, Project, TimeEntry } from '../types/erp';

export const TimeTracking: React.FC = () => {
  const { notify } = useToast();
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const [form, setForm] = useState({
    employee: '',
    client: '',
    project: '',
    date: new Date().toISOString().slice(0, 10),
    hours: '1.5',
    billable: true,
    notes: '',
  });

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, eRes, cRes, pRes] = await Promise.all([
        timeEntriesApi.list(),
        employeesApi.list().catch(() => ({ employees: [] })),
        clientsApi.list().catch(() => ({ clients: [] })),
        projectsApi.list().catch(() => ({ projects: [] })),
      ]);
      setEntries(tRes.time_entries);
      setEmployees(eRes.employees);
      setClients(cRes.clients);
      setProjects(pRes.projects);
      setForm((prev) => ({
        ...prev,
        employee: prev.employee || eRes.employees[0]?.name || 'Team Member',
        client: prev.client || cRes.clients[0]?.company || '',
        project: prev.project || pRes.projects[0]?.name || '',
      }));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load time entries.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleStopTimer = async () => {
    setTimerRunning(false);
    const hrs = Math.max(0.25, Number((elapsedSec / 3600).toFixed(2)));
    setElapsedSec(0);
    try {
      await timeEntriesApi.create({
        employee: form.employee || 'Team Member',
        client: form.client || null,
        project: form.project || null,
        date: new Date().toISOString().slice(0, 10),
        start_time: null,
        end_time: null,
        hours: hrs,
        billable: form.billable,
        notes: form.notes || 'Live timer session',
      });
      notify(`Logged ${hrs}h from timer.`);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to log timer session.', 'error');
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await timeEntriesApi.create({
        employee: form.employee.trim(),
        client: form.client.trim() || null,
        project: form.project.trim() || null,
        date: form.date,
        start_time: null,
        end_time: null,
        hours: Number(form.hours),
        billable: form.billable,
        notes: form.notes.trim() || null,
      });
      setForm((prev) => ({ ...prev, notes: '' }));
      notify('Time entry logged.');
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to log time.', 'error');
    }
  };

  const formatDuration = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
  };

  const totalHours = entries.reduce((s, e) => s + Number(e.hours || 0), 0);
  const billableHours = entries.filter((e) => e.billable).reduce((s, e) => s + Number(e.hours || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Time Tracking</h1>
          <p className="mt-1 text-sm text-slate-500">Live work timer and billable timesheet logs per client and project.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-2">
            <span className="font-mono-num text-base font-bold text-slate-900">{formatDuration(elapsedSec)}</span>
            {!timerRunning ? (
              <button type="button" onClick={() => setTimerRunning(true)} className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700">
                <Play size={12} /> Start
              </button>
            ) : (
              <button type="button" onClick={() => void handleStopTimer()} className="inline-flex items-center gap-1.5 rounded-md bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700">
                <Square size={12} /> Stop & Log
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() =>
              exportCsv(
                [['Employee', 'Client', 'Project', 'Date', 'Hours', 'Billable', 'Notes'],
                 ...entries.map((e) => [e.employee, e.client, e.project, e.date, e.hours, e.billable ? 'Yes' : 'No', e.notes])],
                'time-entries.csv'
              )
            }
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download size={15} /> Export CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Logged Hours</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">{totalHours.toFixed(2)}h</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Billable Hours</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-700">{billableHours.toFixed(2)}h</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Non-Billable Hours</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-600">{(totalHours - billableHours).toFixed(2)}h</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form onSubmit={handleManualSubmit} className="space-y-3.5 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-bold text-slate-900">Manual Time Entry</h2>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Employee *</label>
            <input required value={form.employee} onChange={(e) => setForm({ ...form, employee: e.target.value })} list="tt-employees" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            <datalist id="tt-employees">{employees.map((e) => <option key={e.id} value={e.name} />)}</datalist>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Client</label>
            <input value={form.client} onChange={(e) => setForm({ ...form, client: e.target.value })} list="tt-clients" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            <datalist id="tt-clients">{clients.map((c) => <option key={c.id} value={c.company} />)}</datalist>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Project</label>
            <input value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value })} list="tt-projects" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            <datalist id="tt-projects">{projects.map((p) => <option key={p.id} value={p.name} />)}</datalist>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Date *</label>
              <input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Hours *</label>
              <input type="number" step="0.25" min="0.25" max="24" required value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={form.billable} onChange={(e) => setForm({ ...form, billable: e.target.checked })} />
            <span>Billable to client</span>
          </label>
          <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Work summary..." className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
            <Plus size={16} /> Log Time
          </button>
        </form>

        <div className="rounded-xl border border-slate-200 bg-white lg:col-span-2">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Employee & Notes</th>
                  <th className="px-4 py-3">Client / Project</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Hours</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Loading timesheet...</td></tr>
                ) : entries.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No time logged yet.</td></tr>
                ) : (
                  entries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{entry.employee}</div>
                        <div className="text-xs text-slate-400">{entry.notes || '—'}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-slate-800">{entry.client || 'Internal'}</div>
                        <div className="text-xs text-slate-400">{entry.project || '—'}</div>
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-slate-500">{entry.date}</td>
                      <td className="px-4 py-3">
                        <span className="font-mono-num font-bold text-slate-900">{Number(entry.hours).toFixed(2)}h</span>
                        <div className={`text-[11px] font-medium ${entry.billable ? 'text-emerald-700' : 'text-slate-400'}`}>
                          {entry.billable ? 'Billable' : 'Non-billable'}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button type="button" onClick={() => void timeEntriesApi.remove(entry.id).then(loadData)} className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600">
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
    </div>
  );
};
