export type CurrencyCode = 'USD' | 'INR' | 'GBP' | 'EUR';

export interface Role {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  permissions: string[];
  is_system: boolean;
  users_count?: number;
  created_at?: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role_id: number;
  job_title: string | null;
  department: string | null;
  phone: string | null;
  status: 'Active' | 'Inactive' | 'Suspended';
  last_login_at: string | null;
  created_at?: string;
  role: Role | null;
}

export interface Client {
  id: number;
  name: string;
  company: string;
  email: string;
  phone: string | null;
  country: string;
  service: string;
  assistant: string;
  currency: CurrencyCode;
  status: 'Active' | 'Inactive';
  created_at?: string;
}

export interface Lead {
  id: number;
  name: string;
  company: string;
  email: string;
  phone: string | null;
  country: string | null;
  source: string;
  status: 'New' | 'Contacted' | 'Qualified' | 'Proposal' | 'Won' | 'Lost';
  value: number;
  created_at?: string;
}

export interface Project {
  id: number;
  client_id: number | null;
  name: string;
  client: string;
  description: string | null;
  start_date: string | null;
  deadline: string | null;
  progress: number;
  status: 'Planning' | 'In Progress' | 'On Hold' | 'Completed';
  budget: number;
  milestones_count?: number;
  milestones_completed_count?: number;
  created_at?: string;
}

export interface ProjectMilestone {
  id: number;
  project_id: number;
  title: string;
  description: string | null;
  due_date: string | null;
  status: 'Pending' | 'In Progress' | 'Completed';
  sort_order: number;
  created_at?: string;
}

export interface ProjectTemplateMilestone {
  title: string;
  day_offset: number;
  description?: string | null;
}

export interface ProjectTemplateTask {
  title: string;
  description?: string | null;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  day_offset: number;
  milestone_title?: string | null;
}

export interface ProjectTemplate {
  id: number;
  name: string;
  category: string;
  description: string | null;
  default_budget: number;
  estimated_days: number;
  milestones: ProjectTemplateMilestone[];
  tasks: ProjectTemplateTask[];
  is_system: boolean;
  created_at?: string;
}

export interface TaskItem {
  id: number;
  project_id: number | null;
  client_id: number | null;
  title: string;
  description: string | null;
  client: string | null;
  assigned_to: string | null;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  status: 'To Do' | 'In Progress' | 'Review' | 'Completed';
  due_date: string | null;
  created_at?: string;
}

export interface Employee {
  id: number;
  employee_code: string;
  user_id: number | null;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  department: string;
  employment_type: 'Full-time' | 'Part-time' | 'Freelancer' | 'Contract';
  payment_type: 'Hourly' | 'Monthly';
  currency: 'USD' | 'INR';
  pay_rate: number;
  start_date: string | null;
  status: 'Active' | 'Inactive';
  created_at?: string;
}

export interface AttendanceRecord {
  id: number;
  employee_id: number;
  date: string;
  status: 'Present' | 'Absent' | 'Half Day';
  check_in: string | null;
  check_out: string | null;
  notes: string | null;
}

export interface LeaveRequest {
  id: number;
  employee_id: number;
  leave_type: string;
  start_date: string;
  end_date: string;
  reason: string | null;
  status: 'Pending' | 'Approved' | 'Rejected';
  reviewed_by: number | null;
}

export interface PerformanceReview {
  id: number;
  employee_id: number;
  review_date: string;
  period: 'Monthly' | 'Quarterly' | 'Annual';
  productivity: number;
  quality: number;
  attendance: number;
  communication: number;
  goals: string | null;
  feedback: string | null;
  status: 'In Progress' | 'Completed';
  employee?: { id: number; name: string; role: string; department: string; employee_code: string } | null;
}

export interface TimeEntry {
  id: number;
  user_id: number | null;
  employee: string;
  client: string | null;
  project: string | null;
  date: string;
  start_time: string | null;
  end_time: string | null;
  hours: number;
  billable: boolean;
  notes: string | null;
}

export interface CalendarEvent {
  id: number;
  title: string;
  type: 'Meeting' | 'Appointment' | 'Task Deadline' | 'Employee Schedule' | 'Other';
  date: string;
  time: string;
  end_time: string;
  client: string | null;
  employee: string | null;
  notes: string | null;
}

export interface Invoice {
  id: number;
  invoice_number: string;
  client_id: number | null;
  client: string;
  email: string | null;
  date: string;
  due_date: string;
  currency: 'USD' | 'INR';
  service: string;
  quantity: number;
  rate: number;
  tax: number;
  total: number;
  status: 'Draft' | 'Pending' | 'Paid' | 'Overdue';
  notes: string | null;
}

export interface Payment {
  id: number;
  transaction_id: string;
  client_id: number | null;
  client: string;
  invoice_number: string | null;
  date: string;
  amount: number;
  currency: 'USD' | 'INR';
  method: string;
  status: 'Pending' | 'Completed' | 'Failed' | 'Refunded';
  reference: string | null;
  notes: string | null;
}

export interface Expense {
  id: number;
  title: string;
  category: string;
  amount: number;
  currency: 'USD' | 'INR';
  date: string;
  method: string;
  notes: string | null;
}

export interface Payroll {
  id: number;
  employee_id: number | null;
  employee_name: string;
  month: string;
  salary_type: string;
  basic_salary: number;
  bonus: number;
  deductions: number;
  net_salary: number;
  currency: 'USD' | 'INR';
  payment_date: string | null;
  status: 'Pending' | 'Paid' | 'Processing';
  notes: string | null;
}

export interface SalarySlip {
  id: number;
  employee_id: number | null;
  employee_code: string | null;
  employee_name: string;
  designation: string | null;
  department: string | null;
  month: string;
  working_days: number;
  paid_days: number;
  basic_salary: number;
  hra: number;
  allowances: number;
  bonus: number;
  deductions: number;
  tax: number;
  gross_salary: number;
  total_deductions: number;
  net_salary: number;
  payment_date: string | null;
  currency: 'USD' | 'INR';
  notes: string | null;
  created_at?: string;
}

export interface DocumentItem {
  id: number;
  client_id: number | null;
  employee_id: number | null;
  name: string;
  category: string;
  client: string | null;
  project: string | null;
  file_name: string;
  file_type: string;
  file_size: string;
  size_bytes: number;
  upload_date: string;
  data_url: string | null;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  type: 'Task' | 'Project' | 'Payment' | 'Employee' | 'Client' | 'System';
  read: boolean;
  created_at: string;
}

export interface TicketReply {
  id: number;
  ticket_id: number;
  author: string;
  message: string;
  created_at: string;
}

export interface SupportTicket {
  id: number;
  client_id: number | null;
  client: string | null;
  subject: string;
  category: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  description: string;
  created_at: string;
  replies: TicketReply[];
}

export interface CommunicationMessage {
  id: number;
  to_email: string;
  subject: string;
  message: string;
  folder: 'Inbox' | 'Sent' | 'Drafts';
  read: boolean;
  created_at: string;
}

export interface GoalKpi {
  id: number;
  title: string;
  category: string;
  owner: string | null;
  period: 'Monthly' | 'Quarterly' | 'Yearly';
  target: number;
  achieved: number;
  unit: string;
  status: 'Not Started' | 'In Progress' | 'Completed';
  due_date: string | null;
}

export interface BusinessSettings {
  businessName: string;
  businessEmail: string;
  businessPhone: string;
  businessAddress: string;
  website: string;
  gstTaxNumber: string;
  defaultCurrency: CurrencyCode;
  taxRate: string;
  invoicePrefix: string;
  paymentTerms: string;
  logoUrl: string;
  emailNotifications: string;
  taskReminders: string;
  invoiceAlerts: string;
  attendanceAlerts: string;
}

export interface DashboardSummary {
  totalClients: number;
  activeProjects: Project[];
  pendingTasksCount: number;
  overdueTasksCount: number;
  monthlyUSD: number;
  monthlyINR: number;
  totalHours: number;
  billableHours: number;
  upcomingEvents: CalendarEvent[];
  recentClients: Client[];
  recentProjects: Project[];
  recentTasks: TaskItem[];
}

export interface ReportSummary {
  clients: { total: number; active: number; inactive: number };
  employees: { total: number; active: number; attendance_records: number };
  projects: { total: number; active: number; completed: number; tasks_total: number; tasks_completed: number };
  finance: { invoiced_total: number; payments_completed: number; expenses_total: number; payroll_total: number };
}
