import React, { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard, Users as UsersIcon, Target, FolderKanban, CheckSquare,
  Kanban, Briefcase, CalendarCheck, Award, UserSquare2, Building2,
  Clock, CalendarDays, FileText, CreditCard, TrendingUp, Receipt,
  BarChart3, Wallet, FileBadge, FolderOpen, PieChart, Shield,
  UserCog, Bell, LifeBuoy, Mail, Flag, Settings as SettingsIcon,
  LogOut, Menu, X,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './components/Toast';
import { AuthView } from './components/AuthView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { notificationsApi } from './services/api';

import { Dashboard } from './pages/Dashboard';
import { Clients } from './pages/Clients';
import { Leads } from './pages/Leads';
import { Projects } from './pages/Projects';
import { Tasks } from './pages/Tasks';
import { ProjectKanban } from './pages/ProjectKanban';
import { Employees } from './pages/Employees';
import { Attendance } from './pages/Attendance';
import { Performance } from './pages/Performance';
import { EmployeePortal } from './pages/EmployeePortal';
import { ClientPortal } from './pages/ClientPortal';
import { TimeTracking } from './pages/TimeTracking';
import { Calendar } from './pages/Calendar';
import { Invoices } from './pages/Invoices';
import { Payments } from './pages/Payments';
import { RevenueAnalytics } from './pages/RevenueAnalytics';
import { Expenses } from './pages/Expenses';
import { ProfitLoss } from './pages/ProfitLoss';
import { PayrollPage } from './pages/Payroll';
import { SalarySlipPage } from './pages/SalarySlip';
import { Documents } from './pages/Documents';
import { Reports } from './pages/Reports';
import { RolesPermissions } from './pages/RolesPermissions';
import { Users } from './pages/Users';
import { Notifications } from './pages/Notifications';
import { SupportTickets } from './pages/SupportTickets';
import { Communication } from './pages/Communication';
import { GoalsKPI } from './pages/GoalsKPI';
import { Settings } from './pages/Settings';

interface NavItem {
  id: string;
  label: string;
  module: string;
  group: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', module: 'Dashboard', group: 'Workspace', icon: LayoutDashboard },
  { id: 'employee-portal', label: 'Employee Portal', module: 'Employee Portal', group: 'Workspace', icon: UserSquare2 },
  { id: 'client-portal', label: 'Client Portal', module: 'Client Portal', group: 'Workspace', icon: Building2 },
  { id: 'clients', label: 'Clients', module: 'Clients', group: 'CRM & Delivery', icon: UsersIcon },
  { id: 'leads', label: 'Leads', module: 'Leads', group: 'CRM & Delivery', icon: Target },
  { id: 'projects', label: 'Projects', module: 'Projects', group: 'CRM & Delivery', icon: FolderKanban },
  { id: 'tasks', label: 'Tasks', module: 'Tasks', group: 'CRM & Delivery', icon: CheckSquare },
  { id: 'kanban', label: 'Project Kanban', module: 'Project Kanban', group: 'CRM & Delivery', icon: Kanban },
  { id: 'goals', label: 'Goals & KPI', module: 'Goals & KPI', group: 'CRM & Delivery', icon: Flag },
  { id: 'employees', label: 'Employees', module: 'Employees', group: 'People & Time', icon: Briefcase },
  { id: 'attendance', label: 'Attendance', module: 'Attendance', group: 'People & Time', icon: CalendarCheck },
  { id: 'performance', label: 'Performance', module: 'Performance', group: 'People & Time', icon: Award },
  { id: 'time', label: 'Time Tracking', module: 'Time Tracking', group: 'People & Time', icon: Clock },
  { id: 'calendar', label: 'Calendar', module: 'Calendar', group: 'People & Time', icon: CalendarDays },
  { id: 'invoices', label: 'Invoices', module: 'Invoices', group: 'Finance & Payroll', icon: FileText },
  { id: 'payments', label: 'Payments', module: 'Payments', group: 'Finance & Payroll', icon: CreditCard },
  { id: 'revenue', label: 'Revenue Analytics', module: 'Revenue Analytics', group: 'Finance & Payroll', icon: TrendingUp },
  { id: 'expenses', label: 'Expenses', module: 'Expenses', group: 'Finance & Payroll', icon: Receipt },
  { id: 'profit-loss', label: 'Profit & Loss', module: 'Profit & Loss', group: 'Finance & Payroll', icon: BarChart3 },
  { id: 'payroll', label: 'Payroll', module: 'Payroll', group: 'Finance & Payroll', icon: Wallet },
  { id: 'salary-slip', label: 'Salary Slips', module: 'Salary Slip Generator', group: 'Finance & Payroll', icon: FileBadge },
  { id: 'documents', label: 'Documents', module: 'Documents', group: 'Operations', icon: FolderOpen },
  { id: 'reports', label: 'Reports', module: 'Reports', group: 'Operations', icon: PieChart },
  { id: 'support', label: 'Support Tickets', module: 'Support Tickets', group: 'Operations', icon: LifeBuoy },
  { id: 'communication', label: 'Communication', module: 'Communication', group: 'Operations', icon: Mail },
  { id: 'notifications', label: 'Notifications', module: 'Notifications', group: 'Operations', icon: Bell },
  { id: 'users', label: 'Users', module: 'Users', group: 'Administration', icon: UserCog },
  { id: 'roles', label: 'Roles & Permissions', module: 'Roles & Permissions', group: 'Administration', icon: Shield },
  { id: 'settings', label: 'Settings', module: 'Settings', group: 'Administration', icon: SettingsIcon },
];

const WorkspaceShell: React.FC = () => {
  const { user, loading, settings, logout, hasPermission } = useAuth();
  const [activePage, setActivePage] = useState<string>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const visibleNav = useMemo(
    () => NAV_ITEMS.filter((item) => hasPermission(item.module)),
    [hasPermission]
  );

  useEffect(() => {
    if (!user) return;
    if (visibleNav.length > 0 && !visibleNav.some((n) => n.id === activePage)) {
      setActivePage(visibleNav[0].id);
    }
  }, [user, visibleNav, activePage]);

  useEffect(() => {
    if (!user || !hasPermission('Notifications')) {
      setUnreadCount(0);
      return;
    }
    notificationsApi
      .list()
      .then((res) => setUnreadCount(res.notifications.filter((n) => !n.read).length))
      .catch(() => setUnreadCount(0));
  }, [user, activePage, hasPermission]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Initializing workspace...
      </div>
    );
  }

  if (!user) {
    return <AuthView />;
  }

  const groups = Array.from(new Set(visibleNav.map((i) => i.group)));

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard': return <Dashboard onNavigate={setActivePage} />;
      case 'clients': return <Clients />;
      case 'leads': return <Leads />;
      case 'projects': return <Projects />;
      case 'tasks': return <Tasks />;
      case 'kanban': return <ProjectKanban />;
      case 'employees': return <Employees />;
      case 'attendance': return <Attendance />;
      case 'performance': return <Performance />;
      case 'employee-portal': return <EmployeePortal />;
      case 'client-portal': return <ClientPortal />;
      case 'time': return <TimeTracking />;
      case 'calendar': return <Calendar />;
      case 'invoices': return <Invoices />;
      case 'payments': return <Payments />;
      case 'revenue': return <RevenueAnalytics />;
      case 'expenses': return <Expenses />;
      case 'profit-loss': return <ProfitLoss />;
      case 'payroll': return <PayrollPage />;
      case 'salary-slip': return <SalarySlipPage />;
      case 'documents': return <Documents />;
      case 'reports': return <Reports />;
      case 'roles': return <RolesPermissions />;
      case 'users': return <Users />;
      case 'notifications': return <Notifications />;
      case 'support': return <SupportTickets />;
      case 'communication': return <Communication />;
      case 'goals': return <GoalsKPI />;
      case 'settings': return <Settings />;
      default: return <Dashboard onNavigate={setActivePage} />;
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 print:block print:min-h-0 print:bg-white">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-[11px] font-bold tracking-tight text-white">
              FHS
            </div>
            <span className="truncate text-base font-bold tracking-tight text-slate-900">
              {settings.businessName || 'FHS'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 lg:hidden"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {groups.map((group) => (
            <div key={group}>
              <p className="mb-1.5 px-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {group}
              </p>
              <div className="space-y-0.5">
                {visibleNav
                  .filter((i) => i.group === group)
                  .map((item) => {
                    const Icon = item.icon;
                    const active = activePage === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActivePage(item.id);
                          setSidebarOpen(false);
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium whitespace-nowrap transition ${
                          active
                            ? 'bg-blue-50 text-blue-700 font-semibold'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <Icon size={16} className={active ? 'text-blue-600 shrink-0' : 'text-slate-400 shrink-0'} />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-slate-200 p-3.5">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
              <p className="truncate text-xs text-slate-500">{user.role?.name || 'Member'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <LogOut size={14} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
            >
              <Menu size={18} />
            </button>
            <span className="text-sm font-semibold text-slate-700">
              {NAV_ITEMS.find((n) => n.id === activePage)?.label || 'Workspace'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {hasPermission('Notifications') && (
              <button
                type="button"
                onClick={() => setActivePage('notifications')}
                title="Open Notifications"
                className="relative rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
              >
                <Bell size={17} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>
            )}
            <div className="hidden text-right sm:block">
              <p className="text-xs font-semibold text-slate-900">{user.email}</p>
              <p className="text-[11px] text-slate-500">{user.role?.name}</p>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 print:p-0">{renderPage()}</main>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <WorkspaceShell />
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
