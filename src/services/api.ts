import type {
  AttendanceRecord,
  BusinessSettings,
  CalendarEvent,
  Client,
  CommunicationMessage,
  DashboardSummary,
  DocumentItem,
  Employee,
  Expense,
  GoalKpi,
  Invoice,
  Lead,
  LeaveRequest,
  NotificationItem,
  Payment,
  Payroll,
  PerformanceReview,
  Project,
  ProjectMilestone,
  ProjectTemplate,
  ReportSummary,
  Role,
  SalarySlip,
  SupportTicket,
  TaskItem,
  TimeEntry,
  User,
} from '../types/erp';

function resolveApiBase(raw: string | undefined): string {
  const trimmed = (raw || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '/api';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return trimmed;
    }
  } catch {
    // Ignore invalid non-URL environment values (fall back to same-origin /api)
  }
  return '/api';
}

const API_BASE = resolveApiBase(import.meta.env.VITE_API_URL as string | undefined);

// In-memory token store (never stored in localStorage/sessionStorage)
let authToken: string | null = null;
let onUnauthorizedCallback: (() => void) | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

export function setUnauthorizedHandler(cb: () => void) {
  onUnauthorizedCallback = cb;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
  };

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        ...headers,
        ...(options.headers as Record<string, string> | undefined),
      },
    });
  } catch {
    throw new Error('Unable to reach the server. Please check your connection and try again.');
  }

  if (response.status === 204) {
    return {} as T;
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.toLowerCase().includes('application/json');
  const data = isJson ? await response.json().catch(() => ({})) : {};

  if (response.status === 401 && authToken) {
    authToken = null;
    onUnauthorizedCallback?.();
  }

  if (!response.ok) {
    const firstValidationError =
      data?.errors && typeof data.errors === 'object'
        ? (Object.values(data.errors).flat()[0] as string | undefined)
        : undefined;
    throw new Error(firstValidationError || data?.message || `Request failed (${response.status}).`);
  }

  if (!isJson) {
    throw new Error('Unexpected response received from the server. Please refresh and try again.');
  }

  return data as T;
}

export const authApi = {
  status: () => request<{ success: boolean; needs_setup: boolean; requires_passcode?: boolean }>('/auth/status'),
  setupAdmin: (payload: {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
    admin_passcode?: string;
  }) =>
    request<{ success: boolean; token: string; user: User }>('/auth/setup-admin', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    request<{ success: boolean; token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  register: (payload: { name: string; email: string; password: string; password_confirmation: string; phone?: string }) =>
    request<{ success: boolean; token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  me: () => request<{ success: boolean; user: User }>('/auth/me'),
  updateProfile: (payload: { name: string; job_title?: string; department?: string; phone?: string }) =>
    request<{ success: boolean; user: User }>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  changePassword: (payload: { current_password: string; password: string; password_confirmation: string }) =>
    request<{ success: boolean; message: string }>('/auth/password', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  logout: () => request<{ success: boolean }>('/auth/logout', { method: 'POST' }),
};

export const dashboardApi = {
  summary: () => request<{ success: boolean; summary: DashboardSummary }>('/dashboard'),
};

export const reportsApi = {
  summary: () => request<{ success: boolean; summary: ReportSummary }>('/reports'),
};

export const usersApi = {
  list: (params?: { search?: string; status?: string }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.status && params.status !== 'All') qs.set('status', params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ success: boolean; users: User[] }>(`/users${suffix}`);
  },
  create: (payload: Partial<User> & { password: string }) =>
    request<{ success: boolean; user: User }>('/users', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id: number, payload: Partial<User> & { password?: string }) =>
    request<{ success: boolean; user: User }>(`/users/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id: number) => request<{ success: boolean }>(`/users/${id}`, { method: 'DELETE' }),
};

export const rolesApi = {
  list: () => request<{ success: boolean; roles: Role[] }>('/roles'),
  create: (payload: { name: string; description: string; permissions: string[] }) =>
    request<{ success: boolean; role: Role }>('/roles', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id: number, payload: { name: string; description: string; permissions: string[] }) =>
    request<{ success: boolean; role: Role }>(`/roles/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id: number) => request<{ success: boolean }>(`/roles/${id}`, { method: 'DELETE' }),
};

export const clientsApi = {
  list: () => request<{ success: boolean; clients: Client[] }>('/clients'),
  create: (payload: Omit<Client, 'id'>) =>
    request<{ success: boolean; client: Client }>('/clients', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id: number, payload: Omit<Client, 'id'>) =>
    request<{ success: boolean; client: Client }>(`/clients/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id: number) => request<{ success: boolean }>(`/clients/${id}`, { method: 'DELETE' }),
};

export const leadsApi = {
  list: () => request<{ success: boolean; leads: Lead[] }>('/leads'),
  create: (payload: Omit<Lead, 'id'>) =>
    request<{ success: boolean; lead: Lead }>('/leads', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id: number, payload: Omit<Lead, 'id'>) =>
    request<{ success: boolean; lead: Lead }>(`/leads/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id: number) => request<{ success: boolean }>(`/leads/${id}`, { method: 'DELETE' }),
};

export const projectsApi = {
  list: () => request<{ success: boolean; projects: Project[] }>('/projects'),
  create: (payload: Omit<Project, 'id'>) =>
    request<{ success: boolean; project: Project }>('/projects', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id: number, payload: Omit<Project, 'id'>) =>
    request<{ success: boolean; project: Project }>(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id: number) => request<{ success: boolean }>(`/projects/${id}`, { method: 'DELETE' }),
};

export const milestonesApi = {
  list: (projectId: number) =>
    request<{ success: boolean; milestones: ProjectMilestone[] }>(`/projects/${projectId}/milestones`),
  create: (
    projectId: number,
    payload: { title: string; description?: string | null; due_date?: string | null; status?: ProjectMilestone['status'] }
  ) =>
    request<{ success: boolean; milestone: ProjectMilestone }>(`/projects/${projectId}/milestones`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id: number, payload: Partial<Omit<ProjectMilestone, 'id' | 'project_id'>>) =>
    request<{ success: boolean; milestone: ProjectMilestone }>(`/milestones/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  remove: (id: number) => request<{ success: boolean }>(`/milestones/${id}`, { method: 'DELETE' }),
};

export const projectTemplatesApi = {
  list: () => request<{ success: boolean; templates: ProjectTemplate[] }>('/project-templates'),
  create: (payload: Omit<ProjectTemplate, 'id' | 'is_system' | 'created_at'>) =>
    request<{ success: boolean; template: ProjectTemplate }>('/project-templates', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id: number, payload: Omit<ProjectTemplate, 'id' | 'is_system' | 'created_at'>) =>
    request<{ success: boolean; template: ProjectTemplate }>(`/project-templates/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  remove: (id: number) => request<{ success: boolean }>(`/project-templates/${id}`, { method: 'DELETE' }),
  instantiate: (
    id: number,
    payload: {
      name: string;
      client_id: number | null;
      client: string;
      description?: string | null;
      start_date: string;
      deadline?: string | null;
      budget: number;
      status: Project['status'];
      assigned_to?: string | null;
      milestone_indices: number[];
      task_indices: number[];
    }
  ) =>
    request<{ success: boolean; project: Project; milestones: ProjectMilestone[]; tasks: TaskItem[] }>(
      `/project-templates/${id}/instantiate`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),
};

export const tasksApi = {
  list: () => request<{ success: boolean; tasks: TaskItem[] }>('/tasks'),
  create: (payload: Omit<TaskItem, 'id'>) =>
    request<{ success: boolean; task: TaskItem }>('/tasks', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id: number, payload: Partial<TaskItem>) =>
    request<{ success: boolean; task: TaskItem }>(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id: number) => request<{ success: boolean }>(`/tasks/${id}`, { method: 'DELETE' }),
};

export const employeesApi = {
  list: () => request<{ success: boolean; employees: Employee[] }>('/employees'),
  create: (payload: Omit<Employee, 'id' | 'employee_code' | 'user_id'>) =>
    request<{ success: boolean; employee: Employee }>('/employees', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id: number, payload: Omit<Employee, 'id' | 'employee_code' | 'user_id'>) =>
    request<{ success: boolean; employee: Employee }>(`/employees/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  remove: (id: number) => request<{ success: boolean }>(`/employees/${id}`, { method: 'DELETE' }),
};

export const attendancesApi = {
  list: () => request<{ success: boolean; attendances: AttendanceRecord[] }>('/attendances'),
  create: (payload: Omit<AttendanceRecord, 'id'>) =>
    request<{ success: boolean; attendance: AttendanceRecord }>('/attendances', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id: number, payload: Omit<AttendanceRecord, 'id'>) =>
    request<{ success: boolean; attendance: AttendanceRecord }>(`/attendances/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  remove: (id: number) => request<{ success: boolean }>(`/attendances/${id}`, { method: 'DELETE' }),
};

export const leavesApi = {
  list: () => request<{ success: boolean; leaves: LeaveRequest[] }>('/leaves'),
  create: (payload: Omit<LeaveRequest, 'id' | 'status' | 'reviewed_by'>) =>
    request<{ success: boolean; leave: LeaveRequest }>('/leaves', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id: number, payload: Partial<LeaveRequest>) =>
    request<{ success: boolean; leave: LeaveRequest }>(`/leaves/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  remove: (id: number) => request<{ success: boolean }>(`/leaves/${id}`, { method: 'DELETE' }),
};

export const performanceApi = {
  list: () => request<{ success: boolean; reviews: PerformanceReview[] }>('/performance-reviews'),
  create: (payload: Omit<PerformanceReview, 'id' | 'employee'>) =>
    request<{ success: boolean; review: PerformanceReview }>('/performance-reviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id: number, payload: Omit<PerformanceReview, 'id' | 'employee'>) =>
    request<{ success: boolean; review: PerformanceReview }>(`/performance-reviews/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  remove: (id: number) => request<{ success: boolean }>(`/performance-reviews/${id}`, { method: 'DELETE' }),
};

export const timeEntriesApi = {
  list: () => request<{ success: boolean; time_entries: TimeEntry[] }>('/time-entries'),
  create: (payload: Omit<TimeEntry, 'id' | 'user_id'>) =>
    request<{ success: boolean; time_entry: TimeEntry }>('/time-entries', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id: number, payload: Omit<TimeEntry, 'id' | 'user_id'>) =>
    request<{ success: boolean; time_entry: TimeEntry }>(`/time-entries/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  remove: (id: number) => request<{ success: boolean }>(`/time-entries/${id}`, { method: 'DELETE' }),
};

export const calendarApi = {
  list: () => request<{ success: boolean; events: CalendarEvent[] }>('/calendar-events'),
  create: (payload: Omit<CalendarEvent, 'id'>) =>
    request<{ success: boolean; event: CalendarEvent }>('/calendar-events', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id: number, payload: Omit<CalendarEvent, 'id'>) =>
    request<{ success: boolean; event: CalendarEvent }>(`/calendar-events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  remove: (id: number) => request<{ success: boolean }>(`/calendar-events/${id}`, { method: 'DELETE' }),
};

export const invoicesApi = {
  list: () => request<{ success: boolean; invoices: Invoice[] }>('/invoices'),
  create: (payload: Partial<Invoice>) =>
    request<{ success: boolean; invoice: Invoice }>('/invoices', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id: number, payload: Partial<Invoice>) =>
    request<{ success: boolean; invoice: Invoice }>(`/invoices/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  remove: (id: number) => request<{ success: boolean }>(`/invoices/${id}`, { method: 'DELETE' }),
};

export const paymentsApi = {
  list: () => request<{ success: boolean; payments: Payment[] }>('/payments'),
  create: (payload: Partial<Payment>) =>
    request<{ success: boolean; payment: Payment }>('/payments', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id: number, payload: Partial<Payment>) =>
    request<{ success: boolean; payment: Payment }>(`/payments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  remove: (id: number) => request<{ success: boolean }>(`/payments/${id}`, { method: 'DELETE' }),
};

export const expensesApi = {
  list: () => request<{ success: boolean; expenses: Expense[] }>('/expenses'),
  create: (payload: Omit<Expense, 'id'>) =>
    request<{ success: boolean; expense: Expense }>('/expenses', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id: number, payload: Omit<Expense, 'id'>) =>
    request<{ success: boolean; expense: Expense }>(`/expenses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  remove: (id: number) => request<{ success: boolean }>(`/expenses/${id}`, { method: 'DELETE' }),
};

export const payrollsApi = {
  list: () => request<{ success: boolean; payrolls: Payroll[] }>('/payrolls'),
  create: (payload: Partial<Payroll>) =>
    request<{ success: boolean; payroll: Payroll }>('/payrolls', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id: number, payload: Partial<Payroll>) =>
    request<{ success: boolean; payroll: Payroll }>(`/payrolls/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  remove: (id: number) => request<{ success: boolean }>(`/payrolls/${id}`, { method: 'DELETE' }),
};

export const salarySlipsApi = {
  list: () => request<{ success: boolean; salary_slips: SalarySlip[] }>('/salary-slips'),
  create: (payload: Partial<SalarySlip>) =>
    request<{ success: boolean; salary_slip: SalarySlip }>('/salary-slips', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  remove: (id: number) => request<{ success: boolean }>(`/salary-slips/${id}`, { method: 'DELETE' }),
};

export const documentsApi = {
  list: () => request<{ success: boolean; documents: DocumentItem[] }>('/documents'),
  create: (payload: Partial<DocumentItem>) =>
    request<{ success: boolean; document: DocumentItem }>('/documents', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  remove: (id: number) => request<{ success: boolean }>(`/documents/${id}`, { method: 'DELETE' }),
};

export const notificationsApi = {
  list: () => request<{ success: boolean; notifications: NotificationItem[] }>('/notifications'),
  create: (payload: { title: string; message: string; type: NotificationItem['type'] }) =>
    request<{ success: boolean; notification: NotificationItem }>('/notifications', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  markRead: (id: number, read: boolean) =>
    request<{ success: boolean; notification: NotificationItem }>(`/notifications/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ read }),
    }),
  markAllRead: () => request<{ success: boolean }>('/notifications/read-all', { method: 'POST' }),
  clearAll: () => request<{ success: boolean }>('/notifications/clear', { method: 'DELETE' }),
  remove: (id: number) => request<{ success: boolean }>(`/notifications/${id}`, { method: 'DELETE' }),
};

export const supportTicketsApi = {
  list: () => request<{ success: boolean; tickets: SupportTicket[] }>('/support-tickets'),
  create: (payload: Partial<SupportTicket>) =>
    request<{ success: boolean; ticket: SupportTicket }>('/support-tickets', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id: number, payload: Partial<SupportTicket>) =>
    request<{ success: boolean; ticket: SupportTicket }>(`/support-tickets/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  addReply: (id: number, message: string) =>
    request<{ success: boolean; ticket: SupportTicket }>(`/support-tickets/${id}/replies`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
  remove: (id: number) => request<{ success: boolean }>(`/support-tickets/${id}`, { method: 'DELETE' }),
};

export const communicationsApi = {
  list: () => request<{ success: boolean; messages: CommunicationMessage[] }>('/communications'),
  create: (payload: { to_email: string; subject: string; message: string; folder?: 'Inbox' | 'Sent' | 'Drafts' }) =>
    request<{ success: boolean; message_item: CommunicationMessage }>('/communications', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id: number, payload: { read?: boolean; folder?: 'Inbox' | 'Sent' | 'Drafts' }) =>
    request<{ success: boolean; message_item: CommunicationMessage }>(`/communications/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  remove: (id: number) => request<{ success: boolean }>(`/communications/${id}`, { method: 'DELETE' }),
};

export const goalsApi = {
  list: () => request<{ success: boolean; goals: GoalKpi[] }>('/goals-kpis'),
  create: (payload: Omit<GoalKpi, 'id'>) =>
    request<{ success: boolean; goal: GoalKpi }>('/goals-kpis', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id: number, payload: Omit<GoalKpi, 'id'>) =>
    request<{ success: boolean; goal: GoalKpi }>(`/goals-kpis/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id: number) => request<{ success: boolean }>(`/goals-kpis/${id}`, { method: 'DELETE' }),
};

export const settingsApi = {
  get: () => request<{ success: boolean; settings: BusinessSettings }>('/settings'),
  update: (payload: Record<string, string | boolean>) =>
    request<{ success: boolean; settings: BusinessSettings }>('/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  reset: () => request<{ success: boolean; settings: BusinessSettings }>('/settings/reset', { method: 'POST' }),
};

export function exportCsv(rows: (string | number | boolean | null | undefined)[][], filename: string) {
  const csv = rows
    .map((row) =>
      row
        .map((cell) => {
          const raw = String(cell ?? '');
          const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
          return `"${safe.replaceAll('"', '""')}"`;
        })
        .join(',')
    )
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
