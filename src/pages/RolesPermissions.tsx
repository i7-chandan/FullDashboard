import React, { useCallback, useEffect, useState } from 'react';
import { Shield, Plus, Edit2, Trash2, Check, X } from 'lucide-react';
import { rolesApi } from '../services/api';
import { useToast } from '../components/Toast';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { Role } from '../types/erp';

const ALL_MODULES = [
  'Dashboard', 'Clients', 'Leads', 'Projects', 'Tasks',
  'Employees', 'Attendance', 'Performance', 'Employee Portal', 'Client Portal',
  'Time Tracking', 'Calendar', 'Invoices', 'Payments', 'Revenue Analytics',
  'Expenses', 'Profit & Loss', 'Payroll', 'Documents', 'Reports',
  'Roles & Permissions', 'Users', 'Notifications', 'Support Tickets', 'Communication',
  'Project Kanban', 'Goals & KPI', 'Salary Slip Generator', 'Settings',
];

export const RolesPermissions: React.FC = () => {
  const { notify } = useToast();
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Role | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Role | null>(null);
  const [form, setForm] = useState({ name: '', description: '', permissions: [] as string[] });

  const loadRoles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await rolesApi.list();
      setRoles(res.roles);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load roles.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadRoles();
  }, [loadRoles]);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', description: '', permissions: ['Dashboard'] });
    setShowModal(true);
  };

  const openEdit = (role: Role) => {
    setEditing(role);
    setForm({ name: role.name, description: role.description || '', permissions: [...role.permissions] });
    setShowModal(true);
  };

  const togglePermission = (mod: string) => {
    setForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(mod)
        ? prev.permissions.filter((p) => p !== mod)
        : [...prev.permissions, mod],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await rolesApi.update(editing.id, form);
        notify('Role permissions updated.');
      } else {
        await rolesApi.create(form);
        notify('Role created.');
      }
      setShowModal(false);
      await loadRoles();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save role.', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await rolesApi.remove(deleteTarget.id);
      notify('Role deleted.');
      setDeleteTarget(null);
      await loadRoles();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Cannot delete role.', 'error');
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Roles & Permissions</h1>
          <p className="mt-1 text-sm text-slate-500">
            Control which ERP modules each role can access across the organization.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus size={16} />
          <span>Add Role</span>
        </button>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading roles...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {roles.map((role) => (
            <div key={role.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                    <Shield size={18} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">{role.name}</h3>
                      {role.is_system && (
                        <span className="text-xs font-medium text-slate-400">System</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{role.description || 'Custom access role'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {role.slug !== 'super-admin' && (
                    <button
                      type="button"
                      onClick={() => openEdit(role)}
                      className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                      title="Edit Role"
                    >
                      <Edit2 size={15} />
                    </button>
                  )}
                  {!role.is_system && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(role)}
                      className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                      title="Delete Role"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span className="tabular-nums font-medium">
                  {role.permissions.length} / {ALL_MODULES.length} modules enabled
                </span>
                <span className="tabular-nums">{role.users_count ?? 0} assigned users</span>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {role.permissions.slice(0, 8).map((perm) => (
                  <span
                    key={perm}
                    className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                  >
                    {perm}
                  </span>
                ))}
                {role.permissions.length > 8 && (
                  <span className="px-2 py-0.5 text-xs font-medium text-slate-500">
                    +{role.permissions.length - 8} more
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">{editing ? 'Edit Role Permissions' : 'Create Role'}</h3>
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
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Role Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Description</label>
                  <input
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Module Access ({form.permissions.length} selected)
                  </label>
                  <div className="flex gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, permissions: [...ALL_MODULES] })}
                      className="font-medium text-blue-600 hover:underline"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, permissions: ['Dashboard'] })}
                      className="font-medium text-slate-500 hover:underline"
                    >
                      Reset
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {ALL_MODULES.map((mod) => {
                    const active = form.permissions.includes(mod);
                    return (
                      <button
                        key={mod}
                        type="button"
                        onClick={() => togglePermission(mod)}
                        className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium transition ${
                          active
                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            active ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300'
                          }`}
                        >
                          {active && <Check size={11} />}
                        </span>
                        <span className="truncate">{mod}</span>
                      </button>
                    );
                  })}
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
                  Save Role
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Custom Role"
        message={`Delete role "${deleteTarget?.name}"? Roles with active assigned users cannot be deleted.`}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
