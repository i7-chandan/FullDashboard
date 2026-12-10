import { useEffect, useMemo, useState } from "react";
import "./Projects.css";

const STORAGE_KEY = "virtualeases_projects";

const initialProjects = [
  {
    id: 1,
    name: "Website Management",
    client: "ABC Solutions",
    description: "Website maintenance and content updates.",
    startDate: "2026-11-01",
    deadline: "2026-12-15",
    progress: 75,
    status: "In Progress",
    budget: 2500,
  },
  {
    id: 2,
    name: "Data Entry Operations",
    client: "Global Retail",
    description: "Product data entry and spreadsheet management.",
    startDate: "2026-11-05",
    deadline: "2026-12-20",
    progress: 40,
    status: "Planning",
    budget: 1800,
  },
  {
    id: 3,
    name: "Lead Generation",
    client: "Digital World",
    description: "Research and build qualified prospect lists.",
    startDate: "2026-10-15",
    deadline: "2026-11-30",
    progress: 90,
    status: "In Progress",
    budget: 3200,
  },
];

const emptyForm = {
  name: "",
  client: "",
  description: "",
  startDate: "",
  deadline: "",
  progress: 0,
  status: "Planning",
  budget: "",
};

function Projects() {
  const [projects, setProjects] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : initialProjects;
    } catch {
      return initialProjects;
    }
  });

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  }, [projects]);

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const matchesSearch =
        project.name.toLowerCase().includes(search.toLowerCase()) ||
        project.client.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "All" || project.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [projects, search, statusFilter]);

  const totalBudget = projects.reduce(
    (total, project) => total + Number(project.budget || 0),
    0,
  );

  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEditForm = (project) => {
    setEditingId(project.id);
    setForm({ ...project, budget: String(project.budget) });
    setShowForm(true);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!form.name.trim() || !form.client.trim()) {
      alert("Please enter the project name and client name.");
      return;
    }

    const projectData = {
      ...form,
      progress: Math.min(100, Math.max(0, Number(form.progress) || 0)),
      budget: Number(form.budget) || 0,
    };

    if (editingId !== null) {
      setProjects((previous) =>
        previous.map((project) =>
          project.id === editingId ? { ...project, ...projectData } : project,
        ),
      );
    } else {
      setProjects((previous) => [
        ...previous,
        { id: Date.now(), ...projectData },
      ]);
    }

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const deleteProject = (id) => {
    if (window.confirm("Are you sure you want to delete this project?")) {
      setProjects((previous) =>
        previous.filter((project) => project.id !== id),
      );
    }
  };

  const exportCSV = () => {
    const headers = [
      "Project Name",
      "Client",
      "Start Date",
      "Deadline",
      "Progress",
      "Status",
      "Budget",
    ];

    const rows = projects.map((project) => [
      project.name,
      project.client,
      project.startDate,
      project.deadline,
      `${project.progress}%`,
      project.status,
      project.budget,
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "virtualeases-projects.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const completedCount = projects.filter(
    (project) => project.status === "Completed",
  ).length;

  const activeCount = projects.filter(
    (project) => project.status === "In Progress",
  ).length;

  return (
    <div className="projects-page">
      <div className="projects-header">
        <div>
          <h1>Projects Management</h1>
          <p>Manage projects, deadlines, budgets and progress.</p>
        </div>

        <div className="projects-header-actions">
          <button className="projects-export-btn" onClick={exportCSV}>
            Export CSV
          </button>
          <button className="projects-add-btn" onClick={openAddForm}>
            + Add Project
          </button>
        </div>
      </div>

      <div className="projects-stats">
        <div className="project-stat-card">
          <span>Total Projects</span>
          <h2>{projects.length}</h2>
        </div>
        <div className="project-stat-card">
          <span>In Progress</span>
          <h2>{activeCount}</h2>
        </div>
        <div className="project-stat-card">
          <span>Completed</span>
          <h2>{completedCount}</h2>
        </div>
        <div className="project-stat-card">
          <span>Total Budget (USD)</span>
          <h2>${totalBudget.toLocaleString("en-US")}</h2>
        </div>
      </div>

      <div className="projects-toolbar">
        <input
          type="search"
          placeholder="Search project or client..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Planning">Planning</option>
          <option value="In Progress">In Progress</option>
          <option value="On Hold">On Hold</option>
          <option value="Completed">Completed</option>
        </select>
      </div>

      <div className="projects-table-card">
        <div className="projects-table-wrapper">
          <table className="projects-table">
            <thead>
              <tr>
                <th>Project</th>
                <th>Client</th>
                <th>Timeline</th>
                <th>Progress</th>
                <th>Budget</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredProjects.length > 0 ? (
                filteredProjects.map((project) => (
                  <tr key={project.id}>
                    <td>
                      <strong>{project.name}</strong>
                      <small>{project.description}</small>
                    </td>
                    <td>{project.client}</td>
                    <td>
                      <small>Start: {project.startDate || "—"}</small>
                      <small>Due: {project.deadline || "—"}</small>
                    </td>
                    <td>
                      <div className="project-progress">
                        <div className="project-progress-track">
                          <div
                            className="project-progress-fill"
                            style={{ width: `${project.progress}%` }}
                          />
                        </div>
                        <span>{project.progress}%</span>
                      </div>
                    </td>
                    <td>
                      ${Number(project.budget || 0).toLocaleString("en-US")}
                    </td>
                    <td>
                      <span
                        className={`project-status status-${project.status
                          .toLowerCase()
                          .replace(/\s+/g, "-")}`}
                      >
                        {project.status}
                      </span>
                    </td>
                    <td>
                      <div className="project-actions">
                        <button onClick={() => openEditForm(project)}>
                          Edit
                        </button>
                        <button
                          className="project-delete-btn"
                          onClick={() => deleteProject(project.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="projects-empty">
                    No projects found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="projects-modal-overlay">
          <div className="projects-modal">
            <div className="projects-modal-header">
              <div>
                <h2>{editingId ? "Edit Project" : "Add New Project"}</h2>
                <p>Enter the project information below.</p>
              </div>
              <button
                type="button"
                className="projects-close-btn"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>
                Project Name *
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter project name"
                  required
                />
              </label>

              <label>
                Client Name *
                <input
                  name="client"
                  value={form.client}
                  onChange={handleChange}
                  placeholder="Enter client name"
                  required
                />
              </label>

              <label>
                Description
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Describe the project"
                  rows="3"
                />
              </label>

              <div className="projects-form-row">
                <label>
                  Start Date
                  <input
                    type="date"
                    name="startDate"
                    value={form.startDate}
                    onChange={handleChange}
                  />
                </label>

                <label>
                  Deadline
                  <input
                    type="date"
                    name="deadline"
                    value={form.deadline}
                    onChange={handleChange}
                  />
                </label>
              </div>

              <div className="projects-form-row">
                <label>
                  Progress (%)
                  <input
                    type="number"
                    name="progress"
                    min="0"
                    max="100"
                    value={form.progress}
                    onChange={handleChange}
                  />
                </label>

                <label>
                  Budget (USD)
                  <input
                    type="number"
                    name="budget"
                    min="0"
                    value={form.budget}
                    onChange={handleChange}
                    placeholder="Enter budget"
                  />
                </label>
              </div>

              <label>
                Project Status
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                >
                  <option value="Planning">Planning</option>
                  <option value="In Progress">In Progress</option>
                  <option value="On Hold">On Hold</option>
                  <option value="Completed">Completed</option>
                </select>
              </label>

              <div className="projects-form-actions">
                <button
                  type="button"
                  className="projects-cancel-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="projects-save-btn">
                  {editingId ? "Update Project" : "Save Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Projects;
