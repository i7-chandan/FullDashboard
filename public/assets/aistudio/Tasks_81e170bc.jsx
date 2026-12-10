import { useEffect, useState } from "react";
import "./Tasks.css";

const STORAGE_KEY = "virtualeases_tasks";

const initialTasks = [
  {
    id: 1,
    title: "Complete client data entry",
    client: "US Global Solutions",
    assignedTo: "Admin Assistant",
    priority: "High",
    status: "In Progress",
    dueDate: "2026-12-05",
  },
  {
    id: 2,
    title: "Prepare weekly report",
    client: "UK Bright Marketing",
    assignedTo: "Data Entry Executive",
    priority: "Medium",
    status: "To Do",
    dueDate: "2026-12-08",
  },
];

function Tasks() {
  const [tasks, setTasks] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : initialTasks;
    } catch {
      return initialTasks;
    }
  });

  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const emptyForm = {
    title: "",
    client: "",
    assignedTo: "",
    priority: "Medium",
    status: "To Do",
    dueDate: "",
  };

  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }, [tasks]);

  const filteredTasks = tasks.filter((task) =>
    `${task.title} ${task.client} ${task.assignedTo}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  const saveTask = (e) => {
    e.preventDefault();

    if (!form.title.trim()) return;

    if (editingId !== null) {
      setTasks((current) =>
        current.map((task) =>
          task.id === editingId ? { ...form, id: editingId } : task,
        ),
      );
    } else {
      setTasks((current) => [...current, { ...form, id: Date.now() }]);
    }

    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  };

  const editTask = (task) => {
    setForm({
      title: task.title,
      client: task.client,
      assignedTo: task.assignedTo,
      priority: task.priority,
      status: task.status,
      dueDate: task.dueDate,
    });
    setEditingId(task.id);
    setShowForm(true);
  };

  const deleteTask = (id) => {
    if (window.confirm("Are you sure you want to delete this task?")) {
      setTasks((current) => current.filter((task) => task.id !== id));
    }
  };

  const updateStatus = (id, status) => {
    setTasks((current) =>
      current.map((task) => (task.id === id ? { ...task, status } : task)),
    );
  };

  const exportCSV = () => {
    const headers = [
      "Title",
      "Client",
      "Assigned To",
      "Priority",
      "Status",
      "Due Date",
    ];
    const rows = tasks.map((task) =>
      headers
        .map(
          (header) =>
            `"${String(task[header.replace(" ", "").charAt(0).toLowerCase() + header.replace(" ", "").slice(1)] || "").replace(/"/g, '""')}"`,
        )
        .join(","),
    );

    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "virtualeases-tasks.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="tasks-page">
      <div className="tasks-header">
        <div>
          <h1>Tasks Management</h1>
          <p>Manage and track your business tasks.</p>
        </div>
        <button
          onClick={() => {
            setForm(emptyForm);
            setEditingId(null);
            setShowForm(true);
          }}
        >
          + Add New Task
        </button>
      </div>

      <div className="tasks-stats">
        <div className="tasks-stat-card">
          <h3>Total Tasks</h3>
          <strong>{tasks.length}</strong>
        </div>
        <div className="tasks-stat-card">
          <h3>To Do</h3>
          <strong>{tasks.filter((t) => t.status === "To Do").length}</strong>
        </div>
        <div className="tasks-stat-card">
          <h3>In Progress</h3>
          <strong>
            {tasks.filter((t) => t.status === "In Progress").length}
          </strong>
        </div>
        <div className="tasks-stat-card">
          <h3>Completed</h3>
          <strong>
            {tasks.filter((t) => t.status === "Completed").length}
          </strong>
        </div>
      </div>

      <div className="tasks-toolbar">
        <input
          type="text"
          placeholder="Search tasks..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button onClick={exportCSV}>Export CSV</button>
      </div>

      <div className="tasks-table-wrapper">
        <table className="tasks-table">
          <thead>
            <tr>
              <th>Task</th>
              <th>Client</th>
              <th>Assigned To</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Due Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredTasks.map((task) => (
              <tr key={task.id}>
                <td>{task.title}</td>
                <td>{task.client}</td>
                <td>{task.assignedTo}</td>
                <td>{task.priority}</td>
                <td>
                  <select
                    value={task.status}
                    onChange={(e) => updateStatus(task.id, e.target.value)}
                  >
                    <option>To Do</option>
                    <option>In Progress</option>
                    <option>Review</option>
                    <option>Completed</option>
                  </select>
                </td>
                <td>{task.dueDate}</td>
                <td>
                  <button onClick={() => editTask(task)}>Edit</button>
                  <button onClick={() => deleteTask(task.id)}>Delete</button>
                </td>
              </tr>
            ))}
            {filteredTasks.length === 0 && (
              <tr>
                <td colSpan="7">No tasks found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div className="tasks-modal">
          <form onSubmit={saveTask} className="tasks-form">
            <h2>{editingId !== null ? "Edit Task" : "Add New Task"}</h2>

            <label>Task Title</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />

            <label>Client</label>
            <input
              value={form.client}
              onChange={(e) => setForm({ ...form, client: e.target.value })}
            />

            <label>Assigned To</label>
            <input
              value={form.assignedTo}
              onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
            />

            <label>Priority</label>
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            >
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
              <option>Urgent</option>
            </select>

            <label>Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option>To Do</option>
              <option>In Progress</option>
              <option>Review</option>
              <option>Completed</option>
            </select>

            <label>Due Date</label>
            <input
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            />

            <div className="tasks-form-actions">
              <button type="button" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button type="submit">
                {editingId !== null ? "Update Task" : "Save Task"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default Tasks;
