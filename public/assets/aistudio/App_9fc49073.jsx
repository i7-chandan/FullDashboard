import { useEffect, useState } from "react";
import Clients from "./Clients";
import "./App.css";
import Projects from "./Projects";
import Employees from "./Employees";
import Leads from "./Leads";
import Tasks from "./Tasks";
import TimeTracking from "./TimeTracking";
import Calendar from "./Calendar";
import Invoices from "./Invoices";
import Payments from "./Payments";
import RevenueAnalytics from "./RevenueAnalytics";
import Expenses from "./Expenses";
import ProfitLoss from "./ProfitLoss";
import Payroll from "./Payroll";
import Attendance from "./Attendance";
import Performance from "./Performance";
import EmployeePortal from "./EmployeePortal";
import ClientPortal from "./ClientPortal";
import Documents from "./Documents";
import Reports from "./Reports";
import Settings from "./Settings";
import RolesPermissions from "./RolesPermissions";
import Notifications from "./Notifications";
import SupportTickets from "./SupportTickets";
import Communication from "./Communication";
import ProjectKanban from "./ProjectKanban";
import GoalsKPI from "./GoalsKPI";
import SalarySlip from "./SalarySlip";
// Safely read saved information from localStorage
const readStorage = (key) => {
  try {
    const saved = localStorage.getItem(key);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

// Get today's date in YYYY-MM-DD format
const getToday = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

// Format currency values
const formatMoney = (amount, currency) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
};

// Read all Dashboard information
const getDashboardData = () => ({
  clients: readStorage("virtualeases_clients"),
  projects: readStorage("virtualeases_projects"),
  tasks: readStorage("virtualeases_tasks"),
  payments: readStorage("virtualeases_payments"),
  timeEntries: readStorage("virtualeases_time_entries"),
  events: readStorage("virtualeases_calendar_events"),
});

const menuItems = [
  ["▦", "Dashboard"],
  ["♙", "Clients"],
  ["◎", "Leads"],
  ["▣", "Projects"],
  ["✓", "Tasks"],
  ["♧", "Employees"],
  ["📅", "Attendance"],
  ["📈", "Performance"],
  ["👤", "Employee Portal"],
  ["🏢", "Client Portal"],
  ["◷", "Time Tracking"],
  ["▦", "Calendar"],
  ["▤", "Invoices"],
  ["$", "Payments"],
  ["▥", "Revenue Analytics"],
  ["$", "Expenses"],
  ["📊", "Profit & Loss"],
  ["▤", "Payroll"],
  ["▧", "Documents"],
  ["▥", "Reports"],
  ["🔐", "Roles & Permissions"],
  ["🔔", "Notifications"],
  ["🎫", "Support Tickets"],
  ["✉️", "Communication"],
  ["📋", "Project Kanban"],
  ["🎯", "Goals & KPI"],
  ["💵", "Salary Slip Generator"],
];

function App() {
  const [activePage, setActivePage] = useState("Dashboard");

  const [dashboardData, setDashboardData] = useState(getDashboardData);

  // Refresh Dashboard data whenever the user changes pages
  useEffect(() => {
    setDashboardData(getDashboardData());
  }, [activePage]);

  const { clients, projects, tasks, payments, timeEntries, events } =
    dashboardData;

  const today = getToday();
  const currentMonth = today.slice(0, 7);

  // Client statistics
  const totalClients = clients.length;

  // Project statistics
  const activeProjects = projects.filter(
    (project) => project.status === "In Progress",
  );

  // Task statistics
  const pendingTasks = tasks.filter((task) => task.status !== "Completed");

  const overdueTasks = pendingTasks.filter(
    (task) => task.dueDate && task.dueDate < today,
  );

  // Monthly completed payments, separated by currency
  const monthlyPayments = payments.filter(
    (payment) =>
      payment.status === "Completed" &&
      payment.date &&
      payment.date.startsWith(currentMonth),
  );

  const monthlyUSD = monthlyPayments
    .filter((payment) => payment.currency === "USD")
    .reduce((total, payment) => total + Number(payment.amount || 0), 0);

  const monthlyINR = monthlyPayments
    .filter((payment) => payment.currency === "INR")
    .reduce((total, payment) => total + Number(payment.amount || 0), 0);

  // Time tracking statistics
  const totalHours = timeEntries.reduce(
    (total, entry) => total + Number(entry.hours || 0),
    0,
  );

  const billableHours = timeEntries
    .filter((entry) => entry.billable)
    .reduce((total, entry) => total + Number(entry.hours || 0), 0);

  // Upcoming events
  const upcomingEvents = events
    .filter((event) => event.date && event.date >= today)
    .sort((a, b) => {
      const dateComparison = a.date.localeCompare(b.date);

      if (dateComparison !== 0) {
        return dateComparison;
      }

      return (a.time || "").localeCompare(b.time || "");
    })
    .slice(0, 4);

  // Latest saved records from each module
  const businessUpdates = [
    ...clients
      .slice(-2)
      .reverse()
      .map((client) => ({
        id: `client-${client.id}`,
        title: "Client Record",
        detail: client.company || client.name,
        status: client.status || "Saved",
      })),

    ...projects
      .slice(-2)
      .reverse()
      .map((project) => ({
        id: `project-${project.id}`,
        title: "Project Record",
        detail: project.name,
        status: project.status || "Saved",
      })),

    ...tasks
      .slice(-2)
      .reverse()
      .map((task) => ({
        id: `task-${task.id}`,
        title: "Task Record",
        detail: task.title,
        status: task.status || "Saved",
      })),
  ].slice(0, 6);

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">V</div>
          <div>
            Virtual<span>Eases</span>
          </div>
        </div>

        <p className="menu-label">MAIN MENU</p>

        <nav className="navigation">
          {menuItems.map(([icon, name]) => (
            <button
              key={name}
              className={`nav-item ${activePage === name ? "active" : ""}`}
              onClick={() => setActivePage(name)}
            >
              <span>{icon}</span>
              {name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <button
            className={`nav-item ${activePage === "Settings" ? "active" : ""}`}
            onClick={() => setActivePage("Settings")}
          >
            ⚙ Settings
          </button>

          <div className="admin-profile">
            <div className="avatar">A</div>
            <div>
              <strong>Administrator</strong>
              <small>Super Admin</small>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        {activePage === "Clients" ? (
          <Clients />
        ) : activePage === "Employees" ? (
          <Employees />
        ) : activePage === "Attendance" ? (
          <Attendance />
        ) : activePage === "Performance" ? (
          <Performance />
        ) : activePage === "Employee Portal" ? (
          <EmployeePortal />
        ) : activePage === "Client Portal" ? (
          <ClientPortal />
        ) : activePage === "Leads" ? (
          <Leads />
        ) : activePage === "Projects" ? (
          <Projects />
        ) : activePage === "Tasks" ? (
          <Tasks />
        ) : activePage === "Time Tracking" ? (
          <TimeTracking />
        ) : activePage === "Calendar" ? (
          <Calendar />
        ) : activePage === "Invoices" ? (
          <Invoices />
        ) : activePage === "Payments" ? (
          <Payments />
        ) : activePage === "Revenue Analytics" ? (
          <RevenueAnalytics />
        ) : activePage === "Expenses" ? (
          <Expenses />
        ) : activePage === "Profit & Loss" ? (
          <ProfitLoss />
        ) : activePage === "Payroll" ? (
          <Payroll />
        ) : activePage === "Documents" ? (
          <Documents />
        ) : activePage === "Reports" ? (
          <Reports />
        ) : activePage === "Roles & Permissions" ? (
          <RolesPermissions />
        ) : activePage === "Notifications" ? (
          <Notifications />
        ) : activePage === "Support Tickets" ? (
          <SupportTickets />
        ) : activePage === "Communication" ? (
          <Communication />
        ) : activePage === "Project Kanban" ? (
          <ProjectKanban />
        ) : activePage === "Goals & KPI" ? (
          <GoalsKPI />
        ) : activePage === "Salary Slip Generator" ? (
          <SalarySlip />
        ) : activePage === "Settings" ? (
          <Settings />
        ) : (
          <>
            <header className="topbar">
              <div>
                <h2>Dashboard</h2>
                <p>Welcome back! Here's your business overview.</p>
              </div>

              <div className="topbar-actions">
                <button className="notification">♧</button>
                <div className="top-avatar">A</div>
              </div>
            </header>

            <section className="welcome-section">
              <div>
                <span className="eyebrow">BUSINESS OVERVIEW</span>
                <h1>Good morning, Admin!</h1>
                <p>Here's what's happening with your business today.</p>
              </div>

              <button
                className="primary-button"
                onClick={() => setActivePage("Clients")}
              >
                + Manage Clients
              </button>
            </section>

            {/* Dashboard Statistics */}
            <section className="statistics">
              <article className="stat-card">
                <div className="stat-top">
                  <span>Total Clients</span>
                  <div className="stat-icon">♙</div>
                </div>
                <h2>{totalClients}</h2>
                <p className="stat-change">Registered clients</p>
              </article>

              <article className="stat-card">
                <div className="stat-top">
                  <span>Active Projects</span>
                  <div className="stat-icon">▣</div>
                </div>
                <h2>{activeProjects.length}</h2>
                <p className="stat-change">Currently in progress</p>
              </article>

              <article className="stat-card">
                <div className="stat-top">
                  <span>Pending Tasks</span>
                  <div className="stat-icon">✓</div>
                </div>
                <h2>{pendingTasks.length}</h2>
                <p className="stat-change">{overdueTasks.length} overdue</p>
              </article>

              <article className="stat-card">
                <div className="stat-top">
                  <span>Monthly Payments</span>
                  <div className="stat-icon">$</div>
                </div>
                <h2>{formatMoney(monthlyUSD, "USD")}</h2>
                <p className="stat-change">
                  {formatMoney(monthlyINR, "INR")} received
                </p>
              </article>

              <article className="stat-card">
                <div className="stat-top">
                  <span>Total Working Hours</span>
                  <div className="stat-icon">◷</div>
                </div>
                <h2>{totalHours.toFixed(2)} hrs</h2>
                <p className="stat-change">All recorded time entries</p>
              </article>

              <article className="stat-card">
                <div className="stat-top">
                  <span>Billable Hours</span>
                  <div className="stat-icon">⌚</div>
                </div>
                <h2>{billableHours.toFixed(2)} hrs</h2>
                <p className="stat-change">Client-billable working time</p>
              </article>
            </section>

            {/* Projects and Business Records */}
            <section className="dashboard-grid">
              <article className="panel projects-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Active Projects</h3>
                    <p>Monitor your ongoing projects.</p>
                  </div>

                  <button
                    className="text-button"
                    onClick={() => setActivePage("Projects")}
                  >
                    View all →
                  </button>
                </div>

                {activeProjects.length === 0 ? (
                  <p>No active projects found.</p>
                ) : (
                  activeProjects.slice(0, 5).map((project) => (
                    <div className="project-row" key={project.id}>
                      <div className="project-details">
                        <div>
                          <strong>{project.name}</strong>
                          <small>{project.client}</small>
                        </div>
                        <span className="project-status">{project.status}</span>
                      </div>

                      <div className="progress-track">
                        <div
                          className="progress-value"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.max(0, Number(project.progress) || 0),
                            )}%`,
                          }}
                        />
                      </div>

                      <small className="progress-label">
                        {Number(project.progress) || 0}% completed
                      </small>
                    </div>
                  ))
                )}
              </article>

              <article className="panel activity-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Business Records</h3>
                    <p>Latest saved records from your modules.</p>
                  </div>
                </div>

                {businessUpdates.length === 0 ? (
                  <p>No business records available yet.</p>
                ) : (
                  businessUpdates.map((item, index) => (
                    <div className="activity-row" key={item.id}>
                      <div className={`activity-dot dot-${index % 3}`} />
                      <div>
                        <strong>{item.title}</strong>
                        <small>{item.detail}</small>
                        <small className="activity-time">{item.status}</small>
                      </div>
                    </div>
                  ))
                )}
              </article>
            </section>

            {/* Upcoming Calendar Events */}
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Upcoming Events</h3>
                  <p>Your next scheduled meetings and appointments.</p>
                </div>

                <button
                  className="text-button"
                  onClick={() => setActivePage("Calendar")}
                >
                  View Calendar →
                </button>
              </div>

              {upcomingEvents.length === 0 ? (
                <p>No upcoming events scheduled.</p>
              ) : (
                upcomingEvents.map((event) => (
                  <div className="activity-row" key={event.id}>
                    <div className="activity-dot dot-0" />
                    <div>
                      <strong>{event.title}</strong>
                      <small>
                        {new Date(`${event.date}T12:00:00`).toLocaleDateString(
                          "en-IN",
                          {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          },
                        )}
                        {" · "}
                        {event.time}
                      </small>
                      <small className="activity-time">
                        {event.type}
                        {event.client ? ` · ${event.client}` : ""}
                      </small>
                    </div>
                  </div>
                ))
              )}
            </section>

            <footer className="footer">
              © 2026 VirtualEases Business Management. All rights reserved.
            </footer>
          </>
        )}
      </main>
    </div>
  );
}

export default App;
