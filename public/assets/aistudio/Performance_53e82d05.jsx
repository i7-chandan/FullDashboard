import { useEffect, useMemo, useState } from "react";
import "./Performance.css";

const STORAGE_KEY = "virtualeases_performance";
const EMPLOYEE_KEY = "virtualeases_employees";

const emptyForm = {
  employeeId: "",
  reviewDate: new Date().toISOString().slice(0, 10),
  period: "Monthly",
  productivity: 0,
  quality: 0,
  attendance: 0,
  communication: 0,
  goals: "",
  feedback: "",
  status: "In Progress",
};

function Performance() {
  const [employees, setEmployees] = useState([]);
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    try {
      const savedEmployees = JSON.parse(
        localStorage.getItem(EMPLOYEE_KEY) || "[]",
      );
      const savedRecords = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || "[]",
      );

      setEmployees(Array.isArray(savedEmployees) ? savedEmployees : []);
      setRecords(Array.isArray(savedRecords) ? savedRecords : []);
    } catch {
      setEmployees([]);
      setRecords([]);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  }, [records]);

  const getEmployeeName = (id) => {
    const employee = employees.find((item) => String(item.id) === String(id));

    return employee
      ? employee.name || employee.employeeName || "Employee"
      : "Unknown Employee";
  };

  const getScore = (record) => {
    const scores = [
      Number(record.productivity),
      Number(record.quality),
      Number(record.attendance),
      Number(record.communication),
    ];

    return Math.round(
      scores.reduce((total, score) => total + score, 0) / scores.length,
    );
  };

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const employeeName = getEmployeeName(record.employeeId).toLowerCase();
      const matchesSearch = employeeName.includes(search.toLowerCase());
      const matchesStatus =
        statusFilter === "All" || record.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [records, employees, search, statusFilter]);

  const averageScore = records.length
    ? Math.round(
        records.reduce((total, record) => total + getScore(record), 0) /
          records.length,
      )
    : 0;

  const completedReviews = records.filter(
    (record) => record.status === "Completed",
  ).length;

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const openNewForm = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      employeeId: employees[0] ? String(employees[0].id) : "",
    });
    setShowForm(true);
  };

  const editRecord = (record) => {
    setEditingId(record.id);
    setForm({
      ...emptyForm,
      ...record,
      employeeId: String(record.employeeId),
    });
    setShowForm(true);
  };

  const saveRecord = (event) => {
    event.preventDefault();

    if (!form.employeeId || !form.reviewDate) {
      alert("Please select an employee and review date.");
      return;
    }

    const record = {
      ...form,
      id: editingId || Date.now(),
      productivity: Number(form.productivity),
      quality: Number(form.quality),
      attendance: Number(form.attendance),
      communication: Number(form.communication),
    };

    if (editingId) {
      setRecords((previous) =>
        previous.map((item) => (item.id === editingId ? record : item)),
      );
    } else {
      setRecords((previous) => [record, ...previous]);
    }

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const deleteRecord = (id) => {
    if (window.confirm("Delete this performance review?")) {
      setRecords((previous) => previous.filter((item) => item.id !== id));
    }
  };

  const exportCSV = () => {
    const headers = [
      "Employee",
      "Review Date",
      "Period",
      "Productivity",
      "Quality",
      "Attendance",
      "Communication",
      "Average Score",
      "Status",
      "Goals",
      "Feedback",
    ];

    const rows = filteredRecords.map((record) => [
      getEmployeeName(record.employeeId),
      record.reviewDate,
      record.period,
      record.productivity,
      record.quality,
      record.attendance,
      record.communication,
      getScore(record),
      record.status,
      record.goals,
      record.feedback,
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "virtualeases-performance.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="performance-page">
      <div className="performance-header">
        <div>
          <span className="performance-eyebrow">HUMAN RESOURCES</span>
          <h1>Employee Performance</h1>
          <p>Track employee performance, goals and review progress.</p>
        </div>

        <button className="performance-primary-btn" onClick={openNewForm}>
          + Add Performance Review
        </button>
      </div>

      <div className="performance-stats">
        <div className="performance-stat-card">
          <span>Total Reviews</span>
          <strong>{records.length}</strong>
          <small>All recorded reviews</small>
        </div>

        <div className="performance-stat-card">
          <span>Average Performance</span>
          <strong>{averageScore}%</strong>
          <small>Average review score</small>
        </div>

        <div className="performance-stat-card">
          <span>Completed Reviews</span>
          <strong>{completedReviews}</strong>
          <small>Successfully completed</small>
        </div>

        <div className="performance-stat-card">
          <span>Employees</span>
          <strong>{employees.length}</strong>
          <small>Registered employees</small>
        </div>
      </div>

      {showForm && (
        <div className="performance-form-card">
          <div className="performance-section-heading">
            <div>
              <h2>{editingId ? "Edit Review" : "New Performance Review"}</h2>
              <p>Enter the employee's performance details.</p>
            </div>
            <button
              className="performance-close-btn"
              onClick={() => setShowForm(false)}
              type="button"
            >
              ×
            </button>
          </div>

          {employees.length === 0 ? (
            <p className="performance-empty">
              Please add an employee in the Employees module first.
            </p>
          ) : (
            <form onSubmit={saveRecord}>
              <div className="performance-form-grid">
                <label>
                  Employee
                  <select
                    value={form.employeeId}
                    onChange={(event) =>
                      updateField("employeeId", event.target.value)
                    }
                    required
                  >
                    <option value="">Select employee</option>
                    {employees.map((employee) => (
                      <option key={employee.id} value={employee.id}>
                        {employee.name || employee.employeeName}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Review Date
                  <input
                    type="date"
                    value={form.reviewDate}
                    onChange={(event) =>
                      updateField("reviewDate", event.target.value)
                    }
                    required
                  />
                </label>

                <label>
                  Review Period
                  <select
                    value={form.period}
                    onChange={(event) =>
                      updateField("period", event.target.value)
                    }
                  >
                    <option>Monthly</option>
                    <option>Quarterly</option>
                    <option>Annual</option>
                  </select>
                </label>

                <label>
                  Review Status
                  <select
                    value={form.status}
                    onChange={(event) =>
                      updateField("status", event.target.value)
                    }
                  >
                    <option>In Progress</option>
                    <option>Completed</option>
                  </select>
                </label>

                {[
                  ["productivity", "Productivity"],
                  ["quality", "Work Quality"],
                  ["attendance", "Attendance"],
                  ["communication", "Communication"],
                ].map(([field, label]) => (
                  <label key={field}>
                    {label} Score (0–100)
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={form[field]}
                      onChange={(event) =>
                        updateField(field, event.target.value)
                      }
                      required
                    />
                  </label>
                ))}

                <label className="performance-full-width">
                  Goals and Achievements
                  <textarea
                    rows="3"
                    value={form.goals}
                    onChange={(event) =>
                      updateField("goals", event.target.value)
                    }
                    placeholder="Describe employee goals and achievements..."
                  />
                </label>

                <label className="performance-full-width">
                  Manager Feedback
                  <textarea
                    rows="3"
                    value={form.feedback}
                    onChange={(event) =>
                      updateField("feedback", event.target.value)
                    }
                    placeholder="Enter feedback and improvement suggestions..."
                  />
                </label>
              </div>

              <div className="performance-form-actions">
                <button
                  type="button"
                  className="performance-secondary-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="performance-primary-btn">
                  {editingId ? "Update Review" : "Save Review"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      <div className="performance-table-card">
        <div className="performance-section-heading">
          <div>
            <h2>Performance Reviews</h2>
            <p>Review and manage employee performance records.</p>
          </div>
          <button className="performance-export-btn" onClick={exportCSV}>
            Export CSV
          </button>
        </div>

        <div className="performance-filters">
          <input
            type="search"
            placeholder="Search employee..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>
        </div>

        <div className="performance-table-wrapper">
          <table className="performance-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Review Date</th>
                <th>Period</th>
                <th>Average Score</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan="6" className="performance-empty">
                    No performance reviews found. Add your first review.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((record) => (
                  <tr key={record.id}>
                    <td>
                      <strong>{getEmployeeName(record.employeeId)}</strong>
                    </td>
                    <td>{record.reviewDate}</td>
                    <td>{record.period}</td>
                    <td>
                      <span className="performance-score">
                        {getScore(record)}%
                      </span>
                    </td>
                    <td>
                      <span
                        className={`performance-status ${
                          record.status === "Completed"
                            ? "completed"
                            : "in-progress"
                        }`}
                      >
                        {record.status}
                      </span>
                    </td>
                    <td>
                      <div className="performance-actions">
                        <button onClick={() => editRecord(record)}>Edit</button>
                        <button
                          className="performance-delete-btn"
                          onClick={() => deleteRecord(record.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Performance;
