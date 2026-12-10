import { useEffect, useState } from "react";
import "./RolesPermissions.css";

const defaultRoles = [
  {
    id: 1,
    name: "Super Admin",
    description: "Complete access to all business operations",
    users: 1,
    permissions: [
      "Dashboard",
      "Clients",
      "Leads",
      "Projects",
      "Tasks",
      "Employees",
      "Attendance",
      "Performance",
      "Employee Portal",
      "Client Portal",
      "Time Tracking",
      "Calendar",
      "Invoices",
      "Payments",
      "Revenue Analytics",
      "Expenses",
      "Profit & Loss",
      "Payroll",
      "Documents",
      "Reports",
      "Settings",
    ],
  },
  {
    id: 2,
    name: "Admin",
    description: "Manage daily business operations",
    users: 2,
    permissions: [
      "Dashboard",
      "Clients",
      "Leads",
      "Projects",
      "Tasks",
      "Employees",
      "Attendance",
      "Time Tracking",
      "Calendar",
      "Invoices",
      "Payments",
      "Expenses",
      "Documents",
      "Reports",
    ],
  },
  {
    id: 3,
    name: "Manager",
    description: "Manage teams, projects and tasks",
    users: 4,
    permissions: [
      "Dashboard",
      "Projects",
      "Tasks",
      "Employees",
      "Attendance",
      "Performance",
      "Time Tracking",
      "Calendar",
      "Reports",
    ],
  },
  {
    id: 4,
    name: "Employee",
    description: "Access assigned work and employee records",
    users: 12,
    permissions: [
      "Dashboard",
      "Tasks",
      "Attendance",
      "Employee Portal",
      "Time Tracking",
      "Calendar",
    ],
  },
  {
    id: 5,
    name: "Client",
    description: "Access client portal and business updates",
    users: 8,
    permissions: ["Client Portal"],
  },
];

const modules = [
  "Dashboard",
  "Clients",
  "Leads",
  "Projects",
  "Tasks",
  "Employees",
  "Attendance",
  "Performance",
  "Employee Portal",
  "Client Portal",
  "Time Tracking",
  "Calendar",
  "Invoices",
  "Payments",
  "Revenue Analytics",
  "Expenses",
  "Profit & Loss",
  "Payroll",
  "Documents",
  "Reports",
  "Settings",
];

function RolesPermissions() {
  const [roles, setRoles] = useState(() => {
    try {
      const saved = localStorage.getItem("virtualeases_roles");
      return saved ? JSON.parse(saved) : defaultRoles;
    } catch {
      return defaultRoles;
    }
  });

  const [selectedRole, setSelectedRole] = useState(1);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: "", description: "" });

  useEffect(() => {
    localStorage.setItem("virtualeases_roles", JSON.stringify(roles));
  }, [roles]);

  const currentRole = roles.find((role) => role.id === selectedRole);

  const filteredRoles = roles.filter((role) =>
    role.name.toLowerCase().includes(search.toLowerCase()),
  );

  const togglePermission = (module) => {
    setRoles((previous) =>
      previous.map((role) =>
        role.id === selectedRole
          ? {
              ...role,
              permissions: role.permissions.includes(module)
                ? role.permissions.filter((item) => item !== module)
                : [...role.permissions, module],
            }
          : role,
      ),
    );
  };

  const openCreateForm = () => {
    setEditingId(null);
    setForm({ name: "", description: "" });
    setShowForm(true);
  };

  const openEditForm = (role) => {
    setEditingId(role.id);
    setForm({ name: role.name, description: role.description });
    setShowForm(true);
  };

  const saveRole = (event) => {
    event.preventDefault();

    if (!form.name.trim()) return;

    if (editingId) {
      setRoles((previous) =>
        previous.map((role) =>
          role.id === editingId
            ? {
                ...role,
                name: form.name.trim(),
                description: form.description.trim(),
              }
            : role,
        ),
      );
    } else {
      const newRole = {
        id: Date.now(),
        name: form.name.trim(),
        description: form.description.trim(),
        users: 0,
        permissions: [],
      };

      setRoles((previous) => [...previous, newRole]);
      setSelectedRole(newRole.id);
    }

    setShowForm(false);
  };

  const deleteRole = (role) => {
    if (role.name === "Super Admin") {
      alert("The Super Admin role cannot be deleted.");
      return;
    }

    if (!window.confirm(`Delete the ${role.name} role?`)) return;

    setRoles((previous) => previous.filter((item) => item.id !== role.id));

    if (selectedRole === role.id) {
      const nextRole = roles.find((item) => item.id !== role.id);
      setSelectedRole(nextRole?.id || null);
    }
  };

  const totalUsers = roles.reduce((total, role) => total + role.users, 0);

  return (
    <div className="rp-page">
      <div className="rp-header">
        <div>
          <span className="rp-eyebrow">ACCESS MANAGEMENT</span>
          <h1>Roles & Permissions</h1>
          <p>Manage user roles and control access across VirtualEases.</p>
        </div>
        <button className="rp-primary-btn" onClick={openCreateForm}>
          + Create New Role
        </button>
      </div>

      <div className="rp-stats">
        <div className="rp-stat-card">
          <span>Total Roles</span>
          <strong>{roles.length}</strong>
          <small>Configured roles</small>
        </div>
        <div className="rp-stat-card">
          <span>Total Users</span>
          <strong>{totalUsers}</strong>
          <small>Across all roles</small>
        </div>
        <div className="rp-stat-card">
          <span>Available Modules</span>
          <strong>{modules.length}</strong>
          <small>Manageable modules</small>
        </div>
      </div>

      <div className="rp-workspace">
        <section className="rp-role-panel">
          <div className="rp-panel-heading">
            <h2>All Roles</h2>
            <span>{roles.length}</span>
          </div>

          <input
            className="rp-search"
            placeholder="Search roles..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <div className="rp-role-list">
            {filteredRoles.map((role) => (
              <button
                key={role.id}
                className={`rp-role-item ${selectedRole === role.id ? "active" : ""}`}
                onClick={() => setSelectedRole(role.id)}
              >
                <span className="rp-role-icon">
                  {role.name === "Super Admin" ? "♛" : "♙"}
                </span>
                <span className="rp-role-info">
                  <strong>{role.name}</strong>
                  <small>{role.users} users</small>
                </span>
                <span>›</span>
              </button>
            ))}

            {filteredRoles.length === 0 && (
              <p className="rp-empty">No roles found.</p>
            )}
          </div>
        </section>

        <section className="rp-permission-panel">
          {currentRole ? (
            <>
              <div className="rp-permission-header">
                <div>
                  <span className="rp-eyebrow">ROLE CONFIGURATION</span>
                  <h2>{currentRole.name}</h2>
                  <p>{currentRole.description}</p>
                </div>
                <div className="rp-actions">
                  <button
                    className="rp-secondary-btn"
                    onClick={() => openEditForm(currentRole)}
                  >
                    Edit Role
                  </button>
                  <button
                    className="rp-delete-btn"
                    onClick={() => deleteRole(currentRole)}
                  >
                    Delete
                  </button>
                </div>
              </div>

              <div className="rp-permission-summary">
                <strong>
                  {currentRole.permissions.length} of {modules.length}
                </strong>
                <span>Modules enabled for this role</span>
              </div>

              <div className="rp-module-heading">
                <h3>Module Permissions</h3>
                <span>Select the modules this role can access</span>
              </div>

              <div className="rp-module-grid">
                {modules.map((module) => (
                  <label className="rp-module-item" key={module}>
                    <input
                      type="checkbox"
                      checked={currentRole.permissions.includes(module)}
                      onChange={() => togglePermission(module)}
                      disabled={currentRole.name === "Super Admin"}
                    />
                    <span>{module}</span>
                  </label>
                ))}
              </div>

              {currentRole.name === "Super Admin" && (
                <p className="rp-notice">
                  Super Admin has full access and its permissions cannot be
                  changed here.
                </p>
              )}
            </>
          ) : (
            <div className="rp-empty">
              Select a role to manage its permissions.
            </div>
          )}
        </section>
      </div>

      {showForm && (
        <div className="rp-modal-overlay">
          <form className="rp-modal" onSubmit={saveRole}>
            <h2>{editingId ? "Edit Role" : "Create New Role"}</h2>

            <label>Role Name</label>
            <input
              required
              value={form.name}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
              placeholder="e.g. Finance Manager"
            />

            <label>Description</label>
            <textarea
              value={form.description}
              onChange={(event) =>
                setForm({ ...form, description: event.target.value })
              }
              placeholder="Describe this role..."
              rows="3"
            />

            <div className="rp-modal-actions">
              <button
                type="button"
                className="rp-secondary-btn"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
              <button type="submit" className="rp-primary-btn">
                Save Role
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default RolesPermissions;
