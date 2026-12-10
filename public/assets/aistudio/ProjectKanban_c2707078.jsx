import { useEffect, useMemo, useState } from "react";
import "./ProjectKanban.css";

const STORAGE_KEY = "virtualeases_project_kanban";

const columns = [
  { id: "To Do", title: "To Do", color: "#64748b" },
  { id: "In Progress", title: "In Progress", color: "#3b82f6" },
  { id: "Review", title: "Review", color: "#f59e0b" },
  { id: "Completed", title: "Completed", color: "#10b981" },
];

const initialTasks = [
  {
    id: 1,
    title: "Website Development",
    description: "Complete the company website development.",
    status: "In Progress",
    priority: "High",
    dueDate: "",
    assignee: "Development Team",
  },
  {
    id: 2,
    title: "Lead Generation",
    description: "Find and organize potential international clients.",
    status: "To Do",
    priority: "Medium",
    dueDate: "",
    assignee: "Sales Team",
  },
  {
    id: 3,
    title: "Data Entry Project",
    description: "Complete client data entry work.",
    status: "Review",
    priority: "Low",
    dueDate: "",
    assignee: "Operations Team",
  },
  {
    id: 4,
    title: "Client Onboarding",
    description: "Finish the client onboarding process.",
    status: "Completed",
    priority: "Medium",
    dueDate: "",
    assignee: "Admin Team",
  },
];

function ProjectKanban() {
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
    description: "",
    status: "To Do",
    priority: "Medium",
    dueDate: "",
    assignee: "",
  };

  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const query = search.toLowerCase();

    return tasks.filter((task) =>
      [task.title, task.description, task.assignee, task.priority]
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
  }, [tasks, search]);

  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEditForm = (task) => {
    setEditingId(task.id);
    setForm({
      title: task.title || "",
      description: task.description || "",
      status: task.status || "To Do",
      priority: task.priority || "Medium",
      dueDate: task.dueDate || "",
      assignee: task.assignee || "",
    });
    setShowForm(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!form.title.trim()) {
      alert("Please enter a task title.");
      return;
    }

    if (editingId !== null) {
      setTasks((previous) =>
        previous.map((task) =>
          task.id === editingId ? { ...task, ...form } : task,
        ),
      );
    } else {
      setTasks((previous) => [...previous, { id: Date.now(), ...form }]);
    }

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const moveTask = (id, status) => {
    setTasks((previous) =>
      previous.map((task) => (task.id === id ? { ...task, status } : task)),
    );
  };

  const deleteTask = (id) => {
    if (window.confirm("Are you sure you want to delete this task?")) {
      setTasks((previous) => previous.filter((task) => task.id !== id));
    }
  };

  const completedCount = tasks.filter(
    (task) => task.status === "Completed",
  ).length;

  const activeCount = tasks.filter(
    (task) => task.status === "In Progress",
  ).length;

  const reviewCount = tasks.filter((task) => task.status === "Review").length;

  return (
    <div className="kanban-page">
      <div className="kanban-header">
        <div>
          <span className="kanban-eyebrow">PROJECT MANAGEMENT</span>
          <h1>Project Kanban Board</h1>
          <p>Organize projects, track progress and manage team tasks.</p>
        </div>

        <button className="kanban-add-btn" onClick={openAddForm}>
          + Add New Task
        </button>
      </div>

      <div className="kanban-stats">
        <div className="kanban-stat-card">
          <span>Total Tasks</span>
          <h2>{tasks.length}</h2>
        </div>

        <div className="kanban-stat-card">
          <span>In Progress</span>
          <h2>{activeCount}</h2>
        </div>

        <div className="kanban-stat-card">
          <span>In Review</span>
          <h2>{reviewCount}</h2>
        </div>

        <div className="kanban-stat-card">
          <span>Completed</span>
          <h2>{completedCount}</h2>
        </div>
      </div>

      <div className="kanban-toolbar">
        <input
          type="text"
          placeholder="Search tasks, descriptions or assignees..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <span>{filteredTasks.length} tasks found</span>
      </div>

      <div className="kanban-board">
        {columns.map((column) => {
          const columnTasks = filteredTasks.filter(
            (task) => task.status === column.id,
          );

          return (
            <div className="kanban-column" key={column.id}>
              <div className="kanban-column-header">
                <div className="kanban-column-title">
                  <span
                    className="kanban-column-dot"
                    style={{ backgroundColor: column.color }}
                  />
                  <h3>{column.title}</h3>
                </div>

                <span className="kanban-count">{columnTasks.length}</span>
              </div>

              <div className="kanban-task-list">
                {columnTasks.length === 0 ? (
                  <div className="kanban-empty">No tasks in this column</div>
                ) : (
                  columnTasks.map((task) => (
                    <div className="kanban-task-card" key={task.id}>
                      <div className="kanban-task-top">
                        <span
                          className={`kanban-priority ${task.priority.toLowerCase()}`}
                        >
                          {task.priority}
                        </span>

                        <button
                          className="kanban-delete-btn"
                          onClick={() => deleteTask(task.id)}
                          title="Delete task"
                        >
                          ×
                        </button>
                      </div>

                      <h4>{task.title}</h4>
                      <p className="kanban-task-description">
                        {task.description || "No description provided."}
                      </p>

                      <div className="kanban-task-meta">
                        <span>👤 {task.assignee || "Unassigned"}</span>
                        {task.dueDate && <span>📅 {task.dueDate}</span>}
                      </div>

                      <div className="kanban-task-actions">
                        <button onClick={() => openEditForm(task)}>Edit</button>

                        <select
                          aria-label={`Move ${task.title}`}
                          value={task.status}
                          onChange={(e) => moveTask(task.id, e.target.value)}
                        >
                          {columns.map((item) => (
                            <option key={item.id} value={item.id}>
                              Move to: {item.title}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <button className="kanban-add-column-btn" onClick={openAddForm}>
                + Add Task
              </button>
            </div>
          );
        })}
      </div>

      {showForm && (
        <div className="kanban-modal-overlay">
          <div className="kanban-modal">
            <div className="kanban-modal-header">
              <div>
                <h2>{editingId !== null ? "Edit Task" : "Create New Task"}</h2>
                <p>Enter the task information below.</p>
              </div>

              <button
                className="kanban-close-btn"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>Task Title *</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Enter task title"
              />

              <label>Description</label>
              <textarea
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Enter task description"
                rows="3"
              />

              <div className="kanban-form-row">
                <div>
                  <label>Status</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value })
                    }
                  >
                    {columns.map((column) => (
                      <option key={column.id} value={column.id}>
                        {column.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label>Priority</label>
                  <select
                    value={form.priority}
                    onChange={(e) =>
                      setForm({ ...form, priority: e.target.value })
                    }
                  >
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                  </select>
                </div>
              </div>

              <label>Assigned To</label>
              <input
                value={form.assignee}
                onChange={(e) => setForm({ ...form, assignee: e.target.value })}
                placeholder="Enter employee or team name"
              />

              <label>Due Date</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              />

              <div className="kanban-modal-actions">
                <button
                  type="button"
                  className="kanban-cancel-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="kanban-save-btn">
                  {editingId !== null ? "Update Task" : "Create Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProjectKanban;
