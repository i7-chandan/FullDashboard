import { useMemo, useState } from "react";
import "./Reports.css";

const STORAGE_KEYS = {
  clients: "virtualeases_clients",
  projects: "virtualeases_projects",
  tasks: "virtualeases_tasks",
  employees: "virtualeases_employees",
  invoices: "virtualeases_invoices",
  payments: "virtualeases_payments",
};

function readStorage(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function currencyTotals(records, amountField, currencyField) {
  return records.reduce(
    (totals, record) => {
      const amount = Number(record[amountField]) || 0;
      const currency = String(record[currencyField] || "USD").toUpperCase();

      if (currency === "INR") totals.INR += amount;
      else totals.USD += amount;

      return totals;
    },
    { USD: 0, INR: 0 },
  );
}

function formatMoney(amount, currency) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

function Reports() {
  const [refresh, setRefresh] = useState(0);

  const data = useMemo(() => {
    void refresh;

    return {
      clients: readStorage(STORAGE_KEYS.clients),
      projects: readStorage(STORAGE_KEYS.projects),
      tasks: readStorage(STORAGE_KEYS.tasks),
      employees: readStorage(STORAGE_KEYS.employees),
      invoices: readStorage(STORAGE_KEYS.invoices),
      payments: readStorage(STORAGE_KEYS.payments),
    };
  }, [refresh]);

  const invoiceTotals = currencyTotals(data.invoices, "total", "currency");
  const paymentTotals = currencyTotals(data.payments, "amount", "currency");

  const completedTasks = data.tasks.filter(
    (task) => String(task.status || "").toLowerCase() === "completed",
  ).length;

  const activeProjects = data.projects.filter(
    (project) => String(project.status || "").toLowerCase() === "active",
  ).length;

  const paidInvoices = data.invoices.filter(
    (invoice) => String(invoice.status || "").toLowerCase() === "paid",
  ).length;

  const completedPayments = data.payments.filter(
    (payment) => String(payment.status || "").toLowerCase() === "completed",
  ).length;

  const taskCompletion = data.tasks.length
    ? Math.round((completedTasks / data.tasks.length) * 100)
    : 0;

  const projectProgress = data.projects.length
    ? Math.round((activeProjects / data.projects.length) * 100)
    : 0;

  const monthlyInvoices = useMemo(() => {
    const totals = {};

    data.invoices.forEach((invoice) => {
      const date = invoice.invoiceDate || invoice.date;
      if (!date) return;

      const month = String(date).slice(0, 7);
      if (!month) return;

      if (!totals[month]) {
        totals[month] = { USD: 0, INR: 0 };
      }

      const currency = String(invoice.currency || "USD").toUpperCase();

      const amount = Number(invoice.total) || 0;

      if (currency === "INR") totals[month].INR += amount;
      else totals[month].USD += amount;
    });

    return Object.entries(totals).sort(([a], [b]) => b.localeCompare(a));
  }, [data.invoices]);

  const exportCSV = () => {
    const rows = [
      ["VirtualEases Business Reports"],
      ["Report Generated", new Date().toLocaleString()],
      [],
      ["Business Overview", "Total"],
      ["Clients", data.clients.length],
      ["Employees", data.employees.length],
      ["Projects", data.projects.length],
      ["Active Projects", activeProjects],
      ["Tasks", data.tasks.length],
      ["Completed Tasks", completedTasks],
      ["Invoices", data.invoices.length],
      ["Paid Invoices", paidInvoices],
      ["Payments", data.payments.length],
      ["Completed Payments", completedPayments],
      [],
      ["Financial Summary", "Amount"],
      ["Invoices USD", invoiceTotals.USD],
      ["Invoices INR", invoiceTotals.INR],
      ["Payments USD", paymentTotals.USD],
      ["Payments INR", paymentTotals.INR],
      [],
      ["Monthly Invoices", "USD", "INR"],
      ...monthlyInvoices.map(([month, totals]) => [
        month,
        totals.USD,
        totals.INR,
      ]),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((value) => {
            const text = String(value ?? "");
            return `"${text.replace(/"/g, '""')}"`;
          })
          .join(","),
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "virtualeases-business-reports.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="reports-page">
      <div className="reports-header">
        <div>
          <span className="reports-eyebrow">BUSINESS INTELLIGENCE</span>
          <h1>Reports & Analytics</h1>
          <p>
            Monitor your business performance and review important business
            figures in one place.
          </p>
        </div>

        <div className="reports-actions">
          <button
            className="reports-refresh"
            onClick={() => setRefresh((value) => value + 1)}
          >
            ↻ Refresh
          </button>

          <button className="reports-export" onClick={exportCSV}>
            ↓ Export CSV
          </button>
        </div>
      </div>

      <div className="reports-stats-grid">
        <div className="report-stat-card">
          <span>Total Clients</span>
          <strong>{data.clients.length}</strong>
          <small>Registered clients</small>
        </div>

        <div className="report-stat-card">
          <span>Total Employees</span>
          <strong>{data.employees.length}</strong>
          <small>Employee records</small>
        </div>

        <div className="report-stat-card">
          <span>Total Projects</span>
          <strong>{data.projects.length}</strong>
          <small>{activeProjects} active projects</small>
        </div>

        <div className="report-stat-card">
          <span>Total Tasks</span>
          <strong>{data.tasks.length}</strong>
          <small>{completedTasks} completed tasks</small>
        </div>
      </div>

      <section className="reports-section">
        <div className="reports-section-heading">
          <div>
            <h2>Financial Overview</h2>
            <p>USD and INR are displayed separately.</p>
          </div>
        </div>

        <div className="financial-grid">
          <div className="financial-card">
            <span>Total Invoices — USD</span>
            <strong>{formatMoney(invoiceTotals.USD, "USD")}</strong>
            <small>{data.invoices.length} invoice records</small>
          </div>

          <div className="financial-card">
            <span>Total Invoices — INR</span>
            <strong>{formatMoney(invoiceTotals.INR, "INR")}</strong>
            <small>{paidInvoices} paid invoices</small>
          </div>

          <div className="financial-card">
            <span>Total Payments — USD</span>
            <strong>{formatMoney(paymentTotals.USD, "USD")}</strong>
            <small>{completedPayments} completed payments</small>
          </div>

          <div className="financial-card">
            <span>Total Payments — INR</span>
            <strong>{formatMoney(paymentTotals.INR, "INR")}</strong>
            <small>{data.payments.length} payment records</small>
          </div>
        </div>
      </section>

      <div className="reports-two-column">
        <section className="reports-panel">
          <h2>Task Performance</h2>
          <p>Completed tasks compared with all recorded tasks.</p>

          <div className="progress-number">
            <strong>{taskCompletion}%</strong>
            <span>Completion rate</span>
          </div>

          <div className="progress-track">
            <div
              className="progress-fill task-progress"
              style={{ width: `${taskCompletion}%` }}
            />
          </div>

          <div className="reports-panel-footer">
            <span>Total: {data.tasks.length}</span>
            <span>Completed: {completedTasks}</span>
          </div>
        </section>

        <section className="reports-panel">
          <h2>Project Overview</h2>
          <p>Active projects compared with all recorded projects.</p>

          <div className="progress-number">
            <strong>{projectProgress}%</strong>
            <span>Active project ratio</span>
          </div>

          <div className="progress-track">
            <div
              className="progress-fill project-progress"
              style={{ width: `${projectProgress}%` }}
            />
          </div>

          <div className="reports-panel-footer">
            <span>Total: {data.projects.length}</span>
            <span>Active: {activeProjects}</span>
          </div>
        </section>
      </div>

      <section className="reports-section">
        <div className="reports-section-heading">
          <div>
            <h2>Monthly Invoice Reports</h2>
            <p>Invoice totals grouped by month and currency.</p>
          </div>
        </div>

        <div className="reports-table-wrapper">
          <table className="reports-table">
            <thead>
              <tr>
                <th>Month</th>
                <th>USD Invoices</th>
                <th>INR Invoices</th>
              </tr>
            </thead>

            <tbody>
              {monthlyInvoices.length > 0 ? (
                monthlyInvoices.map(([month, totals]) => (
                  <tr key={month}>
                    <td>{month}</td>
                    <td>{formatMoney(totals.USD, "USD")}</td>
                    <td>{formatMoney(totals.INR, "INR")}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="3" className="reports-empty">
                    No invoice records available yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="reports-footer">
        Reports are calculated from the records saved in your browser. Click
        Refresh after making changes in other modules.
      </div>
    </div>
  );
}

export default Reports;
