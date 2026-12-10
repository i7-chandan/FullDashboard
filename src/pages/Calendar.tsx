import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, Calendar as CalendarIcon } from 'lucide-react';
import { calendarApi } from '../services/api';
import { useToast } from '../components/Toast';
import type { CalendarEvent } from '../types/erp';

const EVENT_TYPES: CalendarEvent['type'][] = ['Meeting', 'Appointment', 'Task Deadline', 'Employee Schedule', 'Other'];

export const Calendar: React.FC = () => {
  const { notify } = useToast();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    title: '',
    type: 'Meeting' as CalendarEvent['type'],
    date: new Date().toISOString().slice(0, 10),
    time: '10:00',
    end_time: '11:00',
    client: '',
    employee: '',
    notes: '',
  });

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await calendarApi.list();
      setEvents(res.events);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load calendar.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await calendarApi.create({
        title: form.title.trim(),
        type: form.type,
        date: form.date,
        time: form.time,
        end_time: form.end_time,
        client: form.client.trim() || null,
        employee: form.employee.trim() || null,
        notes: form.notes.trim() || null,
      });
      setForm((prev) => ({ ...prev, title: '', notes: '' }));
      notify('Event scheduled.');
      await loadEvents();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create event.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Calendar & Scheduling</h1>
        <p className="mt-1 text-sm text-slate-500">Coordinate client meetings, task deadlines, and virtual assistant shifts.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form onSubmit={handleSubmit} className="space-y-3.5 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-bold text-slate-900">Schedule Event</h2>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Title *</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Weekly client sync" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Type</label>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as CalendarEvent['type'] })} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
              {EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Date *</label>
              <input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full rounded-lg border border-slate-200 px-2 py-2 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Start</label>
              <input type="time" required value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} className="w-full rounded-lg border border-slate-200 px-2 py-2 text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">End</label>
              <input type="time" required value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} className="w-full rounded-lg border border-slate-200 px-2 py-2 text-xs" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input value={form.client} onChange={(e) => setForm({ ...form, client: e.target.value })} placeholder="Client (optional)" className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            <input value={form.employee} onChange={(e) => setForm({ ...form, employee: e.target.value })} placeholder="Assignee (optional)" className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          </div>
          <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Agenda or notes..." className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
            <Plus size={16} /> Add Event
          </button>
        </form>

        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
          <h2 className="mb-4 text-base font-bold text-slate-900">Scheduled Events ({events.length})</h2>
          {loading ? (
            <p className="text-sm text-slate-500">Loading schedule...</p>
          ) : events.length === 0 ? (
            <p className="text-sm text-slate-500">No events scheduled.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {events.map((ev) => (
                <div key={ev.id} className="flex items-start justify-between gap-4 py-3.5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                      <CalendarIcon size={17} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{ev.title}</p>
                      <p className="text-xs tabular-nums text-slate-500">
                        {ev.date} · {ev.time} – {ev.end_time} · <span className="font-semibold text-blue-600">{ev.type}</span>
                      </p>
                      {(ev.client || ev.employee || ev.notes) && (
                        <p className="mt-1 text-xs text-slate-500">
                          {[ev.client, ev.employee, ev.notes].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>
                  <button type="button" onClick={() => void calendarApi.remove(ev.id).then(loadEvents)} className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600">
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
