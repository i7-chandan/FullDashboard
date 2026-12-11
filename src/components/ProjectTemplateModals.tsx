import React, { useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type {
  Client,
  Employee,
  Project,
  ProjectTemplate,
  ProjectTemplateMilestone,
  ProjectTemplateTask,
} from '../types/erp';

const PROJECT_STATUSES: Project['status'][] = ['Planning', 'In Progress', 'On Hold', 'Completed'];
const TASK_PRIORITIES: ProjectTemplateTask['priority'][] = ['Low', 'Medium', 'High', 'Urgent'];
const TEMPLATE_CATEGORIES = ['Operations', 'Executive', 'Finance', 'Marketing', 'Engineering', 'General'];

export function offsetIsoDate(startIso: string, offsetDays: number): string {
  const safeOffset = Math.max(0, Math.min(730, Math.floor(Number(offsetDays) || 0)));
  const d = new Date(`${(startIso || new Date().toISOString().slice(0, 10)).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return '—';
  d.setUTCDate(d.getUTCDate() + safeOffset);
  return d.toISOString().slice(0, 10);
}

interface UseTemplateModalProps {
  template: ProjectTemplate;
  clients: Client[];
  employees: Employee[];
  submitting: boolean;
  onClose: () => void;
  onConfirm: (payload: {
    name: string;
    client_id: number | null;
    client: string;
    description: string | null;
    start_date: string;
    deadline: string | null;
    budget: number;
    status: Project['status'];
    assigned_to: string | null;
    milestone_indices: number[];
    task_indices: number[];
  }) => void;
}

export const UseTemplateModal: React.FC<UseTemplateModalProps> = ({
  template,
  clients,
  employees,
  submitting,
  onClose,
  onConfirm,
}) => {
  const firstClient = clients[0];
  const today = new Date().toISOString().slice(0, 10);

  const [name, setName] = useState(
    firstClient ? `${firstClient.company} — ${template.name}` : template.name
  );
  const [clientId, setClientId] = useState(firstClient ? String(firstClient.id) : '');
  const [clientName, setClientName] = useState(firstClient?.company || '');
  const [startDate, setStartDate] = useState(today);
  const [customDeadline, setCustomDeadline] = useState('');
  const [budget, setBudget] = useState(template.default_budget);
  const [status, setStatus] = useState<Project['status']>('Planning');
  const [assignedTo, setAssignedTo] = useState('');
  const [description, setDescription] = useState(template.description || '');
  const [selectedMilestones, setSelectedMilestones] = useState<number[]>(
    template.milestones.map((_, idx) => idx)
  );
  const [selectedTasks, setSelectedTasks] = useState<number[]>(
    template.tasks.map((_, idx) => idx)
  );

  const computedDeadline = useMemo(
    () => customDeadline || offsetIsoDate(startDate, template.estimated_days),
    [customDeadline, startDate, template.estimated_days]
  );

  const toggleIndex = (list: number[], setList: (next: number[]) => void, idx: number) => {
    setList(list.includes(idx) ? list.filter((x) => x !== idx) : [...list, idx].sort((a, b) => a - b));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm({
      name: name.trim(),
      client_id: clientId ? Number(clientId) : null,
      client: clientName.trim(),
      description: description.trim() || null,
      start_date: startDate,
      deadline: computedDeadline !== '—' ? computedDeadline : null,
      budget: Number(budget || 0),
      status,
      assigned_to: assignedTo.trim() || null,
      milestone_indices: selectedMilestones,
      task_indices: selectedTasks,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Bootstrap Project from Template</h3>
            <p className="text-xs text-slate-500">
              {template.name} · {template.category} · {template.estimated_days}-day blueprint
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600">Project Name *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Client *</label>
              {clients.length > 0 ? (
                <select
                  value={clientId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    const found = clients.find((c) => String(c.id) === nextId);
                    setClientId(nextId);
                    if (found) {
                      setClientName(found.company);
                      setName(`${found.company} — ${template.name}`);
                    }
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600"
                >
                  <option value="">Custom Client</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.company}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600"
                />
              )}
            </div>

            {!clientId && clients.length > 0 && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Client Name *</label>
                <input
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Default Task Assignee</label>
              {employees.length > 0 ? (
                <select
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600"
                >
                  <option value="">Unassigned</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.name}>
                      {emp.name} — {emp.role}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  placeholder="Optional assignee name"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600"
                />
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Start Date *</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Target Deadline (default {offsetIsoDate(startDate, template.estimated_days)})
              </label>
              <input
                type="date"
                value={customDeadline}
                onChange={(e) => setCustomDeadline(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Budget ($)</label>
              <input
                type="number"
                min="0"
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono-num outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Initial Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as Project['status'])}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600"
              >
                {PROJECT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600">Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4">
            <div className="mb-2 flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Milestones ({selectedMilestones.length} / {template.milestones.length})
              </h4>
              <button
                type="button"
                onClick={() =>
                  setSelectedMilestones(
                    selectedMilestones.length === template.milestones.length
                      ? []
                      : template.milestones.map((_, i) => i)
                  )
                }
                className="text-xs font-medium text-blue-600 hover:underline"
              >
                {selectedMilestones.length === template.milestones.length ? 'Deselect all' : 'Select all'}
              </button>
            </div>
            <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {template.milestones.length === 0 ? (
                <p className="px-3 py-2.5 text-xs text-slate-400">No milestones in this template.</p>
              ) : (
                template.milestones.map((ms, idx) => (
                  <label key={`${ms.title}-${idx}`} className="flex items-start justify-between gap-3 px-3 py-2.5 text-sm cursor-pointer hover:bg-slate-50">
                    <div className="flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={selectedMilestones.includes(idx)}
                        onChange={() => toggleIndex(selectedMilestones, setSelectedMilestones, idx)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600"
                      />
                      <div>
                        <p className="font-medium text-slate-900">{ms.title}</p>
                        {ms.description && <p className="text-xs text-slate-500">{ms.description}</p>}
                      </div>
                    </div>
                    <span className="shrink-0 text-xs tabular-nums text-slate-500">
                      Day {ms.day_offset} · {offsetIsoDate(startDate, ms.day_offset)}
                    </span>
                  </label>
                ))
              )}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Predefined Tasks ({selectedTasks.length} / {template.tasks.length})
              </h4>
              <button
                type="button"
                onClick={() =>
                  setSelectedTasks(
                    selectedTasks.length === template.tasks.length ? [] : template.tasks.map((_, i) => i)
                  )
                }
                className="text-xs font-medium text-blue-600 hover:underline"
              >
                {selectedTasks.length === template.tasks.length ? 'Deselect all' : 'Select all'}
              </button>
            </div>
            <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {template.tasks.length === 0 ? (
                <p className="px-3 py-2.5 text-xs text-slate-400">No tasks in this template.</p>
              ) : (
                template.tasks.map((t, idx) => (
                  <label key={`${t.title}-${idx}`} className="flex items-start justify-between gap-3 px-3 py-2 text-xs cursor-pointer hover:bg-slate-50">
                    <div className="flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={selectedTasks.includes(idx)}
                        onChange={() => toggleIndex(selectedTasks, setSelectedTasks, idx)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600"
                      />
                      <div>
                        <p className="font-medium text-slate-900 text-sm">{t.title}</p>
                        <p className="text-slate-500">
                          {t.priority} priority{t.milestone_title ? ` · ${t.milestone_title}` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 tabular-nums text-slate-500">
                      {offsetIsoDate(startDate, t.day_offset)}
                    </span>
                  </label>
                ))
              )}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            <span className="text-xs text-slate-500 tabular-nums">
              Creates 1 project · {selectedMilestones.length} milestones · {selectedTasks.length} tasks
            </span>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {submitting ? 'Creating...' : 'Create Project'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

interface TemplateEditorModalProps {
  initial: ProjectTemplate | null;
  submitting: boolean;
  onClose: () => void;
  onSave: (payload: Omit<ProjectTemplate, 'id' | 'is_system' | 'created_at'>) => void;
}

export const TemplateEditorModal: React.FC<TemplateEditorModalProps> = ({
  initial,
  submitting,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(initial?.name || '');
  const [category, setCategory] = useState(initial?.category || 'Operations');
  const [estimatedDays, setEstimatedDays] = useState(initial?.estimated_days || 14);
  const [defaultBudget, setDefaultBudget] = useState(initial?.default_budget || 1500);
  const [description, setDescription] = useState(initial?.description || '');
  const [milestones, setMilestones] = useState<ProjectTemplateMilestone[]>(
    initial?.milestones?.length
      ? initial.milestones.map((m) => ({ ...m }))
      : [{ title: 'Kickoff & Alignment', day_offset: 3, description: '' }]
  );
  const [tasks, setTasks] = useState<ProjectTemplateTask[]>(
    initial?.tasks?.length
      ? initial.tasks.map((t) => ({ ...t }))
      : [{ title: 'Confirm scope and stakeholder access', priority: 'High', day_offset: 2, milestone_title: '' }]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      name: name.trim(),
      category: category.trim() || 'Operations',
      description: description.trim() || null,
      estimated_days: Math.max(1, Number(estimatedDays || 1)),
      default_budget: Math.max(0, Number(defaultBudget || 0)),
      milestones: milestones
        .filter((m) => m.title.trim())
        .map((m) => ({
          title: m.title.trim(),
          day_offset: Math.max(0, Number(m.day_offset || 0)),
          description: m.description?.trim() || null,
        })),
      tasks: tasks
        .filter((t) => t.title.trim())
        .map((t) => ({
          title: t.title.trim(),
          priority: t.priority,
          day_offset: Math.max(0, Number(t.day_offset || 0)),
          milestone_title: t.milestone_title?.trim() || null,
          description: t.description?.trim() || null,
        })),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h3 className="text-lg font-bold text-slate-900">
            {initial ? 'Edit Project Template' : 'New Project Template'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600">Template Name *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Quarterly Tax Prep Workflow"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600"
              >
                {TEMPLATE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Duration (days)</label>
                <input
                  type="number"
                  min="1"
                  max="730"
                  required
                  value={estimatedDays}
                  onChange={(e) => setEstimatedDays(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono-num outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Budget ($)</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={defaultBudget}
                  onChange={(e) => setDefaultBudget(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono-num outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600">Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Summarize what this blueprint covers..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div className="space-y-2.5 border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">Milestones</h4>
              <button
                type="button"
                onClick={() =>
                  setMilestones((prev) => [...prev, { title: '', day_offset: estimatedDays, description: '' }])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
              >
                <Plus size={13} /> Add Milestone
              </button>
            </div>
            {milestones.map((ms, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2">
                <input
                  value={ms.title}
                  onChange={(e) =>
                    setMilestones((prev) => prev.map((item, i) => (i === idx ? { ...item, title: e.target.value } : item)))
                  }
                  placeholder="Milestone title"
                  className="col-span-8 rounded-lg border border-slate-200 px-3 py-1.5 text-sm outline-none focus:border-blue-600"
                />
                <input
                  type="number"
                  min="0"
                  max="730"
                  value={ms.day_offset}
                  onChange={(e) =>
                    setMilestones((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, day_offset: Number(e.target.value) } : item))
                    )
                  }
                  title="Days after start date"
                  placeholder="Day"
                  className="col-span-3 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-mono-num outline-none focus:border-blue-600"
                />
                <button
                  type="button"
                  onClick={() => setMilestones((prev) => prev.filter((_, i) => i !== idx))}
                  className="col-span-1 flex items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-2.5 border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">Predefined Tasks</h4>
              <button
                type="button"
                onClick={() =>
                  setTasks((prev) => [
                    ...prev,
                    { title: '', priority: 'Medium', day_offset: 7, milestone_title: '' },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
              >
                <Plus size={13} /> Add Task
              </button>
            </div>
            {tasks.map((t, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2">
                <input
                  value={t.title}
                  onChange={(e) =>
                    setTasks((prev) => prev.map((item, i) => (i === idx ? { ...item, title: e.target.value } : item)))
                  }
                  placeholder="Task title"
                  className="col-span-6 rounded-lg border border-slate-200 px-3 py-1.5 text-sm outline-none focus:border-blue-600"
                />
                <select
                  value={t.priority}
                  onChange={(e) =>
                    setTasks((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, priority: e.target.value as ProjectTemplateTask['priority'] } : item
                      )
                    )
                  }
                  className="col-span-3 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs outline-none focus:border-blue-600"
                >
                  {TASK_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="0"
                  max="730"
                  value={t.day_offset}
                  onChange={(e) =>
                    setTasks((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, day_offset: Number(e.target.value) } : item))
                    )
                  }
                  title="Days after start date"
                  placeholder="Day"
                  className="col-span-2 rounded-lg border border-slate-200 px-2 py-1.5 text-sm font-mono-num outline-none focus:border-blue-600"
                />
                <button
                  type="button"
                  onClick={() => setTasks((prev) => prev.filter((_, i) => i !== idx))}
                  className="col-span-1 flex items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? 'Saving...' : initial ? 'Save Changes' : 'Save Template'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
