import React, { useEffect, useState } from 'react';
import {
  Users, FolderKanban, CheckSquare, DollarSign, Clock, CalendarDays, AlertCircle, ArrowRight,
} from 'lucide-react';
import { dashboardApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { DashboardSummary } from '../types/erp';

interface DashboardProps {
  onNavigate: (page: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = () => {
    setLoading(true);
    setError(null);
    dashboardApi
      .summary()
      .then((res) => setSummary(res.summary))
      .catch((err) => {
        setSummary(null);
        setError(err instanceof Error ? err.message : 'Unable to load dashboard overview.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSummary();
  }, []);

  if (loading) {
    return <div className="p-8 text-sm text-slate-500">Loading workspace overview...</div>;
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-white p-6">
        <p className="text-sm font-semibold text-red-700">{error}</p>
        <button
          type="button"
          onClick={loadSummary}
          className="mt-3 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {user?.name || 'Administrator'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Live operational summary across clients, projects, team capacity, and revenue.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('clients')}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Manage Clients
          </button>
          <button
            type="button"
            onClick={() => onNavigate('invoices')}
            className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            New Invoice
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Clients</span>
            <Users size={18} className="text-blue-600" />
          </div>
          <p className="mt-3 text-3xl font-bold tabular-nums text-slate-900">{summary?.totalClients ?? 0}</p>
          <p className="mt-1 text-xs text-slate-500">Active & archived client accounts</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Active Projects</span>
            <FolderKanban size={18} className="text-indigo-600" />
          </div>
          <p className="mt-3 text-3xl font-bold tabular-nums text-slate-900">
            {summary?.activeProjects.length ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">Currently in progress</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Open Tasks</span>
            <CheckSquare size={18} className="text-amber-600" />
          </div>
          <p className="mt-3 text-3xl font-bold tabular-nums text-slate-900">
            {summary?.pendingTasksCount ?? 0}
          </p>
          <p className="mt-1 flex items-center gap-1 text-xs text-red-600">
            <AlertCircle size={12} />
            <span className="tabular-nums">{summary?.overdueTasksCount ?? 0} overdue</span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Monthly Collected</span>
            <DollarSign size={18} className="text-emerald-600" />
          </div>
          <p className="mt-3 text-3xl font-bold tabular-nums text-slate-900">
            ${(summary?.monthlyUSD ?? 0).toLocaleString()}
          </p>
          <p className="mt-1 text-xs tabular-nums text-slate-500">
            + ₹{(summary?.monthlyINR ?? 0).toLocaleString()} INR this month
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Active Projects</h2>
            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
            >
              View All <ArrowRight size={13} />
            </button>
          </div>
          {!summary || summary.activeProjects.length === 0 ? (
            <p className="py-6 text-sm text-slate-500">No projects currently in progress.</p>
          ) : (
            <div className="space-y-3">
              {summary.activeProjects.slice(0, 5).map((p) => (
                <div key={p.id} className="rounded-lg border border-slate-100 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{p.name}</p>
                      <p className="text-xs text-slate-500">
                        {p.client} · Due {p.deadline || 'TBD'}
                      </p>
                    </div>
                    <span className="text-xs font-bold tabular-nums text-blue-600">{p.progress}%</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full bg-blue-600" style={{ width: `${p.progress}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Time Capacity</h2>
              <Clock size={16} className="text-slate-400" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Logged Hours</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">
                  {(summary?.totalHours ?? 0).toFixed(1)}h
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Billable</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-emerald-700">
                  {(summary?.billableHours ?? 0).toFixed(1)}h
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Upcoming Schedule</h2>
              <button
                type="button"
                onClick={() => onNavigate('calendar')}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Calendar
              </button>
            </div>
            {!summary || summary.upcomingEvents.length === 0 ? (
              <p className="text-xs text-slate-500">No upcoming events scheduled.</p>
            ) : (
              <div className="space-y-2.5">
                {summary.upcomingEvents.map((ev) => (
                  <div key={ev.id} className="flex items-start gap-2.5 border-b border-slate-100 pb-2.5 last:border-0 last:pb-0">
                    <CalendarDays size={15} className="mt-0.5 shrink-0 text-blue-600" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">{ev.title}</p>
                      <p className="text-xs tabular-nums text-slate-500">
                        {ev.date} · {ev.time} – {ev.end_time}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Recent Clients</h2>
            <button
              type="button"
              onClick={() => onNavigate('clients')}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              All Clients
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {(summary?.recentClients || []).map((c) => (
              <div key={c.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{c.company}</p>
                  <p className="text-xs text-slate-500">{c.name} · {c.service}</p>
                </div>
                <span className="text-xs font-semibold text-emerald-700">{c.status}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Recent Tasks</h2>
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              All Tasks
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {(summary?.recentTasks || []).map((t) => (
              <div key={t.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{t.title}</p>
                  <p className="text-xs text-slate-500">{t.assigned_to || 'Unassigned'} · Due {t.due_date || '—'}</p>
                </div>
                <span className="text-xs font-semibold text-blue-600">{t.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
