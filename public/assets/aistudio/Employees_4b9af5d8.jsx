import { useEffect, useMemo, useState } from "react";
import "./Employees.css";

const STORAGE_KEY = "virtualeases_employees";

const emptyEmployee = {
  name: "",
  email: "",
  phone: "",
  role: "",
  department: "Operations",
  employmentType: "Full-time",
  paymentType: "Hourly",
  currency: "USD",
  payRate: "",
  startDate: "",
  status: "Active",
};

const initialEmployees = [
  {
    id: "VE-EMP-001",
    name: "Alex Johnson",
    email: "alex@example.com",
    phone: "+1 202 555 0142",
    role: "Virtual Assistant",
    department: "Operations",
    employmentType: "Full-time",
    paymentType: "Hourly",
    currency: "USD",
    payRate: 3,
    startDate: "2026-01-15",
    status: "Active",
  },
  {
    id: "VE-EMP-002",
    name: "Sarah Williams",
    email: "sarah@example.com",
    phone: "+91 9876543210",
    role: "Data Entry Specialist",
    department: "Data Management",
    employmentType: "Part-time",
    paymentType: "Monthly",
    currency: "INR",
    payRate: 18000,
    startDate: "2026-02-01",
    status: "Active",
  },
  {
    id: "VE-EMP-003",
    name: "Michael Brown",
    email: "michael@example.com",
    phone: "+44 7700 900123",
    role: "Lead Generation Specialist",
    department: "Sales",
    employmentType: "Freelancer",
    paymentType: "Hourly",
    currency: "USD",
    payRate: 5,
    startDate: "2026-03-10",
    status: "Inactive",
  },
];

function getInitialEmployees() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved !== null) {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : initialEmployees;
    }
  } catch (error) {
    console.error("Could not load employee records:", error);
  }
  return initialEmployees;
}

function Employees() {
  const [employees, setEmployees] = useState(getInitialEmployees);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyEmployee);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(employees));
    } catch (err) {
      console.error("Could not save employee records:", err);
      setError("Unable to save records in browser storage.");
    }
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    const term = search.toLowerCase().trim();

    return employees.filter((employee) => {
      const matchesSearch = [
        employee.id,
        employee.name,
        employee.email,
        employee.phone,
        employee.role,
        employee.department,
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(term),
      );

      const matchesStatus =
        statusFilter === "All" || employee.status === statusFilter;

      const matchesType =
        typeFilter === "All" || employee.employmentType === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [employees, search, statusFilter, typeFilter]);

  const activeCount = employees.filter(
    (employee) => employee.status === "Active",
  ).length;

  const inactiveCount = employees.filter(
    (employee) => employee.status === "Inactive",
  ).length;

  function openAddModal() {
    setEditingId(null);
    setForm({ ...emptyEmployee });
    setError("");
    setModalOpen(true);
  }

  function openEditModal(employee) {
    setEditingId(employee.id);
    setForm({
      ...emptyEmployee,
      ...employee,
      payRate: String(employee.payRate),
    });
    setError("");
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditingId(null);
    setForm({ ...emptyEmployee });
    setError("");
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.role.trim() ||
      !form.payRate ||
      Number(form.payRate) <= 0
    ) {
      setError(
        "Please complete all required fields and enter a valid pay rate.",
      );
      return;
    }

    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!validEmail.test(form.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    const duplicateEmail = employees.some(
      (employee) =>
        employee.email.toLowerCase() === form.email.trim().toLowerCase() &&
        employee.id !== editingId,
    );

    if (duplicateEmail) {
      setError("This email address is already registered.");
      return;
    }

    const employeeData = {
      ...form,
      name: form.name.trim(),
      email: form.email.trim(),
      role: form.role.trim(),
      phone: form.phone.trim(),
      payRate: Number(form.payRate),
    };

    if (editingId) {
      setEmployees((previous) =>
        previous.map((employee) =>
          employee.id === editingId
            ? { ...employee, ...employeeData }
            : employee,
        ),
      );
    } else {
      const employee = {
        ...employeeData,
        id: `VE-EMP-${Date.now().toString().slice(-8)}`,
      };

      setEmployees((previous) => [employee, ...previous]);
    }

    closeModal();
  }

  function deleteEmployee(id) {
    const employee = employees.find((item) => item.id === id);

    if (
      employee &&
      window.confirm(`Delete ${employee.name}'s employee record?`)
    ) {
      setEmployees((previous) => previous.filter((item) => item.id !== id));
    }
  }

  function exportCSV() {
    const headers = [
      "Employee ID",
      "Name",
      "Email",
      "Phone",
      "Role",
      "Department",
      "Employment Type",
      "Payment Type",
      "Currency",
      "Pay Rate",
      "Start Date",
      "Status",
    ];

    const rows = filteredEmployees.map((employee) => [
      employee.id,
      employee.name,
      employee.email,
      employee.phone,
      employee.role,
      employee.department,
      employee.employmentType,
      employee.paymentType,
      employee.currency,
      employee.payRate,
      employee.startDate,
      employee.status,
    ]);

    const escapeCSV = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCSV).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "virtualeases-employees.csv";
    link.click();

    URL.revokeObjectURL(url);
  }

  function formatPay(employee) {
    const symbol = employee.currency === "USD" ? "$" : "₹";
    const amount = new Intl.NumberFormat("en-IN", {
      maximumFractionDigits: 2,
    }).format(employee.payRate);

    return `${symbol}${amount} / ${employee.paymentType === "Hourly" ? "hr" : "month"}`;
  }

  return (
    <div className="employees-page">
      <div className="employees-heading">
        <div>
          <span className="employees-eyebrow">TEAM MANAGEMENT</span>
          <h1>Employee Management</h1>
          <p>Manage your VirtualEases employees and payment details.</p>
        </div>

        <button className="employee-add-button" onClick={openAddModal}>
          + Add New Employee
        </button>
      </div>

      <section className="employee-statistics">
        <article className="employee-stat-card">
          <span>Total Employees</span>
          <strong>{employees.length}</strong>
          <small>Registered team members</small>
        </article>

        <article className="employee-stat-card">
          <span>Active Employees</span>
          <strong>{activeCount}</strong>
          <small>Currently working</small>
        </article>

        <article className="employee-stat-card">
          <span>Inactive Employees</span>
          <strong>{inactiveCount}</strong>
          <small>Not currently active</small>
        </article>
      </section>

      <section className="employees-table-container">
        <div className="employees-toolbar">
          <div>
            <h2>Employee Directory</h2>
            <p>View, search, update and manage your team.</p>
          </div>

          <div className="employee-controls">
            <input
              className="employee-search"
              type="search"
              placeholder="Search employees..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <select
              className="employee-filter"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>

            <select
              className="employee-filter"
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
            >
              <option value="All">All Employment</option>
              <option value="Full-time">Full-time</option>
              <option value="Part-time">Part-time</option>
              <option value="Freelancer">Freelancer</option>
              <option value="Contract">Contract</option>
            </select>

            <button className="employee-export-button" onClick={exportCSV}>
              ↓ Export CSV
            </button>
          </div>
        </div>

        <div className="employees-table-scroll">
          <table className="employees-table">
            <thead>
              <tr>
                <th>EMPLOYEE</th>
                <th>ROLE / DEPARTMENT</th>
                <th>EMPLOYMENT</th>
                <th>PAYMENT</th>
                <th>START DATE</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {filteredEmployees.length > 0 ? (
                filteredEmployees.map((employee) => (
                  <tr key={employee.id}>
                    <td>
                      <strong className="employee-name">{employee.name}</strong>
                      <small className="employee-subtext">{employee.id}</small>
                      <small className="employee-subtext">
                        {employee.email}
                      </small>
                    </td>

                    <td>
                      <strong>{employee.role}</strong>
                      <small className="employee-subtext">
                        {employee.department}
                      </small>
                    </td>

                    <td>{employee.employmentType}</td>

                    <td>
                      <strong className="employee-pay">
                        {formatPay(employee)}
                      </strong>
                      <small className="employee-subtext">
                        {employee.paymentType} payment
                      </small>
                    </td>

                    <td>{employee.startDate || "—"}</td>

                    <td>
                      <span
                        className={`employee-status ${
                          employee.status === "Active"
                            ? "employee-status-active"
                            : "employee-status-inactive"
                        }`}
                      >
                        {employee.status}
                      </span>
                    </td>

                    <td>
                      <div className="employee-actions">
                        <button
                          className="employee-edit-button"
                          onClick={() => openEditModal(employee)}
                          title="Edit employee"
                        >
                          Edit
                        </button>

                        <button
                          className="employee-delete-button"
                          onClick={() => deleteEmployee(employee.id)}
                          title="Delete employee"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="employees-empty">
                    No employees found. Try another search or add an employee.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="employees-table-footer">
          Showing {filteredEmployees.length} of {employees.length} employees
        </div>
      </section>

      {modalOpen && (
        <div
          className="employee-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div
            className="employee-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="employee-modal-title"
          >
            <div className="employee-modal-header">
              <div>
                <h2 id="employee-modal-title">
                  {editingId ? "Edit Employee" : "Add New Employee"}
                </h2>
                <p>
                  {editingId
                    ? "Update employee information."
                    : "Enter the details of your new team member."}
                </p>
              </div>

              <button
                type="button"
                className="employee-close-button"
                onClick={closeModal}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="employee-form-grid">
                <label>
                  Full Name *
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Enter full name"
                    required
                  />
                </label>

                <label>
                  Email Address *
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="employee@example.com"
                    required
                  />
                </label>

                <label>
                  Phone Number
                  <input
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Enter phone number"
                  />
                </label>

                <label>
                  Job Role *
                  <input
                    name="role"
                    value={form.role}
                    onChange={handleChange}
                    placeholder="e.g. Virtual Assistant"
                    required
                  />
                </label>

                <label>
                  Department
                  <select
                    name="department"
                    value={form.department}
                    onChange={handleChange}
                  >
                    <option>Operations</option>
                    <option>Data Management</option>
                    <option>Customer Support</option>
                    <option>Sales</option>
                    <option>Marketing</option>
                    <option>Administration</option>
                    <option>Technology</option>
                  </select>
                </label>

                <label>
                  Employment Type
                  <select
                    name="employmentType"
                    value={form.employmentType}
                    onChange={handleChange}
                  >
                    <option>Full-time</option>
                    <option>Part-time</option>
                    <option>Freelancer</option>
                    <option>Contract</option>
                  </select>
                </label>

                <label>
                  Payment Type
                  <select
                    name="paymentType"
                    value={form.paymentType}
                    onChange={handleChange}
                  >
                    <option>Hourly</option>
                    <option>Monthly</option>
                  </select>
                </label>

                <label>
                  Payment Currency
                  <select
                    name="currency"
                    value={form.currency}
                    onChange={handleChange}
                  >
                    <option value="USD">USD ($)</option>
                    <option value="INR">INR (₹)</option>
                  </select>
                </label>

                <label>
                  {form.paymentType === "Hourly"
                    ? "Hourly Rate *"
                    : "Monthly Salary *"}
                  <input
                    type="number"
                    name="payRate"
                    value={form.payRate}
                    onChange={handleChange}
                    placeholder="Enter payment amount"
                    min="0.01"
                    step="0.01"
                    required
                  />
                </label>

                <label>
                  Joining Date
                  <input
                    type="date"
                    name="startDate"
                    value={form.startDate}
                    onChange={handleChange}
                  />
                </label>

                <label>
                  Employment Status
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    <option>Active</option>
                    <option>Inactive</option>
                  </select>
                </label>
              </div>

              {error && (
                <p className="employee-form-error" role="alert">
                  {error}
                </p>
              )}

              <div className="employee-form-actions">
                <button
                  type="button"
                  className="employee-cancel-button"
                  onClick={closeModal}
                >
                  Cancel
                </button>

                <button type="submit" className="employee-save-button">
                  {editingId ? "Save Changes" : "Register Employee"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Employees;
