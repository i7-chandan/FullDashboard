import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Edit2,
  Flag,
  LayoutTemplate,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  clientsApi,
  employeesApi,
  milestonesApi,
  projectsApi,
  projectTemplatesApi,
} from '../services/api';
import { useToast } from '../components/Toast';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { TemplateEditorModal, UseTemplateModal } from '../components/ProjectTemplateModals';
import type { Client, Employee, Project, ProjectMilestone, ProjectTemplate } from '../types/erp';

const PROJECT_STATUSES: Project['status'][] = ['Planning', 'In Progress', 'On Hold', 'Completed'];
const MILESTONE_STATUSES: ProjectMilestone['status'][] = ['Pending', 'In Progress', 'Completed'];

export const Projects: React.FC = () => {
  const { notify } = useToast();
  const [activeTab, setActiveTab] = useState<'projects' | 'templates'>('projects');
  const [projects, setProjects] = useState<Project[]>([]);
  const [templates, setTemplates] = useState<ProjectTemplate[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);

  const [useTemplateTarget, setUseTemplateTarget] = useState<ProjectTemplate | null>(null);
  const [editingTemplate, setEditingTemplate] = useState<ProjectTemplate | null>(null);
  const [showTemplateEditor, setShowTemplateEditor] = useState(false);
  const [deleteTemplateTarget, setDeleteTemplateTarget] = useState<ProjectTemplate | null>(null);
  const [expandedTemplateId, setExpandedTemplateId] = useState<number | null>(null);
  const [submittingTemplate, setSubmittingTemplate] = useState(false);

  const [expandedProjectId, setExpandedProjectId] = useState<number | null>(null);
  const [projectMilestones, setProjectMilestones] = useState<Record<number, ProjectMilestone[]>>({});
  const [loadingMilestonesId, setLoadingMilestonesId] = useState<number | null>(null);
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newMilestoneDate, setNewMilestoneDate] = useState('');

  const [form, setForm] = useState({
    name: '',
    client_id: '' as string,
    client: '',
    description: '',
    start_date: new Date().toISOString().slice(0, 10),
    deadline: '',
    progress: 0,
    status: 'Planning' as Project['status'],
    budget: 0,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, tRes, cRes, eRes] = await Promise.all([
        projectsApi.list(),
        projectTemplatesApi.list().catch(() => ({ templates: [] })),
        clientsApi.list().catch(() => ({ clients: [] })),
        employeesApi.list().catch(() => ({ employees: [] })),
      ]);
      setProjects(pRes.projects);
      setTemplates(tRes.templates);
      setClients(cRes.clients);
      setEmployees(eRes.employees);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load projects.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const loadMilestones = useCallback(
    async (projectId: number) => {
      setLoadingMilestonesId(projectId);
      try {
        const res = await milestonesApi.list(projectId);
        setProjectMilestones((prev) => ({ ...prev, [projectId]: res.milestones }));
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Failed to load milestones.', 'error');
      } finally {
        setLoadingMilestonesId(null);
      }
    },
    [notify]
  );

  const toggleProjectExpand = (projectId: number) => {
    if (expandedProjectId === projectId) {
      setExpandedProjectId(null);
      return;
    }
    setExpandedProjectId(projectId);
    setNewMilestoneTitle('');
    setNewMilestoneDate('');
    void loadMilestones(projectId);
  };

  const syncProjectMilestoneCount = (projectId: number, list: ProjectMilestone[]) => {
    const completed = list.filter((m) => m.status === 'Completed').length;
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? { ...p, milestones_count: list.length, milestones_completed_count: completed }
          : p
      )
    );
  };

  const handleAddMilestone = async (e: React.FormEvent, projectId: number) => {
    e.preventDefault();
    if (!newMilestoneTitle.trim()) return;
    try {
      const res = await milestonesApi.create(projectId, {
        title: newMilestoneTitle.trim(),
        due_date: newMilestoneDate || null,
        status: 'Pending',
      });
      const updated = [...(projectMilestones[projectId] || []), res.milestone];
      setProjectMilestones((prev) => ({ ...prev, [projectId]: updated }));
      syncProjectMilestoneCount(projectId, updated);
      setNewMilestoneTitle('');
      setNewMilestoneDate('');
      notify('Milestone added.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to add milestone.', 'error');
    }
  };

  const handleMilestoneStatus = async (projectId: number, milestone: ProjectMilestone, status: ProjectMilestone['status']) => {
    try {
      const res = await milestonesApi.update(milestone.id, { status });
      const updated = (projectMilestones[projectId] || []).map((m) =>
        m.id === milestone.id ? res.milestone : m
      );
      setProjectMilestones((prev) => ({ ...prev, [projectId]: updated }));
      syncProjectMilestoneCount(projectId, updated);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update milestone.', 'error');
    }
  };

  const handleDeleteMilestone = async (projectId: number, milestoneId: number) => {
    try {
      await milestonesApi.remove(milestoneId);
      const updated = (projectMilestones[projectId] || []).filter((m) => m.id !== milestoneId);
      setProjectMilestones((prev) => ({ ...prev, [projectId]: updated }));
      syncProjectMilestoneCount(projectId, updated);
      notify('Milestone deleted.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete milestone.', 'error');
    }
  };

  const openCreate = () => {
    setEditing(null);
    const firstClient = clients[0];
    setForm({
      name: '',
      client_id: firstClient ? String(firstClient.id) : '',
      client: firstClient?.company || '',
      description: '',
      start_date: new Date().toISOString().slice(0, 10),
      deadline: '',
      progress: 0,
      status: 'Planning',
      budget: 2500,
    });
    setShowModal(true);
  };

  const openEdit = (p: Project) => {
    setEditing(p);
    setForm({
      name: p.name,
      client_id: p.client_id ? String(p.client_id) : '',
      client: p.client,
      description: p.description || '',
      start_date: p.start_date || '',
      deadline: p.deadline || '',
      progress: Number(p.progress || 0),
      status: p.status,
      budget: Number(p.budget || 0),
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        name: form.name.trim(),
        client_id: form.client_id ? Number(form.client_id) : null,
        client: form.client.trim(),
        description: form.description.trim() || null,
        start_date: form.start_date || null,
        deadline: form.deadline || null,
        progress: Number(form.progress),
        status: form.status,
        budget: Number(form.budget),
      };
      if (editing) {
        await projectsApi.update(editing.id, payload);
        notify('Project updated.');
      } else {
        await projectsApi.create(payload);
        notify('Project created.');
      }
      setShowModal(false);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save project.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await projectsApi.remove(deleteTarget.id);
      notify('Project deleted.');
      if (expandedProjectId === deleteTarget.id) setExpandedProjectId(null);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete project.', 'error');
    }
  };

  const handleInstantiateTemplate = async (payload: Parameters<typeof projectTemplatesApi.instantiate>[1]) => {
    if (!useTemplateTarget) return;
    setSubmittingTemplate(true);
    try {
      const res = await projectTemplatesApi.instantiate(useTemplateTarget.id, payload);
      notify(
        `Created "${res.project.name}" with ${res.milestones.length} milestones and ${res.tasks.length} tasks.`
      );
      setUseTemplateTarget(null);
      setActiveTab('projects');
      await loadData();
      setExpandedProjectId(res.project.id);
      setProjectMilestones((prev) => ({ ...prev, [res.project.id]: res.milestones }));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to bootstrap project.', 'error');
    } finally {
      setSubmittingTemplate(false);
    }
  };

  const handleSaveTemplate = async (payload: Omit<ProjectTemplate, 'id' | 'is_system' | 'created_at'>) => {
    setSubmittingTemplate(true);
    try {
      if (editingTemplate) {
        await projectTemplatesApi.update(editingTemplate.id, payload);
        notify('Project template updated.');
      } else {
        await projectTemplatesApi.create(payload);
        notify('Project template created.');
      }
      setShowTemplateEditor(false);
      setEditingTemplate(null);
      const tRes = await projectTemplatesApi.list();
      setTemplates(tRes.templates);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save project template.', 'error');
    } finally {
      setSubmittingTemplate(false);
    }
  };

  const handleDeleteTemplate = async () => {
    if (!deleteTemplateTarget) return;
    try {
      await projectTemplatesApi.remove(deleteTemplateTarget.id);
      notify('Project template deleted.');
      setDeleteTemplateTarget(null);
      const tRes = await projectTemplatesApi.list();
      setTemplates(tRes.templates);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete template.', 'error');
    }
  };

  const filtered = projects.filter((p) => {
    const q = search.toLowerCase();
    const matchesSearch = !q || p.name.toLowerCase().includes(q) || p.client.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(templates.map((t) => t.category)))],
    [templates]
  );

  const filteredTemplates = useMemo(
    () => templates.filter((t) => categoryFilter === 'All' || t.category === categoryFilter),
    [templates, categoryFilter]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Projects</h1>
          <p className="mt-1 text-sm text-slate-500">
            Track delivery timelines, milestones, or bootstrap new engagements from reusable templates.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === 'projects' ? (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('templates')}
                className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <LayoutTemplate size={15} />
                <span>Use Template</span>
              </button>
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <Plus size={16} />
                <span>New Project</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setEditingTemplate(null);
                setShowTemplateEditor(true);
              }}
              className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Plus size={16} />
              <span>New Template</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-6 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('projects')}
          className={`border-b-2 pb-2.5 text-sm font-semibold transition ${
            activeTab === 'projects'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          Active Projects <span className="ml-1 font-mono-num text-xs">({projects.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('templates')}
          className={`border-b-2 pb-2.5 text-sm font-semibold transition ${
            activeTab === 'templates'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          Project Templates <span className="ml-1 font-mono-num text-xs">({templates.length})</span>
        </button>
      </div>

      {activeTab === 'projects' ? (
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
            <div className="relative min-w-[240px] flex-1 max-w-md">
              <Search size={16} className="absolute top-3 left-3 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search project or client..."
                className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm outline-none focus:border-blue-600"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-600"
            >
              <option value="All">All Statuses</option>
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-9 px-3 py-3" />
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Timeline</th>
                  <th className="px-4 py-3">Milestones</th>
                  <th className="px-4 py-3">Budget</th>
                  <th className="px-4 py-3">Progress</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                      Loading projects...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                      No projects found. Create a blank project or bootstrap one from a template.
                    </td>
                  </tr>
                ) : (
                  filtered.map((p) => {
                    const isExpanded = expandedProjectId === p.id;
                    const msList = projectMilestones[p.id] || [];
                    const totalMs = Number(p.milestones_count ?? msList.length ?? 0);
                    const doneMs = Number(p.milestones_completed_count ?? 0);

                    return (
                      <React.Fragment key={p.id}>
                        <tr className="hover:bg-slate-50/70">
                          <td className="px-3 py-3.5">
                            <button
                              type="button"
                              onClick={() => toggleProjectExpand(p.id)}
                              title="Toggle milestones"
                              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                              {isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                            </button>
                          </td>
                          <td className="px-4 py-3.5">
                            <button
                              type="button"
                              onClick={() => toggleProjectExpand(p.id)}
                              className="text-left font-semibold text-slate-900 hover:text-blue-600"
                            >
                              {p.name}
                            </button>
                            {p.description && (
                              <div className="line-clamp-1 text-xs text-slate-400">{p.description}</div>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-slate-700">{p.client}</td>
                          <td className="px-4 py-3.5 text-xs tabular-nums text-slate-500">
                            {p.start_date || '—'} → {p.deadline || '—'}
                          </td>
                          <td className="px-4 py-3.5">
                            <button
                              type="button"
                              onClick={() => toggleProjectExpand(p.id)}
                              className="inline-flex items-center gap-1.5 text-xs font-mono-num text-slate-600 hover:text-blue-600"
                            >
                              <Flag size={12} className="text-slate-400" />
                              <span>{totalMs > 0 ? `${doneMs}/${totalMs}` : 'Add'}</span>
                            </button>
                          </td>
                          <td className="px-4 py-3.5 font-mono-num font-semibold text-slate-900">
                            ${Number(p.budget || 0).toLocaleString()}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2">
                              <progress
                                value={p.progress}
                                max={100}
                                className="h-1.5 w-20 overflow-hidden rounded-full [&::-webkit-progress-bar]:bg-slate-100 [&::-webkit-progress-value]:bg-blue-600 [&::-moz-progress-bar]:bg-blue-600"
                              />
                              <span className="text-xs font-medium tabular-nums text-slate-600">
                                {p.progress}%
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`text-xs font-semibold ${
                                p.status === 'Completed'
                                  ? 'text-emerald-700'
                                  : p.status === 'On Hold'
                                    ? 'text-amber-700'
                                    : 'text-blue-600'
                              }`}
                            >
                              {p.status}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="inline-flex gap-1">
                              <button
                                type="button"
                                onClick={() => openEdit(p)}
                                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                              >
                                <Edit2 size={15} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(p)}
                                className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="bg-slate-50/70">
                            <td colSpan={9} className="px-8 py-4">
                              <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                                    Project Milestones
                                  </h4>
                                  <span className="text-xs tabular-nums text-slate-500">
                                    {doneMs} of {totalMs} completed
                                  </span>
                                </div>

                                {loadingMilestonesId === p.id ? (
                                  <p className="text-xs text-slate-500">Loading milestones...</p>
                                ) : msList.length === 0 ? (
                                  <p className="text-xs text-slate-500">
                                    No milestones tracked for this project yet.
                                  </p>
                                ) : (
                                  <div className="divide-y divide-slate-200/80 rounded-lg border border-slate-200 bg-white">
                                    {msList.map((ms) => (
                                      <div
                                        key={ms.id}
                                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs"
                                      >
                                        <div className="min-w-0 flex-1">
                                          <p
                                            className={`font-semibold ${
                                              ms.status === 'Completed'
                                                ? 'text-slate-400 line-through'
                                                : 'text-slate-900'
                                            }`}
                                          >
                                            {ms.title}
                                          </p>
                                          {ms.description && (
                                            <p className="text-slate-500">{ms.description}</p>
                                          )}
                                        </div>
                                        <div className="flex items-center gap-3">
                                          <span className="tabular-nums text-slate-500">
                                            Due {ms.due_date || 'TBD'}
                                          </span>
                                          <select
                                            value={ms.status}
                                            onChange={(e) =>
                                              void handleMilestoneStatus(
                                                p.id,
                                                ms,
                                                e.target.value as ProjectMilestone['status']
                                              )
                                            }
                                            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 outline-none focus:border-blue-600"
                                          >
                                            {MILESTONE_STATUSES.map((s) => (
                                              <option key={s} value={s}>
                                                {s}
                                              </option>
                                            ))}
                                          </select>
                                          <button
                                            type="button"
                                            onClick={() => void handleDeleteMilestone(p.id, ms.id)}
                                            className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                          >
                                            <Trash2 size={13} />
                                          </button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                <form
                                  onSubmit={(e) => void handleAddMilestone(e, p.id)}
                                  className="flex flex-wrap items-center gap-2"
                                >
                                  <input
                                    type="text"
                                    required
                                    value={newMilestoneTitle}
                                    onChange={(e) => setNewMilestoneTitle(e.target.value)}
                                    placeholder="Add a milestone..."
                                    className="min-w-[220px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-blue-600"
                                  />
                                  <input
                                    type="date"
                                    value={newMilestoneDate}
                                    onChange={(e) => setNewMilestoneDate(e.target.value)}
                                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs tabular-nums outline-none focus:border-blue-600"
                                  />
                                  <button
                                    type="submit"
                                    className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                                  >
                                    <Plus size={13} /> Add Milestone
                                  </button>
                                </form>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  categoryFilter === cat
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {filteredTemplates.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No project templates in this category yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {filteredTemplates.map((tpl) => {
                const expanded = expandedTemplateId === tpl.id;
                return (
                  <div
                    key={tpl.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                            {tpl.category}{tpl.is_system ? ' · Built-in' : ' · Custom'}
                          </p>
                          <h3 className="mt-0.5 text-base font-bold text-slate-900">{tpl.name}</h3>
                        </div>
                        <span className="shrink-0 font-mono-num text-sm font-bold text-slate-900">
                          ${Number(tpl.default_budget || 0).toLocaleString()}
                        </span>
                      </div>

                      {tpl.description && (
                        <p className="mt-2 text-sm text-slate-600">{tpl.description}</p>
                      )}

                      <p className="mt-3 text-xs tabular-nums text-slate-500">
                        {tpl.estimated_days} days · {tpl.milestones.length} milestones · {tpl.tasks.length} tasks
                      </p>

                      {expanded && (
                        <div className="mt-4 space-y-3 border-t border-slate-100 pt-3 text-xs">
                          <div>
                            <p className="mb-1 font-bold uppercase tracking-wider text-slate-500">
                              Milestones
                            </p>
                            <ul className="space-y-1 text-slate-700">
                              {tpl.milestones.map((m, i) => (
                                <li key={i} className="flex justify-between gap-2">
                                  <span>{m.title}</span>
                                  <span className="shrink-0 font-mono-num text-slate-400">
                                    Day {m.day_offset}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <p className="mb-1 font-bold uppercase tracking-wider text-slate-500">
                              Task Checklist
                            </p>
                            <ul className="space-y-1 text-slate-700">
                              {tpl.tasks.map((t, i) => (
                                <li key={i} className="flex justify-between gap-2">
                                  <span>{t.title}</span>
                                  <span className="shrink-0 font-mono-num text-slate-400">
                                    {t.priority} · D{t.day_offset}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
                      <button
                        type="button"
                        onClick={() => setExpandedTemplateId(expanded ? null : tpl.id)}
                        className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                      >
                        {expanded ? 'Hide details' : 'Preview blueprint'}
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTemplate(tpl);
                            setShowTemplateEditor(true);
                          }}
                          title="Edit template"
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                        >
                          <Edit2 size={14} />
                        </button>
                        {!tpl.is_system && (
                          <button
                            type="button"
                            onClick={() => setDeleteTemplateTarget(tpl)}
                            title="Delete template"
                            className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setUseTemplateTarget(tpl)}
                          className="ml-1 whitespace-nowrap shrink-0 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                        >
                          Use Template
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editing ? 'Edit Project' : 'New Project'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Project Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Client *</label>
                  {clients.length > 0 ? (
                    <select
                      value={form.client_id}
                      onChange={(e) => {
                        const c = clients.find((x) => String(x.id) === e.target.value);
                        setForm({ ...form, client_id: e.target.value, client: c?.company || form.client });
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
                      value={form.client}
                      onChange={(e) => setForm({ ...form, client: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600"
                    />
                  )}
                </div>
                {!form.client_id && clients.length > 0 && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Client Name *</label>
                    <input
                      required
                      value={form.client}
                      onChange={(e) => setForm({ ...form, client: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600"
                    />
                  </div>
                )}
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as Project['status'] })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600"
                  >
                    {PROJECT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Start Date</label>
                  <input
                    type="date"
                    value={form.start_date}
                    onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Deadline</label>
                  <input
                    type="date"
                    value={form.deadline}
                    onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Budget ($)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.budget}
                    onChange={(e) => setForm({ ...form, budget: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Progress ({form.progress}%)
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={form.progress}
                    onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })}
                    className="mt-2 w-full"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Description</label>
                  <textarea
                    rows={2}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Save Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {useTemplateTarget && (
        <UseTemplateModal
          template={useTemplateTarget}
          clients={clients}
          employees={employees}
          submitting={submittingTemplate}
          onClose={() => setUseTemplateTarget(null)}
          onConfirm={(payload) => void handleInstantiateTemplate(payload)}
        />
      )}

      {showTemplateEditor && (
        <TemplateEditorModal
          initial={editingTemplate}
          submitting={submittingTemplate}
          onClose={() => {
            setShowTemplateEditor(false);
            setEditingTemplate(null);
          }}
          onSave={(payload) => void handleSaveTemplate(payload)}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Project"
        message={`Delete project "${deleteTarget?.name}" and its milestones?`}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTemplateTarget)}
        title="Delete Project Template"
        message={`Delete custom template "${deleteTemplateTarget?.name}"?`}
        onConfirm={() => void handleDeleteTemplate()}
        onCancel={() => setDeleteTemplateTarget(null)}
      />
    </div>
  );
};
