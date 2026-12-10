import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const dbDir = path.resolve(process.cwd(), 'database');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}
const dbPath = path.join(dbDir, 'virtualeases.sqlite');
const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

// ---------------------------------------------------------------------------
// Schema & Initial Seed (Mirrors /laravel-backend/database/migrations/*)
// ---------------------------------------------------------------------------
db.exec(`
CREATE TABLE IF NOT EXISTS roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  permissions TEXT NOT NULL DEFAULT '[]',
  is_system INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role_id INTEGER NOT NULL REFERENCES roles(id),
  job_title TEXT,
  department TEXT,
  phone TEXT,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive', 'Suspended')),
  last_login_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS personal_access_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'auth-token',
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  last_used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS clients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  company TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  country TEXT NOT NULL,
  service TEXT NOT NULL,
  assistant TEXT NOT NULL DEFAULT 'Unassigned',
  currency TEXT NOT NULL DEFAULT 'USD' CHECK (currency IN ('USD', 'INR', 'GBP', 'EUR')),
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  company TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  country TEXT,
  source TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Contacted', 'Qualified', 'Proposal', 'Won', 'Lost')),
  value REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER REFERENCES clients(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  client TEXT NOT NULL,
  description TEXT,
  start_date TEXT,
  deadline TEXT,
  progress INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Planning' CHECK (status IN ('Planning', 'In Progress', 'On Hold', 'Completed')),
  budget REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL,
  client_id INTEGER REFERENCES clients(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  client TEXT,
  assigned_to TEXT,
  priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),
  status TEXT NOT NULL DEFAULT 'To Do' CHECK (status IN ('To Do', 'In Progress', 'Review', 'Completed')),
  due_date TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS employees (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employee_code TEXT NOT NULL UNIQUE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  role TEXT NOT NULL,
  department TEXT NOT NULL DEFAULT 'Operations',
  employment_type TEXT NOT NULL DEFAULT 'Full-time' CHECK (employment_type IN ('Full-time', 'Part-time', 'Freelancer', 'Contract')),
  payment_type TEXT NOT NULL DEFAULT 'Hourly' CHECK (payment_type IN ('Hourly', 'Monthly')),
  currency TEXT NOT NULL DEFAULT 'USD' CHECK (currency IN ('USD', 'INR')),
  pay_rate REAL NOT NULL DEFAULT 0,
  start_date TEXT,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS attendances (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Present' CHECK (status IN ('Present', 'Absent', 'Half Day')),
  check_in TEXT,
  check_out TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (employee_id, date)
);

CREATE TABLE IF NOT EXISTS leave_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  leave_type TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
  reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS performance_reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  review_date TEXT NOT NULL,
  period TEXT NOT NULL DEFAULT 'Monthly' CHECK (period IN ('Monthly', 'Quarterly', 'Annual')),
  productivity INTEGER NOT NULL DEFAULT 0,
  quality INTEGER NOT NULL DEFAULT 0,
  attendance INTEGER NOT NULL DEFAULT 0,
  communication INTEGER NOT NULL DEFAULT 0,
  goals TEXT,
  feedback TEXT,
  status TEXT NOT NULL DEFAULT 'In Progress' CHECK (status IN ('In Progress', 'Completed')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS time_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  employee TEXT NOT NULL,
  client TEXT,
  project TEXT,
  date TEXT NOT NULL,
  start_time TEXT,
  end_time TEXT,
  hours REAL NOT NULL,
  billable INTEGER NOT NULL DEFAULT 1,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS calendar_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'Meeting' CHECK (type IN ('Meeting', 'Appointment', 'Task Deadline', 'Employee Schedule', 'Other')),
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  client TEXT,
  employee TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS invoices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_number TEXT NOT NULL UNIQUE,
  client_id INTEGER REFERENCES clients(id) ON DELETE SET NULL,
  client TEXT NOT NULL,
  email TEXT,
  date TEXT NOT NULL,
  due_date TEXT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD' CHECK (currency IN ('USD', 'INR')),
  service TEXT NOT NULL,
  quantity REAL NOT NULL DEFAULT 1,
  rate REAL NOT NULL DEFAULT 0,
  tax REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Pending', 'Paid', 'Overdue')),
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  transaction_id TEXT NOT NULL UNIQUE,
  client_id INTEGER REFERENCES clients(id) ON DELETE SET NULL,
  client TEXT NOT NULL,
  invoice_number TEXT,
  date TEXT NOT NULL,
  amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD' CHECK (currency IN ('USD', 'INR')),
  method TEXT NOT NULL DEFAULT 'Bank Transfer',
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Completed', 'Failed', 'Refunded')),
  reference TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS expenses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD' CHECK (currency IN ('USD', 'INR')),
  date TEXT NOT NULL,
  method TEXT NOT NULL DEFAULT 'Bank Transfer',
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS payrolls (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employee_id INTEGER REFERENCES employees(id) ON DELETE SET NULL,
  employee_name TEXT NOT NULL,
  month TEXT NOT NULL,
  salary_type TEXT NOT NULL DEFAULT 'Monthly',
  basic_salary REAL NOT NULL,
  bonus REAL NOT NULL DEFAULT 0,
  deductions REAL NOT NULL DEFAULT 0,
  net_salary REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency IN ('USD', 'INR')),
  payment_date TEXT,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Paid', 'Processing')),
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS salary_slips (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employee_id INTEGER REFERENCES employees(id) ON DELETE SET NULL,
  employee_code TEXT,
  employee_name TEXT NOT NULL,
  designation TEXT,
  department TEXT,
  month TEXT NOT NULL,
  working_days INTEGER NOT NULL DEFAULT 30,
  paid_days INTEGER NOT NULL DEFAULT 30,
  basic_salary REAL NOT NULL DEFAULT 0,
  hra REAL NOT NULL DEFAULT 0,
  allowances REAL NOT NULL DEFAULT 0,
  bonus REAL NOT NULL DEFAULT 0,
  deductions REAL NOT NULL DEFAULT 0,
  tax REAL NOT NULL DEFAULT 0,
  gross_salary REAL NOT NULL DEFAULT 0,
  total_deductions REAL NOT NULL DEFAULT 0,
  net_salary REAL NOT NULL DEFAULT 0,
  payment_date TEXT,
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency IN ('USD', 'INR')),
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER REFERENCES clients(id) ON DELETE SET NULL,
  employee_id INTEGER REFERENCES employees(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  client TEXT,
  project TEXT,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL DEFAULT 'File',
  file_size TEXT NOT NULL DEFAULT '0 KB',
  size_bytes INTEGER NOT NULL DEFAULT 0,
  upload_date TEXT NOT NULL,
  storage_path TEXT,
  data_url TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'System' CHECK (type IN ('Task', 'Project', 'Payment', 'Employee', 'Client', 'System')),
  read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS support_tickets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER REFERENCES clients(id) ON DELETE SET NULL,
  client TEXT,
  subject TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General Support',
  priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'In Progress', 'Resolved', 'Closed')),
  description TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ticket_replies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_id INTEGER NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  author TEXT NOT NULL DEFAULT 'Administrator',
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS communications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  to_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  folder TEXT NOT NULL DEFAULT 'Sent' CHECK (folder IN ('Inbox', 'Sent', 'Drafts')),
  read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS goals_kpis (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Business Growth',
  owner TEXT,
  period TEXT NOT NULL DEFAULT 'Monthly' CHECK (period IN ('Monthly', 'Quarterly', 'Yearly')),
  target REAL NOT NULL,
  achieved REAL NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT 'Number',
  status TEXT NOT NULL DEFAULT 'Not Started' CHECK (status IN ('Not Started', 'In Progress', 'Completed')),
  due_date TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS business_settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL UNIQUE,
  value TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`);

const ALL_MODULES = [
  'Dashboard', 'Clients', 'Leads', 'Projects', 'Tasks',
  'Employees', 'Attendance', 'Performance', 'Employee Portal', 'Client Portal',
  'Time Tracking', 'Calendar', 'Invoices', 'Payments', 'Revenue Analytics',
  'Expenses', 'Profit & Loss', 'Payroll', 'Documents', 'Reports',
  'Roles & Permissions', 'Users', 'Notifications', 'Support Tickets', 'Communication',
  'Project Kanban', 'Goals & KPI', 'Salary Slip Generator', 'Settings',
];

const DEFAULT_SETTINGS: Record<string, string> = {
  businessName: 'VirtualEases',
  businessEmail: 'admin@virtualeases.com',
  businessPhone: '+91 9876543210',
  businessAddress: 'Mumbai, India',
  website: 'https://virtualeases.com',
  gstTaxNumber: '',
  defaultCurrency: 'USD',
  taxRate: '18',
  invoicePrefix: 'INV-',
  paymentTerms: 'Net 15 Days',
  logoUrl: '',
  emailNotifications: 'true',
  taskReminders: 'true',
  invoiceAlerts: 'true',
  attendanceAlerts: 'true',
};

function seedDatabase(): void {
  const roleCount = (db.prepare('SELECT COUNT(*) as c FROM roles').get() as { c: number }).c;
  if (roleCount === 0) {
    const seedRoles = [
      {
        name: 'Super Admin',
        slug: 'super-admin',
        description: 'Complete access to all business operations, users, and security controls',
        permissions: JSON.stringify(ALL_MODULES),
        is_system: 1,
      },
      {
        name: 'Admin',
        slug: 'admin',
        description: 'Operational administration across clients, projects, HR, and billing',
        permissions: JSON.stringify(ALL_MODULES.filter((m) => m !== 'Roles & Permissions')),
        is_system: 1,
      },
      {
        name: 'Manager',
        slug: 'manager',
        description: 'Manages clients, projects, tasks, team schedules, and reporting',
        permissions: JSON.stringify([
          'Dashboard', 'Clients', 'Leads', 'Projects', 'Tasks', 'Project Kanban',
          'Employees', 'Attendance', 'Performance', 'Time Tracking', 'Calendar',
          'Reports', 'Goals & KPI', 'Notifications', 'Communication', 'Support Tickets',
        ]),
        is_system: 1,
      },
      {
        name: 'Employee',
        slug: 'employee',
        description: 'Virtual assistant and delivery staff workspace',
        permissions: JSON.stringify([
          'Dashboard', 'Employee Portal', 'Tasks', 'Project Kanban',
          'Time Tracking', 'Calendar', 'Documents', 'Notifications', 'Communication',
        ]),
        is_system: 1,
      },
      {
        name: 'Client',
        slug: 'client',
        description: 'External client portal for project visibility, invoices, and support',
        permissions: JSON.stringify(['Client Portal', 'Projects', 'Invoices', 'Support Tickets', 'Notifications']),
        is_system: 1,
      },
    ];
    const insertRole = db.prepare(
      'INSERT INTO roles (name, slug, description, permissions, is_system) VALUES (?, ?, ?, ?, ?)'
    );
    for (const r of seedRoles) {
      insertRole.run(r.name, r.slug, r.description, r.permissions, r.is_system);
    }
  }

  const clientCount = (db.prepare('SELECT COUNT(*) as c FROM clients').get() as { c: number }).c;
  if (clientCount === 0) {
    const today = new Date();
    const isoOffset = (days: number): string => {
      const d = new Date(today);
      d.setDate(d.getDate() + days);
      return d.toISOString().slice(0, 10);
    };

    const c1 = db
      .prepare(
        'INSERT INTO clients (name, company, email, phone, country, service, assistant, currency, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .run(
        'Olivia Carter',
        'Northstar Retail Group',
        'olivia@northstarretail.example',
        '+1 415 555 0142',
        'United States',
        'Executive Virtual Assistance',
        'Aarav Mehta',
        'USD',
        'Active'
      ).lastInsertRowid;

    const c2 = db
      .prepare(
        'INSERT INTO clients (name, company, email, phone, country, service, assistant, currency, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .run(
        'Daniel Mercer',
        'Meridian FinTech Ltd',
        'daniel@meridianfintech.example',
        '+44 20 7946 0812',
        'United Kingdom',
        'Bookkeeping & Operations',
        'Priya Nair',
        'USD',
        'Active'
      ).lastInsertRowid;

    const e1 = db
      .prepare(
        'INSERT INTO employees (employee_code, name, email, phone, role, department, employment_type, payment_type, currency, pay_rate, start_date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .run(
        'VE-EMP-001',
        'Aarav Mehta',
        'aarav.mehta@virtualeases.example',
        '+91 98201 11223',
        'Senior Virtual Assistant',
        'Client Operations',
        'Full-time',
        'Monthly',
        'INR',
        58000,
        isoOffset(-420),
        'Active'
      ).lastInsertRowid;

    db.prepare(
      'INSERT INTO employees (employee_code, name, email, phone, role, department, employment_type, payment_type, currency, pay_rate, start_date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      'VE-EMP-002',
      'Priya Nair',
      'priya.nair@virtualeases.example',
      '+91 98201 44556',
      'Financial Operations Specialist',
      'Finance',
      'Full-time',
      'Monthly',
      'INR',
      64000,
      isoOffset(-270),
      'Active'
    );

    const p1 = db
      .prepare(
        'INSERT INTO projects (client_id, name, client, description, start_date, deadline, progress, status, budget) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .run(
        c1,
        'Q4 Executive Inbox & Calendar Management',
        'Northstar Retail Group',
        'Executive calendar optimization and investor coordination.',
        isoOffset(-25),
        isoOffset(20),
        68,
        'In Progress',
        3600
      ).lastInsertRowid;

    db.prepare(
      'INSERT INTO projects (client_id, name, client, description, start_date, deadline, progress, status, budget) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      c2,
      'Monthly AP/AR Reconciliation Suite',
      'Meridian FinTech Ltd',
      'Automated monthly invoicing and ledger reconciliation.',
      isoOffset(-18),
      isoOffset(12),
      45,
      'In Progress',
      2800
    );

    db.prepare(
      'INSERT INTO tasks (project_id, client_id, title, description, client, assigned_to, priority, status, due_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      p1,
      c1,
      'Finalize weekly executive briefing deck',
      'Compile Q4 metrics and investor meeting notes.',
      'Northstar Retail Group',
      'Aarav Mehta',
      'High',
      'In Progress',
      isoOffset(3)
    );

    db.prepare(
      'INSERT INTO leads (name, company, email, phone, country, source, status, value) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      'Hannah Kim',
      'Cobalt Health',
      'hannah@cobalthealth.example',
      '+1 646 555 0198',
      'United States',
      'LinkedIn',
      'Proposal',
      4200
    );

    db.prepare(
      'INSERT INTO attendances (employee_id, date, status, check_in, check_out, notes) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(e1, isoOffset(0), 'Present', '09:30', '18:15', 'On schedule');

    db.prepare(
      'INSERT INTO time_entries (employee, client, project, date, start_time, end_time, hours, billable, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      'Aarav Mehta',
      'Northstar Retail Group',
      'Q4 Executive Inbox & Calendar Management',
      isoOffset(0),
      '09:30',
      '13:00',
      3.5,
      1,
      'Executive inbox triage and board pack prep'
    );

    db.prepare(
      'INSERT INTO calendar_events (title, type, date, time, end_time, client, employee, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      'Weekly Operations Sync',
      'Meeting',
      isoOffset(1),
      '10:00',
      '10:45',
      'Northstar Retail Group',
      'Aarav Mehta',
      'Review deliverables and upcoming travel'
    );

    db.prepare(
      'INSERT INTO invoices (invoice_number, client_id, client, email, date, due_date, currency, service, quantity, rate, tax, total, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      'INV-1001',
      c1,
      'Northstar Retail Group',
      'olivia@northstarretail.example',
      isoOffset(-10),
      isoOffset(5),
      'USD',
      'Executive Virtual Assistance Retainer',
      1,
      3600,
      0,
      3600,
      'Paid'
    );

    db.prepare(
      'INSERT INTO payments (transaction_id, client_id, client, invoice_number, date, amount, currency, method, status, reference) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      'TXN-1001',
      c1,
      'Northstar Retail Group',
      'INV-1001',
      isoOffset(-8),
      3600,
      'USD',
      'Stripe',
      'Completed',
      'ch_virtualeases_1001'
    );

    db.prepare(
      'INSERT INTO expenses (title, category, amount, currency, date, method, notes) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run('Cloud Collaboration Licenses', 'Software', 420, 'USD', isoOffset(-6), 'Corporate Card', 'Monthly team seats');

    db.prepare(
      'INSERT INTO goals_kpis (title, category, owner, period, target, achieved, unit, status, due_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      'Monthly Recurring Retainer Revenue',
      'Revenue',
      'Operations Leadership',
      'Monthly',
      25000,
      18400,
      'USD',
      'In Progress',
      isoOffset(15)
    );

    db.prepare(
      'INSERT INTO support_tickets (client_id, client, subject, category, priority, status, description) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(
      c1,
      'Northstar Retail Group',
      'Calendar timezone sync for London board trip',
      'Operations Support',
      'High',
      'Open',
      'Please adjust executive travel holds for GMT next week.'
    );

    db.prepare(
      'INSERT INTO notifications (title, message, type, read) VALUES (?, ?, ?, ?)'
    ).run(
      'VirtualEases Workspace Initialized',
      'Database migrations and role-based access controls are active.',
      'System',
      0
    );
  }
}

seedDatabase();

// ---------------------------------------------------------------------------
// Security & Auth Helpers
// ---------------------------------------------------------------------------
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const keyBuffer = Buffer.from(keyHex, 'hex');
  const derivedBuffer = crypto.scryptSync(password, salt, 64);
  if (keyBuffer.length !== derivedBuffer.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
}

function hashToken(plainToken: string): string {
  return crypto.createHash('sha256').update(plainToken).digest('hex');
}

function createAuthToken(userId: number): string {
  const plain = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare('INSERT INTO personal_access_tokens (user_id, name, token_hash, expires_at) VALUES (?, ?, ?, ?)').run(
    userId,
    'auth-token',
    hashToken(plain),
    expiresAt
  );
  return plain;
}

function isStrongPassword(password: string): boolean {
  return password.length >= 8 && /[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function parseRole(row: Record<string, unknown> | undefined) {
  if (!row) return null;
  let permissions: string[] = [];
  try {
    permissions = JSON.parse(String(row.permissions || '[]'));
  } catch {
    permissions = [];
  }
  return {
    ...row,
    is_system: Boolean(row.is_system),
    permissions,
  };
}

function loadUserWithRole(userId: number) {
  const user = db
    .prepare(
      'SELECT id, name, email, role_id, job_title, department, phone, status, last_login_at, created_at, updated_at FROM users WHERE id = ?'
    )
    .get(userId) as Record<string, unknown> | undefined;
  if (!user) return null;
  const roleRow = db.prepare('SELECT * FROM roles WHERE id = ?').get(Number(user.role_id)) as
    | Record<string, unknown>
    | undefined;
  return {
    ...user,
    role: parseRole(roleRow),
  };
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

interface AuthedUser {
  id: number;
  name: string;
  email: string;
  role_id: number;
  status: string;
  role: {
    id: number;
    name: string;
    slug: string;
    permissions: string[];
  } | null;
}

interface AuthedRequest extends Request {
  authUser?: AuthedUser;
  authTokenHash?: string;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return res.status(401).json({ success: false, message: 'Unauthenticated.' });
  }
  const tokenHash = hashToken(match[1].trim());
  const tokenRow = db
    .prepare("SELECT * FROM personal_access_tokens WHERE token_hash = ? AND datetime(expires_at) > datetime('now')")
    .get(tokenHash) as { id: number; user_id: number } | undefined;
  if (!tokenRow) {
    return res.status(401).json({ success: false, message: 'Invalid or expired session token.' });
  }

  const user = loadUserWithRole(tokenRow.user_id) as AuthedUser | null;
  if (!user || user.status !== 'Active') {
    return res.status(403).json({ success: false, message: 'Account is inactive or suspended.' });
  }

  db.prepare("UPDATE personal_access_tokens SET last_used_at = datetime('now') WHERE id = ?").run(tokenRow.id);
  req.authUser = user;
  req.authTokenHash = tokenHash;
  next();
}

const READ_ALIAS_MODULES: Record<string, string[]> = {
  Clients: ['Client Portal', 'Projects', 'Tasks', 'Invoices', 'Payments', 'Time Tracking', 'Calendar', 'Documents', 'Support Tickets', 'Reports'],
  Projects: ['Client Portal', 'Tasks', 'Time Tracking', 'Project Kanban', 'Documents', 'Reports'],
  Tasks: ['Employee Portal', 'Client Portal', 'Project Kanban', 'Reports'],
  Employees: ['Employee Portal', 'Attendance', 'Performance', 'Payroll', 'Salary Slip Generator', 'Time Tracking', 'Calendar', 'Clients', 'Reports'],
  Attendance: ['Employee Portal', 'Performance', 'Reports'],
  Invoices: ['Client Portal', 'Payments', 'Revenue Analytics', 'Profit & Loss', 'Reports'],
  Payments: ['Client Portal', 'Revenue Analytics', 'Profit & Loss', 'Reports'],
  Expenses: ['Profit & Loss', 'Reports'],
  Payroll: ['Employee Portal', 'Profit & Loss', 'Salary Slip Generator', 'Reports'],
  Documents: ['Client Portal', 'Employee Portal'],
};

function requireModule(moduleName: string) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    const user = req.authUser;
    if (!user || !user.role) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }
    if (user.role.slug === 'super-admin') {
      return next();
    }
    const perms = user.role.permissions;
    if (perms.includes(moduleName)) {
      return next();
    }
    if (req.method === 'GET' && (READ_ALIAS_MODULES[moduleName] || []).some((m) => perms.includes(m))) {
      return next();
    }
    if (moduleName === 'Attendance' && req.method === 'POST' && perms.includes('Employee Portal')) {
      return next();
    }
    if (moduleName === 'Tasks' && req.method === 'PUT' && (perms.includes('Employee Portal') || perms.includes('Project Kanban'))) {
      return next();
    }
    return res.status(403).json({
      success: false,
      message: `Access denied for module: ${moduleName}.`,
    });
  };
}

// ---------------------------------------------------------------------------
// Express App & API Routes
// ---------------------------------------------------------------------------
const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '5mb' }));

// Strict same-origin / configured APP_URL CORS (never wildcard with auth)
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const allowedOrigins = new Set(
    [
      process.env.APP_URL,
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      'http://localhost:5173',
      'http://127.0.0.1:5173',
    ].filter(Boolean)
  );
  if (origin && allowedOrigins.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Accept');
  }
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

const api = express.Router();

api.get('/health', (_req, res) => {
  res.json({ success: true, service: 'VirtualEases API' });
});

// ---- Auth Routes ----
api.get('/auth/status', (_req, res) => {
  const adminExists = db
    .prepare(
      `SELECT 1 FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE r.slug = 'super-admin' LIMIT 1`
    )
    .get();
  res.json({ success: true, needs_setup: !adminExists });
});

api.post('/auth/setup-admin', (req, res) => {
  const adminExists = db
    .prepare(
      `SELECT 1 FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE r.slug = 'super-admin' LIMIT 1`
    )
    .get();
  if (adminExists) {
    return res.status(409).json({ success: false, message: 'Initial administrator already exists.' });
  }

  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const passwordConfirmation = String(req.body?.password_confirmation || '');

  if (!name || !isValidEmail(email)) {
    return res.status(422).json({ success: false, message: 'Please provide a valid name and email address.' });
  }
  if (!isStrongPassword(password)) {
    return res.status(422).json({
      success: false,
      message: 'Password must be at least 8 characters and include uppercase, lowercase, and a number.',
    });
  }
  if (password !== passwordConfirmation) {
    return res.status(422).json({ success: false, message: 'Passwords do not match.' });
  }
  if (process.env.ADMIN_PASSCODE && req.body?.admin_passcode !== process.env.ADMIN_PASSCODE) {
    return res.status(403).json({ success: false, message: 'Invalid setup passcode.' });
  }

  const role = db.prepare("SELECT id FROM roles WHERE slug = 'super-admin'").get() as { id: number };
  const result = db
    .prepare(
      "INSERT INTO users (name, email, password, role_id, job_title, department, status, last_login_at) VALUES (?, ?, ?, ?, ?, ?, 'Active', datetime('now'))"
    )
    .run(name, email, hashPassword(password), role.id, 'Super Administrator', 'Executive');

  const user = loadUserWithRole(Number(result.lastInsertRowid));
  const token = createAuthToken(Number(result.lastInsertRowid));
  return res.status(201).json({ success: true, token, user });
});

api.post('/auth/register', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const passwordConfirmation = String(req.body?.password_confirmation || '');
  const phone = req.body?.phone ? String(req.body.phone).trim() : null;

  if (!name || !isValidEmail(email)) {
    return res.status(422).json({ success: false, message: 'Valid name and email are required.' });
  }
  if (!isStrongPassword(password)) {
    return res.status(422).json({
      success: false,
      message: 'Password must be at least 8 characters with uppercase, lowercase, and a number.',
    });
  }
  if (password !== passwordConfirmation) {
    return res.status(422).json({ success: false, message: 'Password confirmation does not match.' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(422).json({ success: false, message: 'An account with this email already exists.' });
  }

  const role = db.prepare("SELECT id FROM roles WHERE slug = 'employee'").get() as { id: number };
  const result = db
    .prepare(
      "INSERT INTO users (name, email, password, role_id, phone, job_title, status, last_login_at) VALUES (?, ?, ?, ?, ?, ?, 'Active', datetime('now'))"
    )
    .run(name, email, hashPassword(password), role.id, phone, 'Team Member');

  const user = loadUserWithRole(Number(result.lastInsertRowid));
  const token = createAuthToken(Number(result.lastInsertRowid));
  return res.status(201).json({ success: true, token, user });
});

api.post('/auth/login', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  const row = db.prepare('SELECT id, password, status FROM users WHERE email = ?').get(email) as
    | { id: number; password: string; status: string }
    | undefined;

  if (!row || !verifyPassword(password, row.password)) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }
  if (row.status !== 'Active') {
    return res.status(403).json({ success: false, message: 'Account is inactive or suspended.' });
  }

  db.prepare("UPDATE users SET last_login_at = datetime('now') WHERE id = ?").run(row.id);
  const user = loadUserWithRole(row.id);
  const token = createAuthToken(row.id);
  return res.json({ success: true, token, user });
});

api.get('/auth/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({ success: true, user: req.authUser });
});

api.put('/auth/profile', requireAuth, (req: AuthedRequest, res) => {
  const name = String(req.body?.name || '').trim();
  if (!name) {
    return res.status(422).json({ success: false, message: 'Name is required.' });
  }
  const jobTitle = req.body?.job_title ? String(req.body.job_title).trim() : null;
  const department = req.body?.department ? String(req.body.department).trim() : null;
  const phone = req.body?.phone ? String(req.body.phone).trim() : null;

  db.prepare(
    "UPDATE users SET name = ?, job_title = ?, department = ?, phone = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(name, jobTitle, department, phone, req.authUser!.id);

  res.json({ success: true, user: loadUserWithRole(req.authUser!.id) });
});

api.put('/auth/password', requireAuth, (req: AuthedRequest, res) => {
  const currentPassword = String(req.body?.current_password || '');
  const password = String(req.body?.password || '');
  const passwordConfirmation = String(req.body?.password_confirmation || '');

  const row = db.prepare('SELECT password FROM users WHERE id = ?').get(req.authUser!.id) as { password: string };
  if (!verifyPassword(currentPassword, row.password)) {
    return res.status(422).json({ success: false, message: 'Current password is incorrect.' });
  }
  if (!isStrongPassword(password) || password !== passwordConfirmation) {
    return res.status(422).json({
      success: false,
      message: 'New password must be 8+ chars with mixed case & numbers and match confirmation.',
    });
  }

  db.prepare("UPDATE users SET password = ?, updated_at = datetime('now') WHERE id = ?").run(
    hashPassword(password),
    req.authUser!.id
  );
  db.prepare('DELETE FROM personal_access_tokens WHERE user_id = ? AND token_hash != ?').run(
    req.authUser!.id,
    req.authTokenHash!
  );

  res.json({ success: true, message: 'Password updated successfully.' });
});

api.post('/auth/logout', requireAuth, (req: AuthedRequest, res) => {
  if (req.authTokenHash) {
    db.prepare('DELETE FROM personal_access_tokens WHERE token_hash = ?').run(req.authTokenHash);
  }
  res.json({ success: true, message: 'Logged out.' });
});

// ---- Dashboard & Reports ----
api.get('/dashboard', requireAuth, requireModule('Dashboard'), (_req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const month = today.slice(0, 7);

  const clients = db.prepare('SELECT * FROM clients ORDER BY id DESC').all() as Record<string, unknown>[];
  const projects = db.prepare('SELECT * FROM projects ORDER BY id DESC').all() as Record<string, unknown>[];
  const tasks = db.prepare('SELECT * FROM tasks ORDER BY id DESC').all() as Record<string, unknown>[];
  const payments = db
    .prepare("SELECT * FROM payments WHERE status = 'Completed'")
    .all() as Record<string, unknown>[];
  const timeEntries = db.prepare('SELECT * FROM time_entries').all() as Record<string, unknown>[];
  const upcomingEvents = db
    .prepare('SELECT * FROM calendar_events WHERE date >= ? ORDER BY date ASC, time ASC LIMIT 4')
    .all(today);

  const monthlyPayments = payments.filter((p) => String(p.date || '').startsWith(month));
  const monthlyUSD = monthlyPayments
    .filter((p) => p.currency === 'USD')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const monthlyINR = monthlyPayments
    .filter((p) => p.currency === 'INR')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const totalHours = timeEntries.reduce((sum, t) => sum + Number(t.hours || 0), 0);
  const billableHours = timeEntries
    .filter((t) => Boolean(t.billable))
    .reduce((sum, t) => sum + Number(t.hours || 0), 0);

  res.json({
    success: true,
    summary: {
      totalClients: clients.length,
      activeProjects: projects.filter((p) => p.status === 'In Progress'),
      pendingTasksCount: tasks.filter((t) => t.status !== 'Completed').length,
      overdueTasksCount: tasks.filter((t) => t.status !== 'Completed' && t.due_date && String(t.due_date) < today).length,
      monthlyUSD,
      monthlyINR,
      totalHours,
      billableHours,
      upcomingEvents,
      recentClients: clients.slice(0, 2),
      recentProjects: projects.slice(0, 2),
      recentTasks: tasks.slice(0, 2),
    },
  });
});

api.get('/reports', requireAuth, requireModule('Reports'), (_req, res) => {
  const count = (sql: string) => (db.prepare(sql).get() as { c: number }).c;
  const sum = (sql: string) => Number((db.prepare(sql).get() as { s: number | null }).s || 0);

  res.json({
    success: true,
    summary: {
      clients: {
        total: count('SELECT COUNT(*) as c FROM clients'),
        active: count("SELECT COUNT(*) as c FROM clients WHERE status = 'Active'"),
        inactive: count("SELECT COUNT(*) as c FROM clients WHERE status = 'Inactive'"),
      },
      employees: {
        total: count('SELECT COUNT(*) as c FROM employees'),
        active: count("SELECT COUNT(*) as c FROM employees WHERE status = 'Active'"),
        attendance_records: count('SELECT COUNT(*) as c FROM attendances'),
      },
      projects: {
        total: count('SELECT COUNT(*) as c FROM projects'),
        active: count("SELECT COUNT(*) as c FROM projects WHERE status = 'In Progress'"),
        completed: count("SELECT COUNT(*) as c FROM projects WHERE status = 'Completed'"),
        tasks_total: count('SELECT COUNT(*) as c FROM tasks'),
        tasks_completed: count("SELECT COUNT(*) as c FROM tasks WHERE status = 'Completed'"),
      },
      finance: {
        invoiced_total: Number(sum('SELECT SUM(total) as s FROM invoices').toFixed(2)),
        payments_completed: Number(sum("SELECT SUM(amount) as s FROM payments WHERE status = 'Completed'").toFixed(2)),
        expenses_total: Number(sum('SELECT SUM(amount) as s FROM expenses').toFixed(2)),
        payroll_total: Number(sum('SELECT SUM(net_salary) as s FROM payrolls').toFixed(2)),
      },
    },
  });
});

// ---- Users Management ----
api.get('/users', requireAuth, requireModule('Users'), (req, res) => {
  const search = String(req.query.search || '').trim().toLowerCase();
  const status = String(req.query.status || '').trim();
  const rows = db
    .prepare(
      'SELECT id, name, email, role_id, job_title, department, phone, status, last_login_at, created_at, updated_at FROM users ORDER BY id DESC'
    )
    .all() as Array<{
      id: number;
      name: string;
      email: string;
      role_id: number;
      job_title: string | null;
      department: string | null;
      phone: string | null;
      status: string;
      last_login_at: string | null;
      created_at: string;
      updated_at: string;
    }>;

  const rolesMap = new Map<number, ReturnType<typeof parseRole>>();
  for (const r of db.prepare('SELECT * FROM roles').all() as Record<string, unknown>[]) {
    rolesMap.set(Number(r.id), parseRole(r));
  }

  let users = rows.map((u) => ({ ...u, role: rolesMap.get(Number(u.role_id)) || null }));
  if (search) {
    users = users.filter(
      (u) =>
        u.name.toLowerCase().includes(search) ||
        u.email.toLowerCase().includes(search) ||
        (u.department || '').toLowerCase().includes(search)
    );
  }
  if (status && status !== 'All') {
    users = users.filter((u) => u.status === status);
  }
  res.json({ success: true, users });
});

api.post('/users', requireAuth, requireModule('Users'), (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const roleId = Number(req.body?.role_id);
  const status = String(req.body?.status || 'Active');

  if (!name || !isValidEmail(email) || !isStrongPassword(password)) {
    return res.status(422).json({
      success: false,
      message: 'Valid name, email, and strong password (8+ chars, mixed case, number) are required.',
    });
  }
  if (!['Active', 'Inactive', 'Suspended'].includes(status)) {
    return res.status(422).json({ success: false, message: 'Invalid status.' });
  }
  if (!db.prepare('SELECT id FROM roles WHERE id = ?').get(roleId)) {
    return res.status(422).json({ success: false, message: 'Selected role does not exist.' });
  }
  if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
    return res.status(422).json({ success: false, message: 'Email already exists.' });
  }

  const result = db
    .prepare(
      'INSERT INTO users (name, email, password, role_id, job_title, department, phone, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      name,
      email,
      hashPassword(password),
      roleId,
      req.body?.job_title ? String(req.body.job_title).trim() : null,
      req.body?.department ? String(req.body.department).trim() : null,
      req.body?.phone ? String(req.body.phone).trim() : null,
      status
    );

  res.status(201).json({ success: true, user: loadUserWithRole(Number(result.lastInsertRowid)) });
});

api.put('/users/:id', requireAuth, requireModule('Users'), (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ success: false, message: 'User not found.' });

  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = req.body?.password ? String(req.body.password) : '';
  const roleId = Number(req.body?.role_id);
  const status = String(req.body?.status || 'Active');

  if (!name || !isValidEmail(email)) {
    return res.status(422).json({ success: false, message: 'Valid name and email are required.' });
  }
  if (password && !isStrongPassword(password)) {
    return res.status(422).json({
      success: false,
      message: 'Password must be at least 8 characters with mixed case and a number.',
    });
  }
  if (!['Active', 'Inactive', 'Suspended'].includes(status)) {
    return res.status(422).json({ success: false, message: 'Invalid status.' });
  }
  if (!db.prepare('SELECT id FROM roles WHERE id = ?').get(roleId)) {
    return res.status(422).json({ success: false, message: 'Role not found.' });
  }
  const emailTaken = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(email, id);
  if (emailTaken) {
    return res.status(422).json({ success: false, message: 'Email is already in use by another account.' });
  }

  if (password) {
    db.prepare(
      "UPDATE users SET name = ?, email = ?, password = ?, role_id = ?, job_title = ?, department = ?, phone = ?, status = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(
      name,
      email,
      hashPassword(password),
      roleId,
      req.body?.job_title ? String(req.body.job_title).trim() : null,
      req.body?.department ? String(req.body.department).trim() : null,
      req.body?.phone ? String(req.body.phone).trim() : null,
      status,
      id
    );
  } else {
    db.prepare(
      "UPDATE users SET name = ?, email = ?, role_id = ?, job_title = ?, department = ?, phone = ?, status = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(
      name,
      email,
      roleId,
      req.body?.job_title ? String(req.body.job_title).trim() : null,
      req.body?.department ? String(req.body.department).trim() : null,
      req.body?.phone ? String(req.body.phone).trim() : null,
      status,
      id
    );
  }

  if (status !== 'Active') {
    db.prepare('DELETE FROM personal_access_tokens WHERE user_id = ?').run(id);
  }

  res.json({ success: true, user: loadUserWithRole(id) });
});

api.delete('/users/:id', requireAuth, requireModule('Users'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  if (req.authUser!.id === id) {
    return res.status(422).json({ success: false, message: 'You cannot delete your own account.' });
  }
  const existing = db.prepare('SELECT id FROM users WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ success: false, message: 'User not found.' });

  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  res.json({ success: true, message: 'User deleted.' });
});

// ---- Roles & Permissions ----
api.get('/roles', requireAuth, (req: AuthedRequest, res) => {
  const perms = req.authUser?.role?.permissions || [];
  const isSuper = req.authUser?.role?.slug === 'super-admin';
  if (!isSuper && !perms.includes('Roles & Permissions') && !perms.includes('Users')) {
    return res.status(403).json({ success: false, message: 'Access denied.' });
  }
  const rows = db
    .prepare(
      `SELECT r.*, (SELECT COUNT(*) FROM users u WHERE u.role_id = r.id) as users_count
       FROM roles r ORDER BY r.id ASC`
    )
    .all() as Record<string, unknown>[];
  res.json({ success: true, roles: rows.map((r) => parseRole(r)) });
});

api.post('/roles', requireAuth, requireModule('Roles & Permissions'), (req, res) => {
  const name = String(req.body?.name || '').trim();
  const description = String(req.body?.description || '').trim();
  const permissions = Array.isArray(req.body?.permissions) ? req.body.permissions.map(String) : [];

  if (!name) return res.status(422).json({ success: false, message: 'Role name is required.' });
  if (db.prepare('SELECT id FROM roles WHERE name = ? OR slug = ?').get(name, slugify(name))) {
    return res.status(422).json({ success: false, message: 'Role already exists.' });
  }

  const result = db
    .prepare('INSERT INTO roles (name, slug, description, permissions, is_system) VALUES (?, ?, ?, ?, 0)')
    .run(name, slugify(name), description, JSON.stringify(permissions));
  const row = db
    .prepare('SELECT r.*, 0 as users_count FROM roles r WHERE id = ?')
    .get(Number(result.lastInsertRowid)) as Record<string, unknown>;
  res.status(201).json({ success: true, role: parseRole(row) });
});

api.put('/roles/:id', requireAuth, requireModule('Roles & Permissions'), (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM roles WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) return res.status(404).json({ success: false, message: 'Role not found.' });
  if (existing.slug === 'super-admin') {
    return res.status(422).json({ success: false, message: 'Super Admin permissions cannot be restricted.' });
  }

  const name = String(req.body?.name || '').trim();
  const description = String(req.body?.description || '').trim();
  const permissions = Array.isArray(req.body?.permissions) ? req.body.permissions.map(String) : [];
  if (!name) return res.status(422).json({ success: false, message: 'Role name is required.' });

  const conflict = db.prepare('SELECT id FROM roles WHERE name = ? AND id != ?').get(name, id);
  if (conflict) return res.status(422).json({ success: false, message: 'Role name already exists.' });

  db.prepare("UPDATE roles SET name = ?, description = ?, permissions = ?, updated_at = datetime('now') WHERE id = ?").run(
    name,
    description,
    JSON.stringify(permissions),
    id
  );
  const updated = db
    .prepare('SELECT r.*, (SELECT COUNT(*) FROM users u WHERE u.role_id = r.id) as users_count FROM roles r WHERE id = ?')
    .get(id) as Record<string, unknown>;
  res.json({ success: true, role: parseRole(updated) });
});

api.delete('/roles/:id', requireAuth, requireModule('Roles & Permissions'), (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM roles WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) return res.status(404).json({ success: false, message: 'Role not found.' });
  if (Boolean(existing.is_system) || existing.slug === 'super-admin') {
    return res.status(422).json({ success: false, message: 'System roles cannot be deleted.' });
  }
  const hasUsers = db.prepare('SELECT 1 FROM users WHERE role_id = ? LIMIT 1').get(id);
  if (hasUsers) {
    return res.status(422).json({ success: false, message: 'Reassign users before deleting this role.' });
  }
  db.prepare('DELETE FROM roles WHERE id = ?').run(id);
  res.json({ success: true, message: 'Role deleted.' });
});

// ---- Clients ----
api.get('/clients', requireAuth, requireModule('Clients'), (_req, res) => {
  res.json({ success: true, clients: db.prepare('SELECT * FROM clients ORDER BY id DESC').all() });
});

api.post('/clients', requireAuth, requireModule('Clients'), (req, res) => {
  const name = String(req.body?.name || '').trim();
  const company = String(req.body?.company || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const phone = req.body?.phone ? String(req.body.phone).trim() : null;
  const country = String(req.body?.country || '').trim();
  const service = String(req.body?.service || '').trim();
  const assistant = String(req.body?.assistant || '').trim() || 'Unassigned';
  const currency = String(req.body?.currency || 'USD');
  const status = String(req.body?.status || 'Active');

  if (!name || !company || !isValidEmail(email) || !country || !service) {
    return res.status(422).json({ success: false, message: 'All required client fields must be filled.' });
  }
  if (db.prepare('SELECT id FROM clients WHERE email = ?').get(email)) {
    return res.status(422).json({ success: false, message: 'Client email already exists.' });
  }

  const r = db
    .prepare(
      'INSERT INTO clients (name, company, email, phone, country, service, assistant, currency, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(name, company, email, phone, country, service, assistant, currency, status);
  res.status(201).json({ success: true, client: db.prepare('SELECT * FROM clients WHERE id = ?').get(r.lastInsertRowid) });
});

api.put('/clients/:id', requireAuth, requireModule('Clients'), (req, res) => {
  const id = Number(req.params.id);
  if (!db.prepare('SELECT id FROM clients WHERE id = ?').get(id)) {
    return res.status(404).json({ success: false, message: 'Client not found.' });
  }
  const name = String(req.body?.name || '').trim();
  const company = String(req.body?.company || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const phone = req.body?.phone ? String(req.body.phone).trim() : null;
  const country = String(req.body?.country || '').trim();
  const service = String(req.body?.service || '').trim();
  const assistant = String(req.body?.assistant || '').trim() || 'Unassigned';
  const currency = String(req.body?.currency || 'USD');
  const status = String(req.body?.status || 'Active');

  if (!name || !company || !isValidEmail(email) || !country || !service) {
    return res.status(422).json({ success: false, message: 'Invalid client fields.' });
  }
  if (db.prepare('SELECT id FROM clients WHERE email = ? AND id != ?').get(email, id)) {
    return res.status(422).json({ success: false, message: 'Client email already in use.' });
  }

  db.prepare(
    "UPDATE clients SET name = ?, company = ?, email = ?, phone = ?, country = ?, service = ?, assistant = ?, currency = ?, status = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(name, company, email, phone, country, service, assistant, currency, status, id);
  res.json({ success: true, client: db.prepare('SELECT * FROM clients WHERE id = ?').get(id) });
});

api.delete('/clients/:id', requireAuth, requireModule('Clients'), (req, res) => {
  db.prepare('DELETE FROM clients WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true, message: 'Client deleted.' });
});

// ---- Leads ----
api.get('/leads', requireAuth, requireModule('Leads'), (_req, res) => {
  res.json({ success: true, leads: db.prepare('SELECT * FROM leads ORDER BY id DESC').all() });
});

api.post('/leads', requireAuth, requireModule('Leads'), (req, res) => {
  const name = String(req.body?.name || '').trim();
  const company = String(req.body?.company || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!name || !company || !isValidEmail(email)) {
    return res.status(422).json({ success: false, message: 'Name, company, and valid email are required.' });
  }
  const r = db
    .prepare('INSERT INTO leads (name, company, email, phone, country, source, status, value) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(
      name,
      company,
      email,
      req.body?.phone ? String(req.body.phone).trim() : null,
      req.body?.country ? String(req.body.country).trim() : null,
      String(req.body?.source || 'Website').trim(),
      String(req.body?.status || 'New'),
      Number(req.body?.value || 0)
    );
  res.status(201).json({ success: true, lead: db.prepare('SELECT * FROM leads WHERE id = ?').get(r.lastInsertRowid) });
});

api.put('/leads/:id', requireAuth, requireModule('Leads'), (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM leads WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ success: false, message: 'Lead not found.' });

  const name = String(req.body?.name || '').trim();
  const company = String(req.body?.company || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!name || !company || !isValidEmail(email)) {
    return res.status(422).json({ success: false, message: 'Invalid lead payload.' });
  }
  db.prepare(
    "UPDATE leads SET name = ?, company = ?, email = ?, phone = ?, country = ?, source = ?, status = ?, value = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(
    name,
    company,
    email,
    req.body?.phone ? String(req.body.phone).trim() : null,
    req.body?.country ? String(req.body.country).trim() : null,
    String(req.body?.source || 'Website').trim(),
    String(req.body?.status || 'New'),
    Number(req.body?.value || 0),
    id
  );
  res.json({ success: true, lead: db.prepare('SELECT * FROM leads WHERE id = ?').get(id) });
});

api.delete('/leads/:id', requireAuth, requireModule('Leads'), (req, res) => {
  db.prepare('DELETE FROM leads WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true, message: 'Lead deleted.' });
});

// ---- Projects ----
api.get('/projects', requireAuth, requireModule('Projects'), (_req, res) => {
  res.json({ success: true, projects: db.prepare('SELECT * FROM projects ORDER BY id DESC').all() });
});

api.post('/projects', requireAuth, requireModule('Projects'), (req, res) => {
  const name = String(req.body?.name || '').trim();
  const client = String(req.body?.client || '').trim();
  if (!name || !client) return res.status(422).json({ success: false, message: 'Project name and client required.' });
  const r = db
    .prepare(
      'INSERT INTO projects (client_id, name, client, description, start_date, deadline, progress, status, budget) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      req.body?.client_id ? Number(req.body.client_id) : null,
      name,
      client,
      req.body?.description ? String(req.body.description) : null,
      req.body?.start_date || null,
      req.body?.deadline || null,
      Number(req.body?.progress || 0),
      String(req.body?.status || 'Planning'),
      Number(req.body?.budget || 0)
    );
  res.status(201).json({ success: true, project: db.prepare('SELECT * FROM projects WHERE id = ?').get(r.lastInsertRowid) });
});

api.put('/projects/:id', requireAuth, requireModule('Projects'), (req, res) => {
  const id = Number(req.params.id);
  if (!db.prepare('SELECT id FROM projects WHERE id = ?').get(id)) {
    return res.status(404).json({ success: false, message: 'Project not found.' });
  }
  const name = String(req.body?.name || '').trim();
  const client = String(req.body?.client || '').trim();
  if (!name || !client) return res.status(422).json({ success: false, message: 'Project name and client required.' });
  db.prepare(
    "UPDATE projects SET client_id = ?, name = ?, client = ?, description = ?, start_date = ?, deadline = ?, progress = ?, status = ?, budget = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(
    req.body?.client_id ? Number(req.body.client_id) : null,
    name,
    client,
    req.body?.description ? String(req.body.description) : null,
    req.body?.start_date || null,
    req.body?.deadline || null,
    Number(req.body?.progress || 0),
    String(req.body?.status || 'Planning'),
    Number(req.body?.budget || 0),
    id
  );
  res.json({ success: true, project: db.prepare('SELECT * FROM projects WHERE id = ?').get(id) });
});

api.delete('/projects/:id', requireAuth, requireModule('Projects'), (req, res) => {
  db.prepare('DELETE FROM projects WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true, message: 'Project deleted.' });
});

// ---- Tasks ----
api.get('/tasks', requireAuth, requireModule('Tasks'), (_req, res) => {
  res.json({ success: true, tasks: db.prepare('SELECT * FROM tasks ORDER BY id DESC').all() });
});

api.post('/tasks', requireAuth, requireModule('Tasks'), (req, res) => {
  const title = String(req.body?.title || '').trim();
  if (!title) return res.status(422).json({ success: false, message: 'Task title is required.' });
  const r = db
    .prepare(
      'INSERT INTO tasks (project_id, client_id, title, description, client, assigned_to, priority, status, due_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      req.body?.project_id ? Number(req.body.project_id) : null,
      req.body?.client_id ? Number(req.body.client_id) : null,
      title,
      req.body?.description ? String(req.body.description) : null,
      req.body?.client ? String(req.body.client) : null,
      req.body?.assigned_to ? String(req.body.assigned_to) : null,
      String(req.body?.priority || 'Medium'),
      String(req.body?.status || 'To Do'),
      req.body?.due_date || null
    );
  res.status(201).json({ success: true, task: db.prepare('SELECT * FROM tasks WHERE id = ?').get(r.lastInsertRowid) });
});

api.put('/tasks/:id', requireAuth, requireModule('Tasks'), (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as
    | Record<string, string | number | null>
    | undefined;
  if (!existing) return res.status(404).json({ success: false, message: 'Task not found.' });

  db.prepare(
    "UPDATE tasks SET project_id = ?, client_id = ?, title = ?, description = ?, client = ?, assigned_to = ?, priority = ?, status = ?, due_date = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(
    req.body?.project_id !== undefined ? (req.body.project_id ? Number(req.body.project_id) : null) : existing.project_id,
    req.body?.client_id !== undefined ? (req.body.client_id ? Number(req.body.client_id) : null) : existing.client_id,
    req.body?.title ? String(req.body.title).trim() : existing.title,
    req.body?.description !== undefined ? (req.body.description ? String(req.body.description) : null) : existing.description,
    req.body?.client !== undefined ? (req.body.client ? String(req.body.client) : null) : existing.client,
    req.body?.assigned_to !== undefined ? (req.body.assigned_to ? String(req.body.assigned_to) : null) : existing.assigned_to,
    req.body?.priority ? String(req.body.priority) : existing.priority,
    req.body?.status ? String(req.body.status) : existing.status,
    req.body?.due_date !== undefined ? (req.body.due_date ? String(req.body.due_date) : null) : existing.due_date,
    id
  );
  res.json({ success: true, task: db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) });
});

api.delete('/tasks/:id', requireAuth, requireModule('Tasks'), (req, res) => {
  db.prepare('DELETE FROM tasks WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true, message: 'Task deleted.' });
});

// ---- Employees ----
api.get('/employees', requireAuth, requireModule('Employees'), (_req, res) => {
  res.json({ success: true, employees: db.prepare('SELECT * FROM employees ORDER BY id DESC').all() });
});

api.post('/employees', requireAuth, requireModule('Employees'), (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const role = String(req.body?.role || '').trim();
  const department = String(req.body?.department || 'Operations').trim();
  if (!name || !isValidEmail(email) || !role) {
    return res.status(422).json({ success: false, message: 'Name, email, and role are required.' });
  }
  if (db.prepare('SELECT id FROM employees WHERE email = ?').get(email)) {
    return res.status(422).json({ success: false, message: 'Employee email already exists.' });
  }
  const maxId = Number((db.prepare('SELECT COALESCE(MAX(id), 0) as m FROM employees').get() as { m: number }).m);
  const code = `VE-EMP-${String(maxId + 1).padStart(3, '0')}`;

  const r = db
    .prepare(
      'INSERT INTO employees (employee_code, name, email, phone, role, department, employment_type, payment_type, currency, pay_rate, start_date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      code,
      name,
      email,
      req.body?.phone ? String(req.body.phone).trim() : null,
      role,
      department,
      String(req.body?.employment_type || 'Full-time'),
      String(req.body?.payment_type || 'Hourly'),
      String(req.body?.currency || 'USD'),
      Number(req.body?.pay_rate || 0),
      req.body?.start_date || null,
      String(req.body?.status || 'Active')
    );
  res.status(201).json({ success: true, employee: db.prepare('SELECT * FROM employees WHERE id = ?').get(r.lastInsertRowid) });
});

api.put('/employees/:id', requireAuth, requireModule('Employees'), (req, res) => {
  const id = Number(req.params.id);
  if (!db.prepare('SELECT id FROM employees WHERE id = ?').get(id)) {
    return res.status(404).json({ success: false, message: 'Employee not found.' });
  }
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const role = String(req.body?.role || '').trim();
  if (!name || !isValidEmail(email) || !role) {
    return res.status(422).json({ success: false, message: 'Valid employee fields required.' });
  }
  if (db.prepare('SELECT id FROM employees WHERE email = ? AND id != ?').get(email, id)) {
    return res.status(422).json({ success: false, message: 'Employee email already in use.' });
  }

  db.prepare(
    "UPDATE employees SET name = ?, email = ?, phone = ?, role = ?, department = ?, employment_type = ?, payment_type = ?, currency = ?, pay_rate = ?, start_date = ?, status = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(
    name,
    email,
    req.body?.phone ? String(req.body.phone).trim() : null,
    role,
    String(req.body?.department || 'Operations').trim(),
    String(req.body?.employment_type || 'Full-time'),
    String(req.body?.payment_type || 'Hourly'),
    String(req.body?.currency || 'USD'),
    Number(req.body?.pay_rate || 0),
    req.body?.start_date || null,
    String(req.body?.status || 'Active'),
    id
  );
  res.json({ success: true, employee: db.prepare('SELECT * FROM employees WHERE id = ?').get(id) });
});

api.delete('/employees/:id', requireAuth, requireModule('Employees'), (req, res) => {
  db.prepare('DELETE FROM employees WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true, message: 'Employee deleted.' });
});

// ---- Attendances & Leaves ----
api.get('/attendances', requireAuth, requireModule('Attendance'), (_req, res) => {
  res.json({ success: true, attendances: db.prepare('SELECT * FROM attendances ORDER BY date DESC').all() });
});

api.post('/attendances', requireAuth, requireModule('Attendance'), (req, res) => {
  const employeeId = Number(req.body?.employee_id);
  const date = String(req.body?.date || '');
  const status = String(req.body?.status || 'Present');
  if (!employeeId || !date) return res.status(422).json({ success: false, message: 'Employee and date required.' });
  if (db.prepare('SELECT id FROM attendances WHERE employee_id = ? AND date = ?').get(employeeId, date)) {
    return res.status(422).json({ success: false, message: 'Attendance for this employee and date already exists.' });
  }
  const r = db
    .prepare('INSERT INTO attendances (employee_id, date, status, check_in, check_out, notes) VALUES (?, ?, ?, ?, ?, ?)')
    .run(employeeId, date, status, req.body?.check_in || null, req.body?.check_out || null, req.body?.notes || null);
  res.status(201).json({ success: true, attendance: db.prepare('SELECT * FROM attendances WHERE id = ?').get(r.lastInsertRowid) });
});

api.put('/attendances/:id', requireAuth, requireModule('Attendance'), (req, res) => {
  const id = Number(req.params.id);
  if (!db.prepare('SELECT id FROM attendances WHERE id = ?').get(id)) {
    return res.status(404).json({ success: false, message: 'Attendance record not found.' });
  }
  db.prepare(
    "UPDATE attendances SET employee_id = ?, date = ?, status = ?, check_in = ?, check_out = ?, notes = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(
    Number(req.body?.employee_id),
    String(req.body?.date),
    String(req.body?.status || 'Present'),
    req.body?.check_in || null,
    req.body?.check_out || null,
    req.body?.notes || null,
    id
  );
  res.json({ success: true, attendance: db.prepare('SELECT * FROM attendances WHERE id = ?').get(id) });
});

api.delete('/attendances/:id', requireAuth, requireModule('Attendance'), (req, res) => {
  db.prepare('DELETE FROM attendances WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true, message: 'Attendance deleted.' });
});

api.get('/leaves', requireAuth, requireModule('Attendance'), (_req, res) => {
  res.json({ success: true, leaves: db.prepare('SELECT * FROM leave_requests ORDER BY id DESC').all() });
});

api.post('/leaves', requireAuth, requireModule('Attendance'), (req, res) => {
  const employeeId = Number(req.body?.employee_id);
  const leaveType = String(req.body?.leave_type || '').trim();
  const startDate = String(req.body?.start_date || '');
  const endDate = String(req.body?.end_date || '');
  if (!employeeId || !leaveType || !startDate || !endDate || endDate < startDate) {
    return res.status(422).json({ success: false, message: 'Valid leave details and dates are required.' });
  }
  const r = db
    .prepare("INSERT INTO leave_requests (employee_id, leave_type, start_date, end_date, reason, status) VALUES (?, ?, ?, ?, ?, 'Pending')")
    .run(employeeId, leaveType, startDate, endDate, req.body?.reason || null);
  res.status(201).json({ success: true, leave: db.prepare('SELECT * FROM leave_requests WHERE id = ?').get(r.lastInsertRowid) });
});

api.put('/leaves/:id', requireAuth, requireModule('Attendance'), (req: AuthedRequest, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM leave_requests WHERE id = ?').get(id) as
    | Record<string, string | number | null>
    | undefined;
  if (!existing) return res.status(404).json({ success: false, message: 'Leave request not found.' });

  const status = req.body?.status ? String(req.body.status) : String(existing.status);
  const reviewedBy = req.body?.status ? req.authUser!.id : existing.reviewed_by;
  db.prepare(
    "UPDATE leave_requests SET employee_id = ?, leave_type = ?, start_date = ?, end_date = ?, reason = ?, status = ?, reviewed_by = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(
    req.body?.employee_id ? Number(req.body.employee_id) : existing.employee_id,
    req.body?.leave_type ? String(req.body.leave_type) : existing.leave_type,
    req.body?.start_date ? String(req.body.start_date) : existing.start_date,
    req.body?.end_date ? String(req.body.end_date) : existing.end_date,
    req.body?.reason !== undefined ? (req.body.reason ? String(req.body.reason) : null) : existing.reason,
    status,
    reviewedBy,
    id
  );
  res.json({ success: true, leave: db.prepare('SELECT * FROM leave_requests WHERE id = ?').get(id) });
});

api.delete('/leaves/:id', requireAuth, requireModule('Attendance'), (req, res) => {
  db.prepare('DELETE FROM leave_requests WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true, message: 'Leave request deleted.' });
});

// ---- Performance Reviews ----
function loadReview(id: number) {
  const r = db.prepare('SELECT * FROM performance_reviews WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!r) return null;
  const employee = db.prepare('SELECT id, name, role, department, employee_code FROM employees WHERE id = ?').get(Number(r.employee_id));
  return { ...r, employee: employee || null };
}

api.get('/performance-reviews', requireAuth, requireModule('Performance'), (_req, res) => {
  const rows = db.prepare('SELECT id FROM performance_reviews ORDER BY review_date DESC').all() as { id: number }[];
  res.json({ success: true, reviews: rows.map((r) => loadReview(r.id)) });
});

api.post('/performance-reviews', requireAuth, requireModule('Performance'), (req, res) => {
  const r = db
    .prepare(
      'INSERT INTO performance_reviews (employee_id, review_date, period, productivity, quality, attendance, communication, goals, feedback, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      Number(req.body?.employee_id),
      String(req.body?.review_date),
      String(req.body?.period || 'Monthly'),
      Number(req.body?.productivity || 0),
      Number(req.body?.quality || 0),
      Number(req.body?.attendance || 0),
      Number(req.body?.communication || 0),
      req.body?.goals || null,
      req.body?.feedback || null,
      String(req.body?.status || 'In Progress')
    );
  res.status(201).json({ success: true, review: loadReview(Number(r.lastInsertRowid)) });
});

api.put('/performance-reviews/:id', requireAuth, requireModule('Performance'), (req, res) => {
  const id = Number(req.params.id);
  if (!db.prepare('SELECT id FROM performance_reviews WHERE id = ?').get(id)) {
    return res.status(404).json({ success: false, message: 'Review not found.' });
  }
  db.prepare(
    "UPDATE performance_reviews SET employee_id = ?, review_date = ?, period = ?, productivity = ?, quality = ?, attendance = ?, communication = ?, goals = ?, feedback = ?, status = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(
    Number(req.body?.employee_id),
    String(req.body?.review_date),
    String(req.body?.period || 'Monthly'),
    Number(req.body?.productivity || 0),
    Number(req.body?.quality || 0),
    Number(req.body?.attendance || 0),
    Number(req.body?.communication || 0),
    req.body?.goals || null,
    req.body?.feedback || null,
    String(req.body?.status || 'In Progress'),
    id
  );
  res.json({ success: true, review: loadReview(id) });
});

api.delete('/performance-reviews/:id', requireAuth, requireModule('Performance'), (req, res) => {
  db.prepare('DELETE FROM performance_reviews WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true, message: 'Review deleted.' });
});

// ---- Time Entries ----
api.get('/time-entries', requireAuth, requireModule('Time Tracking'), (_req, res) => {
  const rows = db.prepare('SELECT * FROM time_entries ORDER BY date DESC, id DESC').all() as Record<string, unknown>[];
  res.json({ success: true, time_entries: rows.map((t) => ({ ...t, billable: Boolean(t.billable) })) });
});

api.post('/time-entries', requireAuth, requireModule('Time Tracking'), (req: AuthedRequest, res) => {
  const employee = String(req.body?.employee || '').trim();
  const hours = Number(req.body?.hours || 0);
  if (!employee || hours <= 0) {
    return res.status(422).json({ success: false, message: 'Employee and positive hours required.' });
  }
  const r = db
    .prepare(
      'INSERT INTO time_entries (user_id, employee, client, project, date, start_time, end_time, hours, billable, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      req.authUser!.id,
      employee,
      req.body?.client || null,
      req.body?.project || null,
      String(req.body?.date),
      req.body?.start_time || null,
      req.body?.end_time || null,
      hours,
      req.body?.billable === false ? 0 : 1,
      req.body?.notes || null
    );
  const row = db.prepare('SELECT * FROM time_entries WHERE id = ?').get(r.lastInsertRowid) as Record<string, unknown>;
  res.status(201).json({ success: true, time_entry: { ...row, billable: Boolean(row.billable) } });
});

api.put('/time-entries/:id', requireAuth, requireModule('Time Tracking'), (req, res) => {
  const id = Number(req.params.id);
  if (!db.prepare('SELECT id FROM time_entries WHERE id = ?').get(id)) {
    return res.status(404).json({ success: false, message: 'Time entry not found.' });
  }
  db.prepare(
    "UPDATE time_entries SET employee = ?, client = ?, project = ?, date = ?, start_time = ?, end_time = ?, hours = ?, billable = ?, notes = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(
    String(req.body?.employee || '').trim(),
    req.body?.client || null,
    req.body?.project || null,
    String(req.body?.date),
    req.body?.start_time || null,
    req.body?.end_time || null,
    Number(req.body?.hours || 0),
    req.body?.billable === false ? 0 : 1,
    req.body?.notes || null,
    id
  );
  const row = db.prepare('SELECT * FROM time_entries WHERE id = ?').get(id) as Record<string, unknown>;
  res.json({ success: true, time_entry: { ...row, billable: Boolean(row.billable) } });
});

api.delete('/time-entries/:id', requireAuth, requireModule('Time Tracking'), (req, res) => {
  db.prepare('DELETE FROM time_entries WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true, message: 'Time entry deleted.' });
});

// ---- Calendar Events ----
api.get('/calendar-events', requireAuth, requireModule('Calendar'), (_req, res) => {
  res.json({ success: true, events: db.prepare('SELECT * FROM calendar_events ORDER BY date ASC, time ASC').all() });
});

api.post('/calendar-events', requireAuth, requireModule('Calendar'), (req: AuthedRequest, res) => {
  const title = String(req.body?.title || '').trim();
  if (!title) return res.status(422).json({ success: false, message: 'Event title required.' });
  const r = db
    .prepare(
      'INSERT INTO calendar_events (created_by, title, type, date, time, end_time, client, employee, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      req.authUser!.id,
      title,
      String(req.body?.type || 'Meeting'),
      String(req.body?.date),
      String(req.body?.time || '09:00'),
      String(req.body?.end_time || '10:00'),
      req.body?.client || null,
      req.body?.employee || null,
      req.body?.notes || null
    );
  res.status(201).json({ success: true, event: db.prepare('SELECT * FROM calendar_events WHERE id = ?').get(r.lastInsertRowid) });
});

api.put('/calendar-events/:id', requireAuth, requireModule('Calendar'), (req, res) => {
  const id = Number(req.params.id);
  if (!db.prepare('SELECT id FROM calendar_events WHERE id = ?').get(id)) {
    return res.status(404).json({ success: false, message: 'Event not found.' });
  }
  db.prepare(
    "UPDATE calendar_events SET title = ?, type = ?, date = ?, time = ?, end_time = ?, client = ?, employee = ?, notes = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(
    String(req.body?.title || '').trim(),
    String(req.body?.type || 'Meeting'),
    String(req.body?.date),
    String(req.body?.time || '09:00'),
    String(req.body?.end_time || '10:00'),
    req.body?.client || null,
    req.body?.employee || null,
    req.body?.notes || null,
    id
  );
  res.json({ success: true, event: db.prepare('SELECT * FROM calendar_events WHERE id = ?').get(id) });
});

api.delete('/calendar-events/:id', requireAuth, requireModule('Calendar'), (req, res) => {
  db.prepare('DELETE FROM calendar_events WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true, message: 'Calendar event deleted.' });
});

// ---- Invoices ----
api.get('/invoices', requireAuth, requireModule('Invoices'), (_req, res) => {
  res.json({ success: true, invoices: db.prepare('SELECT * FROM invoices ORDER BY id DESC').all() });
});

api.post('/invoices', requireAuth, requireModule('Invoices'), (req, res) => {
  const client = String(req.body?.client || '').trim();
  const service = String(req.body?.service || '').trim();
  const quantity = Number(req.body?.quantity || 1);
  const rate = Number(req.body?.rate || 0);
  const tax = Number(req.body?.tax || 0);
  if (!client || !service) return res.status(422).json({ success: false, message: 'Client and service are required.' });

  const subtotal = quantity * rate;
  const total = Number((subtotal + (subtotal * tax) / 100).toFixed(2));
  const maxId = Number((db.prepare('SELECT COALESCE(MAX(id), 0) as m FROM invoices').get() as { m: number }).m);
  const invoiceNumber = req.body?.invoice_number ? String(req.body.invoice_number).trim() : `INV-${1001 + maxId}`;

  const r = db
    .prepare(
      'INSERT INTO invoices (invoice_number, client_id, client, email, date, due_date, currency, service, quantity, rate, tax, total, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      invoiceNumber,
      req.body?.client_id ? Number(req.body.client_id) : null,
      client,
      req.body?.email || null,
      String(req.body?.date),
      String(req.body?.due_date),
      String(req.body?.currency || 'USD'),
      service,
      quantity,
      rate,
      tax,
      total,
      String(req.body?.status || 'Draft'),
      req.body?.notes || null
    );
  res.status(201).json({ success: true, invoice: db.prepare('SELECT * FROM invoices WHERE id = ?').get(r.lastInsertRowid) });
});

api.put('/invoices/:id', requireAuth, requireModule('Invoices'), (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id) as
    | Record<string, string | number | null>
    | undefined;
  if (!existing) return res.status(404).json({ success: false, message: 'Invoice not found.' });

  const quantity = Number(req.body?.quantity ?? existing.quantity);
  const rate = Number(req.body?.rate ?? existing.rate);
  const tax = Number(req.body?.tax ?? existing.tax);
  const subtotal = quantity * rate;
  const total = Number((subtotal + (subtotal * tax) / 100).toFixed(2));

  db.prepare(
    "UPDATE invoices SET invoice_number = ?, client_id = ?, client = ?, email = ?, date = ?, due_date = ?, currency = ?, service = ?, quantity = ?, rate = ?, tax = ?, total = ?, status = ?, notes = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(
    String(req.body?.invoice_number || existing.invoice_number),
    req.body?.client_id !== undefined ? (req.body.client_id ? Number(req.body.client_id) : null) : existing.client_id,
    String(req.body?.client || existing.client),
    req.body?.email !== undefined ? (req.body.email ? String(req.body.email) : null) : existing.email,
    String(req.body?.date || existing.date),
    String(req.body?.due_date || existing.due_date),
    String(req.body?.currency || existing.currency),
    String(req.body?.service || existing.service),
    quantity,
    rate,
    tax,
    total,
    String(req.body?.status || existing.status),
    req.body?.notes !== undefined ? (req.body.notes ? String(req.body.notes) : null) : existing.notes,
    id
  );
  res.json({ success: true, invoice: db.prepare('SELECT * FROM invoices WHERE id = ?').get(id) });
});

api.delete('/invoices/:id', requireAuth, requireModule('Invoices'), (req, res) => {
  db.prepare('DELETE FROM invoices WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true, message: 'Invoice deleted.' });
});

// ---- Payments ----
api.get('/payments', requireAuth, requireModule('Payments'), (_req, res) => {
  res.json({ success: true, payments: db.prepare('SELECT * FROM payments ORDER BY date DESC, id DESC').all() });
});

api.post('/payments', requireAuth, requireModule('Payments'), (req, res) => {
  const client = String(req.body?.client || '').trim();
  const amount = Number(req.body?.amount || 0);
  if (!client || amount <= 0) return res.status(422).json({ success: false, message: 'Client and amount required.' });
  const maxId = Number((db.prepare('SELECT COALESCE(MAX(id), 0) as m FROM payments').get() as { m: number }).m);
  const txnId = req.body?.transaction_id ? String(req.body.transaction_id).trim() : `TXN-${1001 + maxId}`;

  const r = db
    .prepare(
      'INSERT INTO payments (transaction_id, client_id, client, invoice_number, date, amount, currency, method, status, reference, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      txnId,
      req.body?.client_id ? Number(req.body.client_id) : null,
      client,
      req.body?.invoice_number || null,
      String(req.body?.date),
      amount,
      String(req.body?.currency || 'USD'),
      String(req.body?.method || 'Bank Transfer'),
      String(req.body?.status || 'Pending'),
      req.body?.reference || null,
      req.body?.notes || null
    );
  res.status(201).json({ success: true, payment: db.prepare('SELECT * FROM payments WHERE id = ?').get(r.lastInsertRowid) });
});

api.put('/payments/:id', requireAuth, requireModule('Payments'), (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM payments WHERE id = ?').get(id) as
    | Record<string, string | number | null>
    | undefined;
  if (!existing) return res.status(404).json({ success: false, message: 'Payment not found.' });

  db.prepare(
    "UPDATE payments SET client_id = ?, client = ?, invoice_number = ?, date = ?, amount = ?, currency = ?, method = ?, status = ?, reference = ?, notes = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(
    req.body?.client_id !== undefined ? (req.body.client_id ? Number(req.body.client_id) : null) : existing.client_id,
    String(req.body?.client || existing.client),
    req.body?.invoice_number !== undefined ? (req.body.invoice_number ? String(req.body.invoice_number) : null) : existing.invoice_number,
    String(req.body?.date || existing.date),
    Number(req.body?.amount ?? existing.amount),
    String(req.body?.currency || existing.currency),
    String(req.body?.method || existing.method),
    String(req.body?.status || existing.status),
    req.body?.reference !== undefined ? (req.body.reference ? String(req.body.reference) : null) : existing.reference,
    req.body?.notes !== undefined ? (req.body.notes ? String(req.body.notes) : null) : existing.notes,
    id
  );
  res.json({ success: true, payment: db.prepare('SELECT * FROM payments WHERE id = ?').get(id) });
});

api.delete('/payments/:id', requireAuth, requireModule('Payments'), (req, res) => {
  db.prepare('DELETE FROM payments WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true, message: 'Payment deleted.' });
});

// ---- Expenses ----
api.get('/expenses', requireAuth, requireModule('Expenses'), (_req, res) => {
  res.json({ success: true, expenses: db.prepare('SELECT * FROM expenses ORDER BY date DESC, id DESC').all() });
});

api.post('/expenses', requireAuth, requireModule('Expenses'), (req, res) => {
  const title = String(req.body?.title || '').trim();
  const amount = Number(req.body?.amount || 0);
  if (!title || amount <= 0) return res.status(422).json({ success: false, message: 'Title and positive amount required.' });
  const r = db
    .prepare('INSERT INTO expenses (title, category, amount, currency, date, method, notes) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(
      title,
      String(req.body?.category || 'Other'),
      amount,
      String(req.body?.currency || 'USD'),
      String(req.body?.date),
      String(req.body?.method || 'Bank Transfer'),
      req.body?.notes || null
    );
  res.status(201).json({ success: true, expense: db.prepare('SELECT * FROM expenses WHERE id = ?').get(r.lastInsertRowid) });
});

api.put('/expenses/:id', requireAuth, requireModule('Expenses'), (req, res) => {
  const id = Number(req.params.id);
  if (!db.prepare('SELECT id FROM expenses WHERE id = ?').get(id)) {
    return res.status(404).json({ success: false, message: 'Expense not found.' });
  }
  db.prepare(
    "UPDATE expenses SET title = ?, category = ?, amount = ?, currency = ?, date = ?, method = ?, notes = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(
    String(req.body?.title || '').trim(),
    String(req.body?.category || 'Other'),
    Number(req.body?.amount || 0),
    String(req.body?.currency || 'USD'),
    String(req.body?.date),
    String(req.body?.method || 'Bank Transfer'),
    req.body?.notes || null,
    id
  );
  res.json({ success: true, expense: db.prepare('SELECT * FROM expenses WHERE id = ?').get(id) });
});

api.delete('/expenses/:id', requireAuth, requireModule('Expenses'), (req, res) => {
  db.prepare('DELETE FROM expenses WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true, message: 'Expense deleted.' });
});

// ---- Payroll & Salary Slips ----
api.get('/payrolls', requireAuth, requireModule('Payroll'), (_req, res) => {
  res.json({ success: true, payrolls: db.prepare('SELECT * FROM payrolls ORDER BY month DESC, id DESC').all() });
});

api.post('/payrolls', requireAuth, requireModule('Payroll'), (req, res) => {
  const basic = Number(req.body?.basic_salary || 0);
  const bonus = Number(req.body?.bonus || 0);
  const deductions = Number(req.body?.deductions || 0);
  const net = Number((basic + bonus - deductions).toFixed(2));
  const r = db
    .prepare(
      'INSERT INTO payrolls (employee_id, employee_name, month, salary_type, basic_salary, bonus, deductions, net_salary, currency, payment_date, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      req.body?.employee_id ? Number(req.body.employee_id) : null,
      String(req.body?.employee_name || '').trim(),
      String(req.body?.month),
      String(req.body?.salary_type || 'Monthly'),
      basic,
      bonus,
      deductions,
      net,
      String(req.body?.currency || 'INR'),
      req.body?.payment_date || null,
      String(req.body?.status || 'Pending'),
      req.body?.notes || null
    );
  res.status(201).json({ success: true, payroll: db.prepare('SELECT * FROM payrolls WHERE id = ?').get(r.lastInsertRowid) });
});

api.put('/payrolls/:id', requireAuth, requireModule('Payroll'), (req, res) => {
  const id = Number(req.params.id);
  if (!db.prepare('SELECT id FROM payrolls WHERE id = ?').get(id)) {
    return res.status(404).json({ success: false, message: 'Payroll record not found.' });
  }
  const basic = Number(req.body?.basic_salary || 0);
  const bonus = Number(req.body?.bonus || 0);
  const deductions = Number(req.body?.deductions || 0);
  const net = Number((basic + bonus - deductions).toFixed(2));
  db.prepare(
    "UPDATE payrolls SET employee_id = ?, employee_name = ?, month = ?, salary_type = ?, basic_salary = ?, bonus = ?, deductions = ?, net_salary = ?, currency = ?, payment_date = ?, status = ?, notes = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(
    req.body?.employee_id ? Number(req.body.employee_id) : null,
    String(req.body?.employee_name || '').trim(),
    String(req.body?.month),
    String(req.body?.salary_type || 'Monthly'),
    basic,
    bonus,
    deductions,
    net,
    String(req.body?.currency || 'INR'),
    req.body?.payment_date || null,
    String(req.body?.status || 'Pending'),
    req.body?.notes || null,
    id
  );
  res.json({ success: true, payroll: db.prepare('SELECT * FROM payrolls WHERE id = ?').get(id) });
});

api.delete('/payrolls/:id', requireAuth, requireModule('Payroll'), (req, res) => {
  db.prepare('DELETE FROM payrolls WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true, message: 'Payroll deleted.' });
});

api.get('/salary-slips', requireAuth, requireModule('Salary Slip Generator'), (_req, res) => {
  res.json({ success: true, salary_slips: db.prepare('SELECT * FROM salary_slips ORDER BY id DESC').all() });
});

api.post('/salary-slips', requireAuth, requireModule('Salary Slip Generator'), (req, res) => {
  const basic = Number(req.body?.basic_salary || 0);
  const hra = Number(req.body?.hra || 0);
  const allowances = Number(req.body?.allowances || 0);
  const bonus = Number(req.body?.bonus || 0);
  const deductions = Number(req.body?.deductions || 0);
  const tax = Number(req.body?.tax || 0);
  const gross = Number((basic + hra + allowances + bonus).toFixed(2));
  const totalDed = Number((deductions + tax).toFixed(2));
  const net = Number((gross - totalDed).toFixed(2));

  const r = db
    .prepare(
      'INSERT INTO salary_slips (employee_id, employee_code, employee_name, designation, department, month, working_days, paid_days, basic_salary, hra, allowances, bonus, deductions, tax, gross_salary, total_deductions, net_salary, payment_date, currency, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      req.body?.employee_id ? Number(req.body.employee_id) : null,
      req.body?.employee_code || null,
      String(req.body?.employee_name || '').trim(),
      req.body?.designation || null,
      req.body?.department || null,
      String(req.body?.month),
      Number(req.body?.working_days || 30),
      Number(req.body?.paid_days || 30),
      basic,
      hra,
      allowances,
      bonus,
      deductions,
      tax,
      gross,
      totalDed,
      net,
      req.body?.payment_date || null,
      String(req.body?.currency || 'INR'),
      req.body?.notes || null
    );
  res.status(201).json({ success: true, salary_slip: db.prepare('SELECT * FROM salary_slips WHERE id = ?').get(r.lastInsertRowid) });
});

api.delete('/salary-slips/:id', requireAuth, requireModule('Salary Slip Generator'), (req, res) => {
  db.prepare('DELETE FROM salary_slips WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true, message: 'Salary slip deleted.' });
});

// ---- Documents ----
api.get('/documents', requireAuth, requireModule('Documents'), (_req, res) => {
  res.json({ success: true, documents: db.prepare('SELECT * FROM documents ORDER BY id DESC').all() });
});

api.post('/documents', requireAuth, requireModule('Documents'), (req, res) => {
  const dataUrl = req.body?.data_url ? String(req.body.data_url) : null;
  if (
    dataUrl &&
    !/^data:(application\/pdf|image\/(png|jpeg|jpg|webp|gif)|text\/plain|application\/vnd\.openxmlformats)/i.test(dataUrl)
  ) {
    return res.status(422).json({ success: false, message: 'Unsupported file encoding.' });
  }
  const r = db
    .prepare(
      'INSERT INTO documents (client_id, employee_id, name, category, client, project, file_name, file_type, file_size, size_bytes, upload_date, data_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      req.body?.client_id ? Number(req.body.client_id) : null,
      req.body?.employee_id ? Number(req.body.employee_id) : null,
      String(req.body?.name || '').trim(),
      String(req.body?.category || 'General'),
      req.body?.client || null,
      req.body?.project || null,
      String(req.body?.file_name || 'document'),
      String(req.body?.file_type || 'File'),
      String(req.body?.file_size || '0 KB'),
      Number(req.body?.size_bytes || 0),
      String(req.body?.upload_date || new Date().toISOString().slice(0, 10)),
      dataUrl
    );
  res.status(201).json({ success: true, document: db.prepare('SELECT * FROM documents WHERE id = ?').get(r.lastInsertRowid) });
});

api.delete('/documents/:id', requireAuth, requireModule('Documents'), (req, res) => {
  db.prepare('DELETE FROM documents WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true, message: 'Document deleted.' });
});

// ---- Notifications ----
api.get('/notifications', requireAuth, requireModule('Notifications'), (_req, res) => {
  const rows = db.prepare('SELECT * FROM notifications ORDER BY id DESC').all() as Record<string, unknown>[];
  res.json({ success: true, notifications: rows.map((n) => ({ ...n, read: Boolean(n.read) })) });
});

api.post('/notifications', requireAuth, requireModule('Notifications'), (req: AuthedRequest, res) => {
  const r = db
    .prepare('INSERT INTO notifications (user_id, title, message, type, read) VALUES (?, ?, ?, ?, 0)')
    .run(req.authUser!.id, String(req.body?.title || '').trim(), String(req.body?.message || ''), String(req.body?.type || 'System'));
  const row = db.prepare('SELECT * FROM notifications WHERE id = ?').get(r.lastInsertRowid) as Record<string, unknown>;
  res.status(201).json({ success: true, notification: { ...row, read: Boolean(row.read) } });
});

api.post('/notifications/read-all', requireAuth, requireModule('Notifications'), (_req, res) => {
  db.prepare("UPDATE notifications SET read = 1, updated_at = datetime('now') WHERE read = 0").run();
  res.json({ success: true, message: 'All notifications marked as read.' });
});

api.delete('/notifications/clear', requireAuth, requireModule('Notifications'), (_req, res) => {
  db.prepare('DELETE FROM notifications').run();
  res.json({ success: true, message: 'All notifications cleared.' });
});

api.put('/notifications/:id', requireAuth, requireModule('Notifications'), (req, res) => {
  const id = Number(req.params.id);
  db.prepare("UPDATE notifications SET read = ?, updated_at = datetime('now') WHERE id = ?").run(req.body?.read ? 1 : 0, id);
  const row = db.prepare('SELECT * FROM notifications WHERE id = ?').get(id) as Record<string, unknown>;
  res.json({ success: true, notification: { ...row, read: Boolean(row.read) } });
});

api.delete('/notifications/:id', requireAuth, requireModule('Notifications'), (req, res) => {
  db.prepare('DELETE FROM notifications WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true, message: 'Notification deleted.' });
});

// ---- Support Tickets ----
function loadTicket(id: number) {
  const ticket = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!ticket) return null;
  const replies = db.prepare('SELECT * FROM ticket_replies WHERE ticket_id = ? ORDER BY id ASC').all(id);
  return { ...ticket, replies };
}

api.get('/support-tickets', requireAuth, requireModule('Support Tickets'), (_req, res) => {
  const rows = db.prepare('SELECT id FROM support_tickets ORDER BY id DESC').all() as { id: number }[];
  res.json({ success: true, tickets: rows.map((r) => loadTicket(r.id)) });
});

api.post('/support-tickets', requireAuth, requireModule('Support Tickets'), (req, res) => {
  const r = db
    .prepare(
      'INSERT INTO support_tickets (client_id, client, subject, category, priority, status, description) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      req.body?.client_id ? Number(req.body.client_id) : null,
      req.body?.client || null,
      String(req.body?.subject || '').trim(),
      String(req.body?.category || 'General Support'),
      String(req.body?.priority || 'Medium'),
      String(req.body?.status || 'Open'),
      String(req.body?.description || '')
    );
  res.status(201).json({ success: true, ticket: loadTicket(Number(r.lastInsertRowid)) });
});

api.put('/support-tickets/:id', requireAuth, requireModule('Support Tickets'), (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) return res.status(404).json({ success: false, message: 'Ticket not found.' });

  db.prepare(
    "UPDATE support_tickets SET status = ?, priority = ?, subject = ?, description = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(
    String(req.body?.status || existing.status),
    String(req.body?.priority || existing.priority),
    String(req.body?.subject || existing.subject),
    String(req.body?.description || existing.description),
    id
  );
  res.json({ success: true, ticket: loadTicket(id) });
});

api.post('/support-tickets/:id/replies', requireAuth, requireModule('Support Tickets'), (req: AuthedRequest, res) => {
  const ticketId = Number(req.params.id);
  if (!db.prepare('SELECT id FROM support_tickets WHERE id = ?').get(ticketId)) {
    return res.status(404).json({ success: false, message: 'Ticket not found.' });
  }
  const message = String(req.body?.message || '').trim();
  if (!message) return res.status(422).json({ success: false, message: 'Reply message is required.' });

  const r = db
    .prepare('INSERT INTO ticket_replies (ticket_id, user_id, author, message) VALUES (?, ?, ?, ?)')
    .run(ticketId, req.authUser!.id, req.authUser!.name, message);
  res.status(201).json({
    success: true,
    reply: db.prepare('SELECT * FROM ticket_replies WHERE id = ?').get(r.lastInsertRowid),
    ticket: loadTicket(ticketId),
  });
});

api.delete('/support-tickets/:id', requireAuth, requireModule('Support Tickets'), (req, res) => {
  db.prepare('DELETE FROM support_tickets WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true, message: 'Ticket deleted.' });
});

// ---- Communications ----
api.get('/communications', requireAuth, requireModule('Communication'), (_req, res) => {
  const rows = db.prepare('SELECT * FROM communications ORDER BY id DESC').all() as Record<string, unknown>[];
  res.json({ success: true, messages: rows.map((m) => ({ ...m, read: Boolean(m.read) })) });
});

api.post('/communications', requireAuth, requireModule('Communication'), (req: AuthedRequest, res) => {
  const folder = String(req.body?.folder || 'Sent');
  const r = db
    .prepare('INSERT INTO communications (user_id, to_email, subject, message, folder, read) VALUES (?, ?, ?, ?, ?, ?)')
    .run(
      req.authUser!.id,
      String(req.body?.to_email || '').trim(),
      String(req.body?.subject || '').trim(),
      String(req.body?.message || ''),
      folder,
      folder === 'Sent' ? 1 : 0
    );
  const row = db.prepare('SELECT * FROM communications WHERE id = ?').get(r.lastInsertRowid) as Record<string, unknown>;
  res.status(201).json({ success: true, message_item: { ...row, read: Boolean(row.read) } });
});

api.put('/communications/:id', requireAuth, requireModule('Communication'), (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM communications WHERE id = ?').get(id) as
    | Record<string, string | number | null>
    | undefined;
  if (!existing) return res.status(404).json({ success: false, message: 'Message not found.' });
  db.prepare("UPDATE communications SET read = ?, folder = ?, updated_at = datetime('now') WHERE id = ?").run(
    req.body?.read !== undefined ? (req.body.read ? 1 : 0) : existing.read,
    req.body?.folder ? String(req.body.folder) : existing.folder,
    id
  );
  const row = db.prepare('SELECT * FROM communications WHERE id = ?').get(id) as Record<string, unknown>;
  res.json({ success: true, message_item: { ...row, read: Boolean(row.read) } });
});

api.delete('/communications/:id', requireAuth, requireModule('Communication'), (req, res) => {
  db.prepare('DELETE FROM communications WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true, message: 'Message deleted.' });
});

// ---- Goals & KPI ----
api.get('/goals-kpis', requireAuth, requireModule('Goals & KPI'), (_req, res) => {
  res.json({ success: true, goals: db.prepare('SELECT * FROM goals_kpis ORDER BY id DESC').all() });
});

api.post('/goals-kpis', requireAuth, requireModule('Goals & KPI'), (req, res) => {
  const r = db
    .prepare(
      'INSERT INTO goals_kpis (title, category, owner, period, target, achieved, unit, status, due_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      String(req.body?.title || '').trim(),
      String(req.body?.category || 'Business Growth'),
      req.body?.owner || null,
      String(req.body?.period || 'Monthly'),
      Number(req.body?.target || 0),
      Number(req.body?.achieved || 0),
      String(req.body?.unit || 'Number'),
      String(req.body?.status || 'Not Started'),
      req.body?.due_date || null
    );
  res.status(201).json({ success: true, goal: db.prepare('SELECT * FROM goals_kpis WHERE id = ?').get(r.lastInsertRowid) });
});

api.put('/goals-kpis/:id', requireAuth, requireModule('Goals & KPI'), (req, res) => {
  const id = Number(req.params.id);
  if (!db.prepare('SELECT id FROM goals_kpis WHERE id = ?').get(id)) {
    return res.status(404).json({ success: false, message: 'Goal not found.' });
  }
  db.prepare(
    "UPDATE goals_kpis SET title = ?, category = ?, owner = ?, period = ?, target = ?, achieved = ?, unit = ?, status = ?, due_date = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(
    String(req.body?.title || '').trim(),
    String(req.body?.category || 'Business Growth'),
    req.body?.owner || null,
    String(req.body?.period || 'Monthly'),
    Number(req.body?.target || 0),
    Number(req.body?.achieved || 0),
    String(req.body?.unit || 'Number'),
    String(req.body?.status || 'Not Started'),
    req.body?.due_date || null,
    id
  );
  res.json({ success: true, goal: db.prepare('SELECT * FROM goals_kpis WHERE id = ?').get(id) });
});

api.delete('/goals-kpis/:id', requireAuth, requireModule('Goals & KPI'), (req, res) => {
  db.prepare('DELETE FROM goals_kpis WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true, message: 'Goal deleted.' });
});

// ---- Settings ----
function getSettingsObject() {
  const rows = db.prepare('SELECT key, value FROM business_settings').all() as { key: string; value: string }[];
  const stored: Record<string, string> = {};
  for (const r of rows) stored[r.key] = r.value;
  return { ...DEFAULT_SETTINGS, ...stored };
}

api.get('/settings', requireAuth, (_req, res) => {
  res.json({ success: true, settings: getSettingsObject() });
});

api.put('/settings', requireAuth, requireModule('Settings'), (req, res) => {
  const allowedKeys = Object.keys(DEFAULT_SETTINGS);
  const upsert = db.prepare(
    "INSERT INTO business_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')"
  );

  for (const key of allowedKeys) {
    if (req.body?.[key] !== undefined) {
      const val = req.body[key];
      if ((key === 'website' || key === 'logoUrl') && val) {
        try {
          const parsed = new URL(String(val));
          if (!['http:', 'https:'].includes(parsed.protocol)) {
            return res.status(422).json({ success: false, message: `Invalid URL protocol for ${key}.` });
          }
        } catch {
          return res.status(422).json({ success: false, message: `Invalid URL for ${key}.` });
        }
      }
      upsert.run(key, typeof val === 'boolean' ? (val ? 'true' : 'false') : String(val));
    }
  }
  res.json({ success: true, settings: getSettingsObject() });
});

api.post('/settings/reset', requireAuth, requireModule('Settings'), (_req, res) => {
  db.prepare('DELETE FROM business_settings').run();
  res.json({ success: true, settings: DEFAULT_SETTINGS });
});

app.use('/api', api);

// Global JSON error fallback for API routes
app.use('/api', (err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ success: false, message: 'Internal server error.' });
});

async function startServer() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.get('*', async (req, res, next) => {
      if (req.originalUrl.startsWith('/api')) return next();
      try {
        const htmlPath = path.resolve(process.cwd(), 'index.html');
        const template = fs.readFileSync(htmlPath, 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VirtualEases server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
