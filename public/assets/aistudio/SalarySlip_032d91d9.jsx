import { useEffect, useState } from "react";
import "./SalarySlip.css";

const STORAGE_KEY = "virtualeases_salary_slips";

const readSlips = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
};

const emptyForm = {
  employeeId: "",
  employeeName: "",
  designation: "",
  department: "",
  month: new Date().toISOString().slice(0, 7),
  workingDays: 30,
  paidDays: 30,
  basicSalary: "",
  hra: "",
  allowances: "",
  bonus: "",
  deductions: "",
  tax: "",
  paymentDate: new Date().toISOString().slice(0, 10),
  currency: "INR",
  notes: "",
};

function SalarySlip() {
  const [slips, setSlips] = useState(readSlips);
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [filterMonth, setFilterMonth] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [viewSlip, setViewSlip] = useState(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("virtualeases_employees") || "[]",
      );
      setEmployees(Array.isArray(saved) ? saved : []);
    } catch {
      setEmployees([]);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(slips));
  }, [slips]);

  const number = (value) => Number(value) || 0;

  const grossSalary =
    number(form.basicSalary) +
    number(form.hra) +
    number(form.allowances) +
    number(form.bonus);

  const totalDeductions = number(form.deductions) + number(form.tax);

  const netSalary = Math.max(0, grossSalary - totalDeductions);

  const formatMoney = (amount, currency = "INR") =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(number(amount));

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const selectEmployee = (event) => {
    const employeeId = event.target.value;
    const employee = employees.find((item) => String(item.id) === employeeId);

    setForm((previous) => ({
      ...previous,
      employeeId,
      employeeName: employee?.name || employee?.fullName || "",
      designation: employee?.designation || employee?.role || "",
      department: employee?.department || "",
      basicSalary: employee?.salary || employee?.monthlySalary || "",
      currency: employee?.currency || "INR",
    }));
  };

  const resetForm = () => {
    setForm({ ...emptyForm });
    setEditingId(null);
    setShowForm(false);
  };

  const saveSlip = (event) => {
    event.preventDefault();

    if (!form.employeeName.trim() || !form.month || !form.basicSalary) {
      alert("Please enter employee name, salary month and basic salary.");
      return;
    }

    const slip = {
      ...form,
      id: editingId || Date.now(),
      grossSalary,
      totalDeductions,
      netSalary,
      createdAt: editingId
        ? slips.find((item) => item.id === editingId)?.createdAt
        : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (editingId) {
      setSlips((previous) =>
        previous.map((item) => (item.id === editingId ? slip : item)),
      );
    } else {
      setSlips((previous) => [slip, ...previous]);
    }

    resetForm();
  };

  const editSlip = (slip) => {
    setForm({
      ...emptyForm,
      ...slip,
    });
    setEditingId(slip.id);
    setShowForm(true);
    setViewSlip(null);
  };

  const deleteSlip = (id) => {
    if (window.confirm("Are you sure you want to delete this salary slip?")) {
      setSlips((previous) => previous.filter((item) => item.id !== id));
      if (viewSlip?.id === id) setViewSlip(null);
    }
  };

  const printSlip = (slip) => {
    const popup = window.open("", "_blank");

    if (!popup) {
      alert("Please allow pop-ups to print the salary slip.");
      return;
    }

    const money = (value) => formatMoney(value, slip.currency);

    popup.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Salary Slip - ${slip.employeeName}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 35px; color: #222; }
          .header { text-align: center; border-bottom: 2px solid #243b63; padding-bottom: 18px; }
          h1 { color: #243b63; margin-bottom: 5px; }
          .details { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 25px 0; }
          .details p { margin: 4px 0; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
          th { background: #f1f4f9; }
          .net { margin-top: 25px; padding: 18px; background: #eef5ff; font-size: 21px; font-weight: bold; }
          .footer { margin-top: 60px; display: flex; justify-content: space-between; }
          @media print { button { display: none; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>VirtualEases</h1>
          <p>Salary Slip / Payslip</p>
          <strong>Salary Month: ${slip.month}</strong>
        </div>
        <div class="details">
          <div>
            <p><b>Employee:</b> ${slip.employeeName}</p>
            <p><b>Employee ID:</b> ${slip.employeeId || "-"}</p>
            <p><b>Designation:</b> ${slip.designation || "-"}</p>
            <p><b>Department:</b> ${slip.department || "-"}</p>
          </div>
          <div>
            <p><b>Working Days:</b> ${slip.workingDays}</p>
            <p><b>Paid Days:</b> ${slip.paidDays}</p>
            <p><b>Payment Date:</b> ${slip.paymentDate}</p>
          </div>
        </div>
        <table>
          <tr><th>Earnings</th><th>Amount</th></tr>
          <tr><td>Basic Salary</td><td>${money(slip.basicSalary)}</td></tr>
          <tr><td>HRA</td><td>${money(slip.hra)}</td></tr>
          <tr><td>Other Allowances</td><td>${money(slip.allowances)}</td></tr>
          <tr><td>Bonus</td><td>${money(slip.bonus)}</td></tr>
          <tr><th>Total Earnings</th><th>${money(slip.grossSalary)}</th></tr>
        </table>
        <table>
          <tr><th>Deductions</th><th>Amount</th></tr>
          <tr><td>Other Deductions</td><td>${money(slip.deductions)}</td></tr>
          <tr><td>Tax</td><td>${money(slip.tax)}</td></tr>
          <tr><th>Total Deductions</th><th>${money(slip.totalDeductions)}</th></tr>
        </table>
        <div class="net">Net Salary: ${money(slip.netSalary)}</div>
        <p><b>Notes:</b> ${slip.notes || "-"}</p>
        <div class="footer">
          <span>Employee Signature</span>
          <span>Authorized Signature</span>
        </div>
        <script>window.onload = () => window.print();<\/script>
      </body>
      </html>
    `);

    popup.document.close();
  };

  const filteredSlips = slips.filter((slip) => {
    const term = search.toLowerCase();

    const matchesSearch =
      (slip.employeeName || "").toLowerCase().includes(term) ||
      (slip.designation || "").toLowerCase().includes(term);

    const matchesMonth = !filterMonth || slip.month === filterMonth;

    return matchesSearch && matchesMonth;
  });

  const totalPayroll = slips.reduce(
    (total, slip) => total + number(slip.netSalary),
    0,
  );

  const currentMonthSlips = slips.filter(
    (slip) => slip.month === new Date().toISOString().slice(0, 7),
  );

  const exportCSV = () => {
    const headers = [
      "Employee",
      "Employee ID",
      "Month",
      "Currency",
      "Gross Salary",
      "Deductions",
      "Net Salary",
      "Payment Date",
    ];

    const rows = filteredSlips.map((slip) => [
      slip.employeeName,
      slip.employeeId,
      slip.month,
      slip.currency,
      slip.grossSalary,
      slip.totalDeductions,
      slip.netSalary,
      slip.paymentDate,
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
    link.download = "virtualeases_salary_slips.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="salary-page">
      <header className="salary-header">
        <div>
          <span className="salary-eyebrow">HUMAN RESOURCES / PAYROLL</span>
          <h1>Salary Slip Generator</h1>
          <p>Create, manage and print employee salary slips.</p>
        </div>
        <button
          className="salary-primary-btn"
          onClick={() => {
            setForm({ ...emptyForm });
            setEditingId(null);
            setShowForm(true);
          }}
        >
          + Generate Salary Slip
        </button>
      </header>

      <section className="salary-stats">
        <article className="salary-stat">
          <span>Total Salary Slips</span>
          <strong>{slips.length}</strong>
        </article>
        <article className="salary-stat">
          <span>This Month</span>
          <strong>{currentMonthSlips.length}</strong>
        </article>
        <article className="salary-stat">
          <span>Total Payroll</span>
          <strong>{formatMoney(totalPayroll)}</strong>
        </article>
        <article className="salary-stat">
          <span>Employees</span>
          <strong>{employees.length}</strong>
        </article>
      </section>

      {showForm && (
        <section className="salary-panel">
          <div className="salary-panel-heading">
            <div>
              <h2>{editingId ? "Edit Salary Slip" : "Generate Salary Slip"}</h2>
              <p>Enter employee and monthly salary information.</p>
            </div>
            <button
              className="salary-close-btn"
              type="button"
              onClick={resetForm}
            >
              ✕
            </button>
          </div>

          <form onSubmit={saveSlip}>
            <h3>Employee Information</h3>
            <div className="salary-form-grid">
              <label>
                Select Employee
                <select value={form.employeeId} onChange={selectEmployee}>
                  <option value="">Select employee (optional)</option>
                  {employees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.name || employee.fullName || "Employee"}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Employee Name *
                <input
                  name="employeeName"
                  value={form.employeeName}
                  onChange={updateField}
                  required
                />
              </label>
              <label>
                Employee ID
                <input
                  name="employeeId"
                  value={form.employeeId}
                  onChange={updateField}
                />
              </label>
              <label>
                Designation
                <input
                  name="designation"
                  value={form.designation}
                  onChange={updateField}
                />
              </label>
              <label>
                Department
                <input
                  name="department"
                  value={form.department}
                  onChange={updateField}
                />
              </label>
              <label>
                Salary Month *
                <input
                  type="month"
                  name="month"
                  value={form.month}
                  onChange={updateField}
                  required
                />
              </label>
              <label>
                Currency
                <select
                  name="currency"
                  value={form.currency}
                  onChange={updateField}
                >
                  <option value="INR">INR - Indian Rupee</option>
                  <option value="USD">USD - US Dollar</option>
                </select>
              </label>
              <label>
                Payment Date
                <input
                  type="date"
                  name="paymentDate"
                  value={form.paymentDate}
                  onChange={updateField}
                />
              </label>
              <label>
                Working Days
                <input
                  type="number"
                  min="0"
                  name="workingDays"
                  value={form.workingDays}
                  onChange={updateField}
                />
              </label>
              <label>
                Paid Days
                <input
                  type="number"
                  min="0"
                  name="paidDays"
                  value={form.paidDays}
                  onChange={updateField}
                />
              </label>
            </div>

            <h3>Earnings</h3>
            <div className="salary-form-grid">
              <label>
                Basic Salary *
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  name="basicSalary"
                  value={form.basicSalary}
                  onChange={updateField}
                  required
                />
              </label>
              <label>
                House Rent Allowance (HRA)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  name="hra"
                  value={form.hra}
                  onChange={updateField}
                />
              </label>
              <label>
                Other Allowances
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  name="allowances"
                  value={form.allowances}
                  onChange={updateField}
                />
              </label>
              <label>
                Bonus / Incentives
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  name="bonus"
                  value={form.bonus}
                  onChange={updateField}
                />
              </label>
            </div>

            <h3>Deductions</h3>
            <div className="salary-form-grid">
              <label>
                Other Deductions
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  name="deductions"
                  value={form.deductions}
                  onChange={updateField}
                />
              </label>
              <label>
                Tax
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  name="tax"
                  value={form.tax}
                  onChange={updateField}
                />
              </label>
              <label className="salary-full-field">
                Notes
                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={updateField}
                  rows="3"
                />
              </label>
            </div>

            <div className="salary-calculation">
              <div>
                <span>Gross Earnings</span>
                <strong>{formatMoney(grossSalary, form.currency)}</strong>
              </div>
              <div>
                <span>Total Deductions</span>
                <strong>{formatMoney(totalDeductions, form.currency)}</strong>
              </div>
              <div className="salary-net">
                <span>Net Salary</span>
                <strong>{formatMoney(netSalary, form.currency)}</strong>
              </div>
            </div>

            <div className="salary-form-actions">
              <button
                type="button"
                className="salary-secondary-btn"
                onClick={resetForm}
              >
                Cancel
              </button>
              <button type="submit" className="salary-primary-btn">
                {editingId ? "Update Salary Slip" : "Save Salary Slip"}
              </button>
            </div>
          </form>
        </section>
      )}

      {viewSlip && (
        <section className="salary-panel salary-preview">
          <div className="salary-panel-heading">
            <div>
              <h2>Salary Slip Details</h2>
              <p>
                {viewSlip.employeeName} · {viewSlip.month}
              </p>
            </div>
            <button
              className="salary-close-btn"
              onClick={() => setViewSlip(null)}
            >
              ✕
            </button>
          </div>
          <div className="salary-preview-grid">
            <p>
              <span>Employee ID</span>
              <strong>{viewSlip.employeeId || "-"}</strong>
            </p>
            <p>
              <span>Designation</span>
              <strong>{viewSlip.designation || "-"}</strong>
            </p>
            <p>
              <span>Department</span>
              <strong>{viewSlip.department || "-"}</strong>
            </p>
            <p>
              <span>Payment Date</span>
              <strong>{viewSlip.paymentDate || "-"}</strong>
            </p>
            <p>
              <span>Gross Earnings</span>
              <strong>
                {formatMoney(viewSlip.grossSalary, viewSlip.currency)}
              </strong>
            </p>
            <p>
              <span>Total Deductions</span>
              <strong>
                {formatMoney(viewSlip.totalDeductions, viewSlip.currency)}
              </strong>
            </p>
          </div>
          <div className="salary-preview-net">
            Net Salary: {formatMoney(viewSlip.netSalary, viewSlip.currency)}
          </div>
          <div className="salary-form-actions">
            <button
              className="salary-secondary-btn"
              onClick={() => editSlip(viewSlip)}
            >
              Edit
            </button>
            <button
              className="salary-primary-btn"
              onClick={() => printSlip(viewSlip)}
            >
              Print Salary Slip
            </button>
          </div>
        </section>
      )}

      <section className="salary-panel">
        <div className="salary-panel-heading">
          <div>
            <h2>Salary Slip Records</h2>
            <p>Search, review, edit and export generated slips.</p>
          </div>
          <button className="salary-secondary-btn" onClick={exportCSV}>
            Export CSV
          </button>
        </div>

        <div className="salary-toolbar">
          <input
            type="search"
            placeholder="Search employee or designation..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <input
            type="month"
            value={filterMonth}
            onChange={(event) => setFilterMonth(event.target.value)}
          />
          <button
            className="salary-secondary-btn"
            onClick={() => {
              setSearch("");
              setFilterMonth("");
            }}
          >
            Clear Filters
          </button>
        </div>

        <div className="salary-table-wrap">
          <table className="salary-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Month</th>
                <th>Gross Salary</th>
                <th>Deductions</th>
                <th>Net Salary</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredSlips.length === 0 ? (
                <tr>
                  <td colSpan="6" className="salary-empty">
                    No salary slips found. Generate your first salary slip.
                  </td>
                </tr>
              ) : (
                filteredSlips.map((slip) => (
                  <tr key={slip.id}>
                    <td>
                      <strong>{slip.employeeName}</strong>
                      <small>{slip.designation || "Employee"}</small>
                    </td>
                    <td>{slip.month}</td>
                    <td>{formatMoney(slip.grossSalary, slip.currency)}</td>
                    <td>{formatMoney(slip.totalDeductions, slip.currency)}</td>
                    <td>
                      <strong>
                        {formatMoney(slip.netSalary, slip.currency)}
                      </strong>
                    </td>
                    <td>
                      <div className="salary-actions">
                        <button title="View" onClick={() => setViewSlip(slip)}>
                          View
                        </button>
                        <button title="Edit" onClick={() => editSlip(slip)}>
                          Edit
                        </button>
                        <button title="Print" onClick={() => printSlip(slip)}>
                          Print
                        </button>
                        <button
                          title="Delete"
                          onClick={() => deleteSlip(slip.id)}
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
      </section>
    </div>
  );
}

export default SalarySlip;
