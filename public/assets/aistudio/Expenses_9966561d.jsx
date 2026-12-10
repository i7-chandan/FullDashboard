import { useEffect, useMemo, useState } from "react";
import "./Expenses.css";

const STORAGE_KEY = "virtualeases_expenses";

const initialExpenses = [
  {
    id: 1,
    title: "Software Subscription",
    category: "Software",
    amount: 49,
    currency: "USD",
    date: "2026-12-02",
    method: "Card",
    notes: "Business software subscription",
  },
  {
    id: 2,
    title: "Office Internet",
    category: "Office",
    amount: 1200,
    currency: "INR",
    date: "2026-12-03",
    method: "Bank Transfer",
    notes: "Monthly internet bill",
  },
];

const categories = [
  "Salary",
  "Software",
  "Marketing",
  "Office",
  "Travel",
  "Equipment",
  "Utilities",
  "Other",
];

const emptyForm = {
  title: "",
  category: "Office",
  amount: "",
  currency: "USD",
  date: new Date().toISOString().slice(0, 10),
  method: "Bank Transfer",
  notes: "",
};

function readExpenses() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : initialExpenses;
  } catch {
    return initialExpenses;
  }
}

function formatMoney(amount, currency) {
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
}

export default function Expenses() {
  const [expenses, setExpenses] = useState(readExpenses);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterCurrency, setFilterCurrency] = useState("All");
  const [filterMonth, setFilterMonth] = useState("All");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
  }, [expenses]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter((expense) => {
      const matchesSearch =
        expense.title.toLowerCase().includes(search.toLowerCase()) ||
        expense.category.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        filterCategory === "All" || expense.category === filterCategory;

      const matchesCurrency =
        filterCurrency === "All" || expense.currency === filterCurrency;

      const matchesMonth =
        filterMonth === "All" || expense.date?.slice(0, 7) === filterMonth;

      return (
        matchesSearch && matchesCategory && matchesCurrency && matchesMonth
      );
    });
  }, [expenses, search, filterCategory, filterCurrency, filterMonth]);

  const totalUSD = filteredExpenses
    .filter((item) => item.currency === "USD")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const totalINR = filteredExpenses
    .filter((item) => item.currency === "INR")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const monthOptions = [
    ...new Set(
      expenses.map((expense) => expense.date?.slice(0, 7)).filter(Boolean),
    ),
  ]
    .sort()
    .reverse();

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const amount = Number(form.amount);

    if (
      !form.title.trim() ||
      !form.date ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      alert("Please enter a valid title, date and amount.");
      return;
    }

    const expenseData = {
      ...form,
      title: form.title.trim(),
      amount,
    };

    if (editingId !== null) {
      setExpenses((previous) =>
        previous.map((item) =>
          item.id === editingId ? { ...item, ...expenseData } : item,
        ),
      );
    } else {
      setExpenses((previous) => [
        { ...expenseData, id: Date.now() },
        ...previous,
      ]);
    }

    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (expense) => {
    setForm({
      title: expense.title,
      category: expense.category,
      amount: String(expense.amount),
      currency: expense.currency,
      date: expense.date,
      method: expense.method,
      notes: expense.notes || "",
    });
    setEditingId(expense.id);
    setShowForm(true);
  };

  const handleDelete = (id) => {
    if (window.confirm("Are you sure you want to delete this expense?")) {
      setExpenses((previous) => previous.filter((item) => item.id !== id));
    }
  };

  const exportCSV = () => {
    const headers = [
      "Title",
      "Category",
      "Amount",
      "Currency",
      "Date",
      "Payment Method",
      "Notes",
    ];

    const rows = filteredExpenses.map((item) => [
      item.title,
      item.category,
      item.amount,
      item.currency,
      item.date,
      item.method,
      item.notes || "",
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "virtualeases-expenses.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  };

  return (
    <div className="expenses-page">
      <header className="expenses-header">
        <div>
          <span className="expenses-eyebrow">FINANCIAL MANAGEMENT</span>
          <h1>Expenses</h1>
          <p>Manage and monitor your business expenses.</p>
        </div>

        <div className="expenses-header-actions">
          <button className="expense-export-btn" onClick={exportCSV}>
            Export CSV
          </button>
          <button
            className="expense-add-btn"
            onClick={() => {
              setForm(emptyForm);
              setEditingId(null);
              setShowForm(true);
            }}
          >
            + Add Expense
          </button>
        </div>
      </header>

      <section className="expense-summary-grid">
        <article className="expense-summary-card">
          <span>Total Expenses · USD</span>
          <strong>{formatMoney(totalUSD, "USD")}</strong>
          <small>
            {filterCurrency === "INR"
              ? "No USD records in this filter"
              : "Filtered expense records"}
          </small>
        </article>

        <article className="expense-summary-card">
          <span>Total Expenses · INR</span>
          <strong>{formatMoney(totalINR, "INR")}</strong>
          <small>
            {filterCurrency === "USD"
              ? "No INR records in this filter"
              : "Filtered expense records"}
          </small>
        </article>

        <article className="expense-summary-card">
          <span>Total Records</span>
          <strong>{filteredExpenses.length}</strong>
          <small>Expenses matching your filters</small>
        </article>
      </section>

      {showForm && (
        <section className="expense-form-card">
          <div className="expense-section-heading">
            <h2>{editingId !== null ? "Edit Expense" : "Add New Expense"}</h2>
            <button
              type="button"
              className="expense-close-btn"
              onClick={resetForm}
            >
              ✕
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="expense-form-grid">
              <label>
                Expense Title *
                <input
                  name="title"
                  value={form.title}
                  onChange={updateField}
                  placeholder="e.g. Monthly software subscription"
                  required
                />
              </label>

              <label>
                Category *
                <select
                  name="category"
                  value={form.category}
                  onChange={updateField}
                >
                  {categories.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </label>

              <label>
                Amount *
                <input
                  type="number"
                  name="amount"
                  min="0.01"
                  step="0.01"
                  value={form.amount}
                  onChange={updateField}
                  placeholder="Enter amount"
                  required
                />
              </label>

              <label>
                Currency *
                <select
                  name="currency"
                  value={form.currency}
                  onChange={updateField}
                >
                  <option value="USD">USD - US Dollar</option>
                  <option value="INR">INR - Indian Rupee</option>
                </select>
              </label>

              <label>
                Expense Date *
                <input
                  type="date"
                  name="date"
                  value={form.date}
                  onChange={updateField}
                  required
                />
              </label>

              <label>
                Payment Method
                <select
                  name="method"
                  value={form.method}
                  onChange={updateField}
                >
                  <option>Bank Transfer</option>
                  <option>Card</option>
                  <option>Cash</option>
                  <option>UPI</option>
                  <option>Other</option>
                </select>
              </label>

              <label className="expense-notes-field">
                Notes
                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={updateField}
                  placeholder="Additional details..."
                  rows="3"
                />
              </label>
            </div>

            <div className="expense-form-actions">
              <button
                type="button"
                className="expense-cancel-btn"
                onClick={resetForm}
              >
                Cancel
              </button>
              <button type="submit" className="expense-save-btn">
                {editingId !== null ? "Update Expense" : "Save Expense"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="expenses-list-card">
        <div className="expense-section-heading">
          <div>
            <h2>Expense Records</h2>
            <p>Search, filter, edit and manage expenses.</p>
          </div>
        </div>

        <div className="expense-filters">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search expenses..."
          />

          <select
            value={filterCategory}
            onChange={(event) => setFilterCategory(event.target.value)}
          >
            <option value="All">All Categories</option>
            {categories.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>

          <select
            value={filterCurrency}
            onChange={(event) => setFilterCurrency(event.target.value)}
          >
            <option value="All">All Currencies</option>
            <option value="USD">USD</option>
            <option value="INR">INR</option>
          </select>

          <select
            value={filterMonth}
            onChange={(event) => setFilterMonth(event.target.value)}
          >
            <option value="All">All Months</option>
            {monthOptions.map((month) => (
              <option value={month} key={month}>
                {month}
              </option>
            ))}
          </select>
        </div>

        <div className="expense-table-wrap">
          <table className="expense-table">
            <thead>
              <tr>
                <th>Expense</th>
                <th>Category</th>
                <th>Date</th>
                <th>Payment Method</th>
                <th>Amount</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan="6" className="expense-empty">
                    No expenses found. Add your first expense.
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((expense) => (
                  <tr key={expense.id}>
                    <td>
                      <strong>{expense.title}</strong>
                      {expense.notes && <small>{expense.notes}</small>}
                    </td>
                    <td>{expense.category}</td>
                    <td>{expense.date}</td>
                    <td>{expense.method}</td>
                    <td className="expense-amount">
                      {formatMoney(expense.amount, expense.currency)}
                    </td>
                    <td>
                      <div className="expense-row-actions">
                        <button onClick={() => handleEdit(expense)}>
                          Edit
                        </button>
                        <button onClick={() => handleDelete(expense.id)}>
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
