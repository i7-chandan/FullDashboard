import { useEffect, useMemo, useState } from "react";
import "./GoalsKPI.css";

const STORAGE_KEY = "virtualeases_goals_kpi";

const initialGoals = [
  {
    id: 1,
    title: "Monthly Sales Target",
    category: "Sales",
    owner: "Sales Team",
    period: "Monthly",
    target: 10000,
    achieved: 7000,
    unit: "USD",
    status: "In Progress",
    dueDate: "",
  },
  {
    id: 2,
    title: "Client Acquisition",
    category: "Business Growth",
    owner: "Marketing Team",
    period: "Quarterly",
    target: 20,
    achieved: 12,
    unit: "Clients",
    status: "In Progress",
    dueDate: "",
  },
  {
    id: 3,
    title: "Customer Satisfaction",
    category: "Customer Support",
    owner: "Support Team",
    period: "Monthly",
    target: 100,
    achieved: 100,
    unit: "%",
    status: "Completed",
    dueDate: "",
  },
];

const emptyForm = {
  title: "",
  category: "Business Growth",
  owner: "",
  period: "Monthly",
  target: "",
  achieved: "0",
  unit: "Number",
  status: "Not Started",
  dueDate: "",
};

function getPercentage(goal) {
  const target = Number(goal.target) || 0;
  const achieved = Number(goal.achieved) || 0;

  if (target <= 0) return 0;
  return Math.min(100, Math.max(0, (achieved / target) * 100));
}

function GoalsKPI() {
  const [goals, setGoals] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : initialGoals;
    } catch {
      return initialGoals;
    }
  });

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(goals));
  }, [goals]);

  const filteredGoals = useMemo(() => {
    return goals.filter((goal) => {
      const matchesSearch = [goal.title, goal.category, goal.owner]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "All" || goal.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [goals, search, statusFilter]);

  const completedCount = goals.filter(
    (goal) => goal.status === "Completed",
  ).length;

  const inProgressCount = goals.filter(
    (goal) => goal.status === "In Progress",
  ).length;

  const averageAchievement =
    goals.length > 0
      ? Math.round(
          goals.reduce((sum, goal) => sum + getPercentage(goal), 0) /
            goals.length,
        )
      : 0;

  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEditForm = (goal) => {
    setEditingId(goal.id);
    setForm({
      ...emptyForm,
      ...goal,
      target: String(goal.target ?? ""),
      achieved: String(goal.achieved ?? "0"),
    });
    setShowForm(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const target = Number(form.target);
    const achieved = Number(form.achieved);

    if (!form.title.trim()) {
      alert("Please enter a goal title.");
      return;
    }

    if (!Number.isFinite(target) || target <= 0) {
      alert("Please enter a target greater than zero.");
      return;
    }

    if (!Number.isFinite(achieved) || achieved < 0) {
      alert("Please enter a valid achieved value.");
      return;
    }

    const updatedGoal = {
      ...form,
      title: form.title.trim(),
      target,
      achieved,
    };

    if (editingId !== null) {
      setGoals((previous) =>
        previous.map((goal) =>
          goal.id === editingId ? { ...goal, ...updatedGoal } : goal,
        ),
      );
    } else {
      setGoals((previous) => [...previous, { id: Date.now(), ...updatedGoal }]);
    }

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const deleteGoal = (id) => {
    if (window.confirm("Are you sure you want to delete this goal?")) {
      setGoals((previous) => previous.filter((goal) => goal.id !== id));
    }
  };

  const exportCSV = () => {
    const headers = [
      "Goal",
      "Category",
      "Owner",
      "Period",
      "Target",
      "Achieved",
      "Unit",
      "Achievement %",
      "Status",
      "Due Date",
    ];

    const rows = filteredGoals.map((goal) => [
      goal.title,
      goal.category,
      goal.owner,
      goal.period,
      goal.target,
      goal.achieved,
      goal.unit,
      getPercentage(goal).toFixed(1),
      goal.status,
      goal.dueDate,
    ]);

    const escapeCSV = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCSV).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "virtualeases-goals-kpi.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="goals-page">
      <div className="goals-header">
        <div>
          <span className="goals-eyebrow">BUSINESS PERFORMANCE</span>
          <h1>Goals & KPI Management</h1>
          <p>Set business targets, monitor achievements and measure success.</p>
        </div>

        <div className="goals-header-actions">
          <button className="goals-export-btn" onClick={exportCSV}>
            Export CSV
          </button>
          <button className="goals-primary-btn" onClick={openAddForm}>
            + Add New Goal
          </button>
        </div>
      </div>

      <section className="goals-stats">
        <article className="goals-stat-card">
          <span>Total Goals</span>
          <h2>{goals.length}</h2>
          <small>All tracked goals</small>
        </article>

        <article className="goals-stat-card">
          <span>In Progress</span>
          <h2>{inProgressCount}</h2>
          <small>Currently active</small>
        </article>

        <article className="goals-stat-card">
          <span>Completed</span>
          <h2>{completedCount}</h2>
          <small>Successfully achieved</small>
        </article>

        <article className="goals-stat-card">
          <span>Average Achievement</span>
          <h2>{averageAchievement}%</h2>
          <small>Across all goals</small>
        </article>
      </section>

      <section className="goals-panel">
        <div className="goals-panel-heading">
          <div>
            <h2>Goal Tracking</h2>
            <p>Review your targets and update progress.</p>
          </div>
        </div>

        <div className="goals-toolbar">
          <input
            type="search"
            placeholder="Search goals, category or owner..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Not Started">Not Started</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>
        </div>

        <div className="goals-table-wrap">
          <table className="goals-table">
            <thead>
              <tr>
                <th>Goal / KPI</th>
                <th>Owner</th>
                <th>Period</th>
                <th>Target</th>
                <th>Achieved</th>
                <th>Progress</th>
                <th>Due Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredGoals.length === 0 ? (
                <tr>
                  <td colSpan="9" className="goals-empty">
                    No goals found. Add a new goal to get started.
                  </td>
                </tr>
              ) : (
                filteredGoals.map((goal) => {
                  const percentage = getPercentage(goal);

                  return (
                    <tr key={goal.id}>
                      <td>
                        <strong>{goal.title}</strong>
                        <small className="goals-category">
                          {goal.category}
                        </small>
                      </td>

                      <td>{goal.owner || "Unassigned"}</td>
                      <td>{goal.period}</td>
                      <td>
                        {goal.target} {goal.unit}
                      </td>
                      <td>
                        {goal.achieved} {goal.unit}
                      </td>

                      <td className="goals-progress-cell">
                        <div className="goals-progress-label">
                          {percentage.toFixed(0)}%
                        </div>
                        <div className="goals-progress-track">
                          <div
                            className="goals-progress-fill"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </td>

                      <td>{goal.dueDate || "—"}</td>

                      <td>
                        <span
                          className={`goals-status ${goal.status
                            .toLowerCase()
                            .replaceAll(" ", "-")}`}
                        >
                          {goal.status}
                        </span>
                      </td>

                      <td>
                        <div className="goals-actions">
                          <button onClick={() => openEditForm(goal)}>
                            Edit
                          </button>
                          <button
                            className="goals-delete-btn"
                            onClick={() => deleteGoal(goal.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="goals-results-count">
          Showing {filteredGoals.length} of {goals.length} goals
        </div>
      </section>

      {showForm && (
        <div className="goals-modal-overlay">
          <div className="goals-modal">
            <div className="goals-modal-header">
              <div>
                <h2>{editingId !== null ? "Edit Goal" : "Create New Goal"}</h2>
                <p>Enter your KPI target and tracking details.</p>
              </div>

              <button
                type="button"
                className="goals-close-btn"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>Goal Title *</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Monthly Sales Target"
              />

              <div className="goals-form-grid">
                <div>
                  <label>Category</label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                  >
                    <option>Business Growth</option>
                    <option>Sales</option>
                    <option>Marketing</option>
                    <option>Customer Support</option>
                    <option>Operations</option>
                    <option>Employee Performance</option>
                    <option>Finance</option>
                    <option>Other</option>
                  </select>
                </div>

                <div>
                  <label>Owner / Team</label>
                  <input
                    value={form.owner}
                    onChange={(e) =>
                      setForm({ ...form, owner: e.target.value })
                    }
                    placeholder="Employee or team"
                  />
                </div>

                <div>
                  <label>Period</label>
                  <select
                    value={form.period}
                    onChange={(e) =>
                      setForm({ ...form, period: e.target.value })
                    }
                  >
                    <option>Monthly</option>
                    <option>Quarterly</option>
                    <option>Yearly</option>
                  </select>
                </div>

                <div>
                  <label>Unit</label>
                  <select
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  >
                    <option>Number</option>
                    <option>USD</option>
                    <option>INR</option>
                    <option>Clients</option>
                    <option>Projects</option>
                    <option>Hours</option>
                    <option>%</option>
                  </select>
                </div>

                <div>
                  <label>Target Value *</label>
                  <input
                    type="number"
                    min="0.01"
                    step="any"
                    required
                    value={form.target}
                    onChange={(e) =>
                      setForm({ ...form, target: e.target.value })
                    }
                    placeholder="Enter target"
                  />
                </div>

                <div>
                  <label>Achieved Value</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={form.achieved}
                    onChange={(e) =>
                      setForm({ ...form, achieved: e.target.value })
                    }
                    placeholder="Enter achieved value"
                  />
                </div>

                <div>
                  <label>Status</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value })
                    }
                  >
                    <option>Not Started</option>
                    <option>In Progress</option>
                    <option>Completed</option>
                  </select>
                </div>

                <div>
                  <label>Due Date</label>
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={(e) =>
                      setForm({ ...form, dueDate: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="goals-modal-actions">
                <button
                  type="button"
                  className="goals-cancel-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="goals-primary-btn">
                  {editingId !== null ? "Update Goal" : "Save Goal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default GoalsKPI;
