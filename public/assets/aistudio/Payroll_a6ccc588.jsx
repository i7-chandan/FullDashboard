import { useEffect, useMemo, useState } from "react";
import "./Payroll.css";

const EMPLOYEE_KEY = "virtualeases_employees";
const PAYROLL_KEY = "virtualeases_payroll";

const readStorage = (key) => {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
};

const saveStorage = (key, data) => {
  localStorage.setItem(key, JSON.stringify(data));
};

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const formatMoney = (amount, currency) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

const emptyForm = {
  employeeId: "",
  employeeName: "",
  month: today().slice(0, 7),
  salaryType: "Monthly",
  basicSalary: "",
  bonus: "0",
  deductions: "0",
  currency: "INR",
  paymentDate: today(),
  status: "Pending",
  notes: "",
};

function Payroll() {
  const [employees, setEmployees] = useState([]);
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [monthFilter, setMonthFilter] = useState(today().slice(0, 7));
  const [currencyFilter, setCurrencyFilter] = useState("All");

  useEffect(() => {
    setEmployees(readStorage(EMPLOYEE_KEY));
    setRecords(readStorage(PAYROLL_KEY));
  }, []);

  const updateRecords = (nextRecords) => {
    setRecords(nextRecords);
    saveStorage(PAYROLL_KEY, nextRecords);
  };

  const selectedEmployee = employees.find(
    (employee) => String(employee.id) === String(form.employeeId),
  );

  const handleEmployeeChange = (id) => {
    const employee = employees.find((item) => String(item.id) === String(id));

    setForm((previous) => ({
      ...previous,
      employeeId: id,
      employeeName: employee?.name || employee?.employeeName || "",
      currency: employee?.currency || "INR",
      salaryType: employee?.salaryType || employee?.paymentType || "Monthly",
      basicSalary:
        employee?.salary ||
        employee?.monthlySalary ||
        employee?.hourlyRate ||
        "",
    }));
  };

  const totalSalary =
    Math.max(0, Number(form.basicSalary) || 0) +
    Math.max(0, Number(form.bonus) || 0) -
    Math.max(0, Number(form.deductions) || 0);

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const matchesSearch = (record.employeeName || "")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesMonth = !monthFilter || record.month === monthFilter;
      const matchesCurrency =
        currencyFilter === "All" || record.currency === currencyFilter;

      return matchesSearch && matchesMonth && matchesCurrency;
    });
  }, [records, search, monthFilter, currencyFilter]);

  const completedRecords = filteredRecords.filter(
    (record) => record.status === "Paid",
  );

  const pendingRecords = filteredRecords.filter(
    (record) => record.status === "Pending",
  );

  const calculateTotal = (items, currency) =>
    items
      .filter((item) => item.currency === currency)
      .reduce((total, item) => total + Number(item.netSalary || 0), 0);

  const usdPaid = calculateTotal(completedRecords, "USD");
  const inrPaid = calculateTotal(completedRecords, "INR");
  const usdPending = calculateTotal(pendingRecords, "USD");
  const inrPending = calculateTotal(pendingRecords, "INR");

  const openAddForm = () => {
    setEditingId(null);
    setForm({ ...emptyForm, month: monthFilter || today().slice(0, 7) });
    setShowForm(true);
  };

  const editRecord = (record) => {
    setEditingId(record.id);
    setForm({
      employeeId: record.employeeId || "",
      employeeName: record.employeeName || "",
      month: record.month || today().slice(0, 7),
      salaryType: record.salaryType || "Monthly",
      basicSalary: String(record.basicSalary ?? ""),
      bonus: String(record.bonus ?? 0),
      deductions: String(record.deductions ?? 0),
      currency: record.currency || "INR",
      paymentDate: record.paymentDate || today(),
      status: record.status || "Pending",
      notes: record.notes || "",
    });
    setShowForm(true);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!form.employeeName.trim()) {
      alert("Please enter an employee name.");
      return;
    }

    if (!form.month || Number(form.basicSalary) <= 0) {
      alert("Please enter a valid payroll month and basic salary.");
      return;
    }

    if (
      Number(form.bonus) < 0 ||
      Number(form.deductions) < 0 ||
      totalSalary < 0
    ) {
      alert("Bonus and deductions must be valid non-negative amounts.");
      return;
    }

    const record = {
      ...form,
      id: editingId || Date.now(),
      basicSalary: Number(form.basicSalary),
      bonus: Number(form.bonus || 0),
      deductions: Number(form.deductions || 0),
      netSalary: totalSalary,
      createdAt: editingId
        ? records.find((item) => item.id === editingId)?.createdAt
        : new Date().toISOString(),
    };

    const nextRecords = editingId
      ? records.map((item) => (item.id === editingId ? record : item))
      : [record, ...records];

    updateRecords(nextRecords);
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const deleteRecord = (id) => {
    if (!window.confirm("Delete this payroll record?")) return;
    updateRecords(records.filter((item) => item.id !== id));
  };

  const exportCSV = () => {
    const rows = [
      [
        "Employee",
        "Month",
        "Salary Type",
        "Basic Salary",
        "Bonus",
        "Deductions",
        "Net Salary",
        "Currency",
        "Payment Date",
        "Status",
      ],
      ...filteredRecords.map((record) => [
        record.employeeName,
        record.month,
        record.salaryType,
        record.basicSalary,
        record.bonus,
        record.deductions,
        record.netSalary,
        record.currency,
        record.paymentDate,
        record.status,
      ]),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "virtualeases-payroll.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="payroll-page">
      <header className="payroll-header">
        <div>
          <span className="payroll-eyebrow">HUMAN RESOURCE MANAGEMENT</span>
          <h1>Payroll Management</h1>
          <p>Manage employee salaries, bonuses, deductions and payments.</p>
        </div>
        <div className="payroll-header-actions">
          <button className="payroll-export" onClick={exportCSV}>
            ↓ Export CSV
          </button>
          <button className="payroll-primary" onClick={openAddForm}>
            + Add Payroll
          </button>
        </div>
      </header>

      <section className="payroll-stats">
        <article className="payroll-stat">
          <span>Employees</span>
          <h2>{employees.length}</h2>
          <p>Registered employee records</p>
        </article>
        <article className="payroll-stat">
          <span>Paid Payroll (USD)</span>
          <h2>{formatMoney(usdPaid, "USD")}</h2>
          <p>Completed salary payments</p>
        </article>
        <article className="payroll-stat">
          <span>Paid Payroll (INR)</span>
          <h2>{formatMoney(inrPaid, "INR")}</h2>
          <p>Completed salary payments</p>
        </article>
        <article className="payroll-stat">
          <span>Pending Payroll</span>
          <h2>{formatMoney(usdPending, "USD")}</h2>
          <p>{formatMoney(inrPending, "INR")} pending in INR</p>
        </article>
      </section>

      <section className="payroll-panel">
        <div className="payroll-panel-heading">
          <div>
            <h2>Payroll Records</h2>
            <p>Review and manage employee salary records.</p>
          </div>
          <div className="payroll-filters">
            <input
              type="search"
              placeholder="Search employee..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <input
              type="month"
              value={monthFilter}
              onChange={(event) => setMonthFilter(event.target.value)}
            />
            <select
              value={currencyFilter}
              onChange={(event) => setCurrencyFilter(event.target.value)}
            >
              <option value="All">All currencies</option>
              <option value="USD">USD</option>
              <option value="INR">INR</option>
            </select>
          </div>
        </div>

        <div className="payroll-table-wrap">
          <table className="payroll-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Month</th>
                <th>Basic Salary</th>
                <th>Bonus</th>
                <th>Deductions</th>
                <th>Net Salary</th>
                <th>Currency</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan="9" className="payroll-empty">
                    No payroll records found for these filters.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((record) => (
                  <tr key={record.id}>
                    <td>
                      <strong>{record.employeeName}</strong>
                      <small>{record.salaryType}</small>
                    </td>
                    <td>{record.month}</td>
                    <td>{formatMoney(record.basicSalary, record.currency)}</td>
                    <td>{formatMoney(record.bonus, record.currency)}</td>
                    <td>{formatMoney(record.deductions, record.currency)}</td>
                    <td>
                      <strong>
                        {formatMoney(record.netSalary, record.currency)}
                      </strong>
                    </td>
                    <td>{record.currency}</td>
                    <td>
                      <span
                        className={`payroll-status status-${record.status.toLowerCase()}`}
                      >
                        {record.status}
                      </span>
                    </td>
                    <td>
                      <div className="payroll-actions">
                        <button onClick={() => editRecord(record)}>Edit</button>
                        <button onClick={() => deleteRecord(record.id)}>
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
      </section>

      {showForm && (
        <div className="payroll-modal-backdrop">
          <form className="payroll-modal" onSubmit={handleSubmit}>
            <div className="payroll-modal-heading">
              <div>
                <h2>{editingId ? "Edit Payroll" : "Add Payroll"}</h2>
                <p>Enter employee salary and payment details.</p>
              </div>
              <button type="button" onClick={() => setShowForm(false)}>
                ×
              </button>
            </div>

            <div className="payroll-form-grid">
              <label>
                Employee
                <select
                  value={form.employeeId}
                  onChange={(event) => handleEmployeeChange(event.target.value)}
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
                Employee Name
                <input
                  value={form.employeeName}
                  onChange={(event) =>
                    setForm({ ...form, employeeName: event.target.value })
                  }
                  placeholder="Enter employee name"
                  required
                />
              </label>

              <label>
                Payroll Month
                <input
                  type="month"
                  value={form.month}
                  onChange={(event) =>
                    setForm({ ...form, month: event.target.value })
                  }
                  required
                />
              </label>

              <label>
                Salary Type
                <select
                  value={form.salaryType}
                  onChange={(event) =>
                    setForm({ ...form, salaryType: event.target.value })
                  }
                >
                  <option>Monthly</option>
                  <option>Hourly</option>
                  <option>Contract</option>
                </select>
              </label>

              <label>
                Basic Salary
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.basicSalary}
                  onChange={(event) =>
                    setForm({ ...form, basicSalary: event.target.value })
                  }
                  required
                />
              </label>

              <label>
                Bonus / Allowance
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.bonus}
                  onChange={(event) =>
                    setForm({ ...form, bonus: event.target.value })
                  }
                />
              </label>

              <label>
                Deductions
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.deductions}
                  onChange={(event) =>
                    setForm({ ...form, deductions: event.target.value })
                  }
                />
              </label>

              <label>
                Currency
                <select
                  value={form.currency}
                  onChange={(event) =>
                    setForm({ ...form, currency: event.target.value })
                  }
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                </select>
              </label>

              <label>
                Payment Date
                <input
                  type="date"
                  value={form.paymentDate}
                  onChange={(event) =>
                    setForm({ ...form, paymentDate: event.target.value })
                  }
                  required
                />
              </label>

              <label>
                Payment Status
                <select
                  value={form.status}
                  onChange={(event) =>
                    setForm({ ...form, status: event.target.value })
                  }
                >
                  <option>Pending</option>
                  <option>Paid</option>
                  <option>Processing</option>
                </select>
              </label>

              <label className="payroll-full-width">
                Notes
                <textarea
                  rows="3"
                  value={form.notes}
                  onChange={(event) =>
                    setForm({ ...form, notes: event.target.value })
                  }
                  placeholder="Optional payroll notes"
                />
              </label>
            </div>

            <div className="payroll-total-preview">
              <span>Net Salary</span>
              <strong>{formatMoney(totalSalary, form.currency)}</strong>
            </div>

            <div className="payroll-modal-actions">
              <button type="button" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button type="submit" className="payroll-primary">
                {editingId ? "Save Changes" : "Save Payroll"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default Payroll;
