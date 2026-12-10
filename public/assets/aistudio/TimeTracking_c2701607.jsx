import { useEffect, useState } from "react";
import "./TimeTracking.css";

const STORAGE_KEY = "virtualeases_time_entries";

const initialEntries = [
  {
    id: 1,
    employee: "Admin Assistant",
    client: "US Global Solutions",
    project: "Data Entry",
    date: "2026-12-01",
    startTime: "09:00",
    endTime: "13:00",
    hours: 4,
    billable: true,
    notes: "Client data entry work",
  },
  {
    id: 2,
    employee: "Data Entry Executive",
    client: "UK Bright Marketing",
    project: "Weekly Report",
    date: "2026-12-01",
    startTime: "14:00",
    endTime: "17:00",
    hours: 3,
    billable: true,
    notes: "Prepared weekly report",
  },
];

function TimeTracking() {
  const [entries, setEntries] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : initialEntries;
    } catch {
      return initialEntries;
    }
  });

  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [timerRunning, setTimerRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);

  const emptyForm = {
    employee: "",
    client: "",
    project: "",
    date: new Date().toISOString().slice(0, 10),
    startTime: "",
    endTime: "",
    hours: "",
    billable: true,
    notes: "",
  };

  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  }, [entries]);

  useEffect(() => {
    if (!timerRunning) return;

    const timer = setInterval(() => {
      setSeconds((current) => current + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timerRunning]);

  const formatTime = (value) => {
    const hrs = Math.floor(value / 3600);
    const mins = Math.floor((value % 3600) / 60);
    const secs = value % 60;

    return [hrs, mins, secs]
      .map((part) => String(part).padStart(2, "0"))
      .join(":");
  };

  const filteredEntries = entries.filter((entry) =>
    `${entry.employee} ${entry.client} ${entry.project}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  const totalHours = entries.reduce(
    (total, entry) => total + Number(entry.hours || 0),
    0,
  );

  const billableHours = entries
    .filter((entry) => entry.billable)
    .reduce((total, entry) => total + Number(entry.hours || 0), 0);

  const saveEntry = (e) => {
    e.preventDefault();

    if (!form.employee.trim() || !form.hours || Number(form.hours) <= 0) {
      return;
    }

    if (editingId !== null) {
      setEntries((current) =>
        current.map((entry) =>
          entry.id === editingId ? { ...form, id: editingId } : entry,
        ),
      );
    } else {
      setEntries((current) => [...current, { ...form, id: Date.now() }]);
    }

    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  };

  const editEntry = (entry) => {
    setForm({ ...entry });
    setEditingId(entry.id);
    setShowForm(true);
  };

  const deleteEntry = (id) => {
    if (window.confirm("Delete this time entry?")) {
      setEntries((current) => current.filter((entry) => entry.id !== id));
    }
  };

  const exportCSV = () => {
    const headers = [
      "Employee",
      "Client",
      "Project",
      "Date",
      "Start Time",
      "End Time",
      "Hours",
      "Billable",
      "Notes",
    ];

    const keys = [
      "employee",
      "client",
      "project",
      "date",
      "startTime",
      "endTime",
      "hours",
      "billable",
      "notes",
    ];

    const rows = entries.map((entry) =>
      keys
        .map((key) => `"${String(entry[key] ?? "").replace(/"/g, '""')}"`)
        .join(","),
    );

    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "virtualeases-timesheet.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="time-page">
      <div className="time-header">
        <div>
          <h1>Time Tracking</h1>
          <p>Track employee working hours and billable time.</p>
        </div>

        <button
          className="time-primary-btn"
          onClick={() => {
            setForm(emptyForm);
            setEditingId(null);
            setShowForm(true);
          }}
        >
          + Add Time Entry
        </button>
      </div>

      <div className="timer-card">
        <div>
          <span className="timer-label">WORK TIMER</span>
          <h2>{formatTime(seconds)}</h2>
          <p>Track your working session</p>
        </div>

        <button
          className={timerRunning ? "timer-stop" : "timer-start"}
          onClick={() => setTimerRunning(!timerRunning)}
        >
          {timerRunning ? "Stop Timer" : "Start Timer"}
        </button>
      </div>

      <div className="time-stats">
        <div className="time-stat-card">
          <span>Total Entries</span>
          <strong>{entries.length}</strong>
        </div>

        <div className="time-stat-card">
          <span>Total Hours</span>
          <strong>{totalHours.toFixed(2)} hrs</strong>
        </div>

        <div className="time-stat-card">
          <span>Billable Hours</span>
          <strong>{billableHours.toFixed(2)} hrs</strong>
        </div>

        <div className="time-stat-card">
          <span>Non-Billable Hours</span>
          <strong>{(totalHours - billableHours).toFixed(2)} hrs</strong>
        </div>
      </div>

      <div className="time-toolbar">
        <input
          placeholder="Search employee, client or project..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <button onClick={exportCSV}>Export CSV</button>
      </div>

      <div className="time-table-wrapper">
        <table className="time-table">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Client</th>
              <th>Project</th>
              <th>Date</th>
              <th>Start</th>
              <th>End</th>
              <th>Hours</th>
              <th>Type</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredEntries.map((entry) => (
              <tr key={entry.id}>
                <td>{entry.employee}</td>
                <td>{entry.client}</td>
                <td>{entry.project}</td>
                <td>{entry.date}</td>
                <td>{entry.startTime}</td>
                <td>{entry.endTime}</td>
                <td>{Number(entry.hours).toFixed(2)}</td>
                <td>
                  <span
                    className={entry.billable ? "billable" : "non-billable"}
                  >
                    {entry.billable ? "Billable" : "Non-Billable"}
                  </span>
                </td>
                <td>
                  <button onClick={() => editEntry(entry)}>Edit</button>
                  <button onClick={() => deleteEntry(entry.id)}>Delete</button>
                </td>
              </tr>
            ))}

            {filteredEntries.length === 0 && (
              <tr>
                <td colSpan="9">No time entries found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div className="time-modal">
          <form className="time-form" onSubmit={saveEntry}>
            <h2>{editingId !== null ? "Edit Time Entry" : "Add Time Entry"}</h2>

            <label>Employee</label>
            <input
              required
              value={form.employee}
              onChange={(e) => setForm({ ...form, employee: e.target.value })}
              placeholder="Employee name"
            />

            <label>Client</label>
            <input
              value={form.client}
              onChange={(e) => setForm({ ...form, client: e.target.value })}
              placeholder="Client name"
            />

            <label>Project</label>
            <input
              value={form.project}
              onChange={(e) => setForm({ ...form, project: e.target.value })}
              placeholder="Project name"
            />

            <label>Date</label>
            <input
              type="date"
              required
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />

            <label>Start Time</label>
            <input
              type="time"
              value={form.startTime}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
            />

            <label>End Time</label>
            <input
              type="time"
              value={form.endTime}
              onChange={(e) => setForm({ ...form, endTime: e.target.value })}
            />

            <label>Hours Worked</label>
            <input
              type="number"
              required
              min="0.01"
              step="0.25"
              value={form.hours}
              onChange={(e) => setForm({ ...form, hours: e.target.value })}
              placeholder="Example: 4.5"
            />

            <label className="time-checkbox">
              <input
                type="checkbox"
                checked={form.billable}
                onChange={(e) =>
                  setForm({ ...form, billable: e.target.checked })
                }
              />
              Billable hours
            </label>

            <label>Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Describe the work completed..."
            />

            <div className="time-form-actions">
              <button type="button" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button type="submit">
                {editingId !== null ? "Update Entry" : "Save Entry"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default TimeTracking;
