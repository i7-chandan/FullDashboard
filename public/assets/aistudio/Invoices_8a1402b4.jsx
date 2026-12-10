import { useEffect, useMemo, useState } from "react";
import "./Invoices.css";

const STORAGE_KEY = "virtualeases_invoices";

const initialInvoices = [
  {
    id: 1,
    invoiceNumber: "VE-2026-001",
    client: "Global Solutions",
    email: "billing@globalsolutions.com",
    date: "2026-12-01",
    dueDate: "2026-12-10",
    currency: "USD",
    service: "Virtual Assistant Support",
    quantity: 40,
    rate: 5,
    tax: 0,
    status: "Pending",
    notes: "",
  },
  {
    id: 2,
    invoiceNumber: "VE-2026-002",
    client: "Digital India Pvt Ltd",
    email: "accounts@digitalindia.com",
    date: "2026-12-02",
    dueDate: "2026-12-15",
    currency: "INR",
    service: "Data Entry Services",
    quantity: 20,
    rate: 500,
    tax: 18,
    status: "Paid",
    notes: "",
  },
];

const emptyForm = {
  client: "",
  email: "",
  date: new Date().toISOString().slice(0, 10),
  dueDate: "",
  currency: "USD",
  service: "",
  quantity: 1,
  rate: 0,
  tax: 0,
  status: "Draft",
  notes: "",
};

function Invoices() {
  const [invoices, setInvoices] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : initialInvoices;
    } catch {
      return initialInvoices;
    }
  });

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(invoices));
  }, [invoices]);

  const getTotal = (invoice) => {
    const subtotal = Number(invoice.quantity || 0) * Number(invoice.rate || 0);
    return subtotal + subtotal * (Number(invoice.tax || 0) / 100);
  };

  const formatMoney = (amount, currency) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits: 2,
    }).format(amount || 0);

  const filteredInvoices = useMemo(() => {
    return invoices.filter((invoice) => {
      const matchesSearch =
        invoice.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
        invoice.client.toLowerCase().includes(search.toLowerCase()) ||
        invoice.service.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        filterStatus === "All" || invoice.status === filterStatus;

      return matchesSearch && matchesStatus;
    });
  }, [invoices, search, filterStatus]);

  const totalAmount = invoices.reduce(
    (sum, invoice) => sum + getTotal(invoice),
    0,
  );

  const paidAmount = invoices
    .filter((invoice) => invoice.status === "Paid")
    .reduce((sum, invoice) => sum + getTotal(invoice), 0);

  const pendingAmount = invoices
    .filter((invoice) => invoice.status === "Pending")
    .reduce((sum, invoice) => sum + getTotal(invoice), 0);

  const overdueCount = invoices.filter(
    (invoice) =>
      invoice.status !== "Paid" &&
      invoice.status !== "Draft" &&
      invoice.dueDate < new Date().toISOString().slice(0, 10),
  ).length;

  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEditForm = (invoice) => {
    setEditingId(invoice.id);
    setForm({ ...invoice });
    setShowForm(true);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!form.client.trim() || !form.service.trim() || !form.dueDate) {
      alert("Please complete the client, service and due date fields.");
      return;
    }

    const invoiceData = {
      ...form,
      quantity: Number(form.quantity),
      rate: Number(form.rate),
      tax: Number(form.tax),
    };

    if (editingId !== null) {
      setInvoices((previous) =>
        previous.map((invoice) =>
          invoice.id === editingId ? { ...invoice, ...invoiceData } : invoice,
        ),
      );
    } else {
      const nextNumber = String(Date.now()).slice(-6);
      setInvoices((previous) => [
        {
          ...invoiceData,
          id: Date.now(),
          invoiceNumber: `VE-${new Date().getFullYear()}-${nextNumber}`,
        },
        ...previous,
      ]);
    }

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const deleteInvoice = (id) => {
    if (window.confirm("Are you sure you want to delete this invoice?")) {
      setInvoices((previous) =>
        previous.filter((invoice) => invoice.id !== id),
      );
    }
  };

  const updateStatus = (id, status) => {
    setInvoices((previous) =>
      previous.map((invoice) =>
        invoice.id === id ? { ...invoice, status } : invoice,
      ),
    );
  };

  const exportCSV = () => {
    const headers = [
      "Invoice Number",
      "Client",
      "Email",
      "Invoice Date",
      "Due Date",
      "Currency",
      "Service",
      "Quantity",
      "Rate",
      "Tax %",
      "Total",
      "Status",
    ];

    const rows = filteredInvoices.map((invoice) => [
      invoice.invoiceNumber,
      invoice.client,
      invoice.email,
      invoice.date,
      invoice.dueDate,
      invoice.currency,
      invoice.service,
      invoice.quantity,
      invoice.rate,
      invoice.tax,
      getTotal(invoice).toFixed(2),
      invoice.status,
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
    link.download = "virtualeases-invoices.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="invoices-page">
      <div className="invoices-header">
        <div>
          <span className="invoices-eyebrow">FINANCE MANAGEMENT</span>
          <h1>Invoices</h1>
          <p>Create, manage and track your client invoices.</p>
        </div>

        <div className="invoices-header-actions">
          <button className="invoice-export-btn" onClick={exportCSV}>
            Export CSV
          </button>
          <button className="invoice-add-btn" onClick={openAddForm}>
            + Create Invoice
          </button>
        </div>
      </div>

      <div className="invoice-stats">
        <div className="invoice-stat-card">
          <span>Total Invoiced</span>
          <h2>{formatMoney(totalAmount, "USD")}</h2>
          <small>{invoices.length} invoices</small>
        </div>
        <div className="invoice-stat-card">
          <span>Paid Amount</span>
          <h2>{formatMoney(paidAmount, "USD")}</h2>
          <small>Successfully paid</small>
        </div>
        <div className="invoice-stat-card">
          <span>Pending Amount</span>
          <h2>{formatMoney(pendingAmount, "USD")}</h2>
          <small>Awaiting payment</small>
        </div>
        <div className="invoice-stat-card">
          <span>Overdue Invoices</span>
          <h2>{overdueCount}</h2>
          <small>Past due date</small>
        </div>
      </div>

      <div className="invoices-toolbar">
        <input
          type="text"
          placeholder="Search invoice, client or service..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={filterStatus}
          onChange={(event) => setFilterStatus(event.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Draft">Draft</option>
          <option value="Pending">Pending</option>
          <option value="Paid">Paid</option>
          <option value="Overdue">Overdue</option>
        </select>
      </div>

      <div className="invoices-table-wrapper">
        <table className="invoices-table">
          <thead>
            <tr>
              <th>Invoice</th>
              <th>Client</th>
              <th>Service</th>
              <th>Invoice Date</th>
              <th>Due Date</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredInvoices.length === 0 ? (
              <tr>
                <td colSpan="8" className="invoice-empty">
                  No invoices found.
                </td>
              </tr>
            ) : (
              filteredInvoices.map((invoice) => (
                <tr key={invoice.id}>
                  <td>
                    <strong>{invoice.invoiceNumber}</strong>
                  </td>
                  <td>
                    <strong>{invoice.client}</strong>
                    <small>{invoice.email}</small>
                  </td>
                  <td>{invoice.service}</td>
                  <td>{invoice.date}</td>
                  <td>{invoice.dueDate}</td>
                  <td>
                    <strong>
                      {formatMoney(getTotal(invoice), invoice.currency)}
                    </strong>
                  </td>
                  <td>
                    <select
                      className={`invoice-status-select ${invoice.status.toLowerCase()}`}
                      value={invoice.status}
                      onChange={(event) =>
                        updateStatus(invoice.id, event.target.value)
                      }
                    >
                      <option value="Draft">Draft</option>
                      <option value="Pending">Pending</option>
                      <option value="Paid">Paid</option>
                      <option value="Overdue">Overdue</option>
                    </select>
                  </td>
                  <td>
                    <div className="invoice-actions">
                      <button onClick={() => openEditForm(invoice)}>
                        Edit
                      </button>
                      <button
                        className="invoice-delete-btn"
                        onClick={() => deleteInvoice(invoice.id)}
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

      {showForm && (
        <div
          className="invoice-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowForm(false);
          }}
        >
          <div className="invoice-modal">
            <div className="invoice-modal-header">
              <div>
                <h2>{editingId ? "Edit Invoice" : "Create Invoice"}</h2>
                <p>Enter billing and service details.</p>
              </div>
              <button
                type="button"
                className="invoice-close-btn"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="invoice-form-grid">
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
                  Client Email
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="client@example.com"
                  />
                </label>

                <label>
                  Invoice Date
                  <input
                    type="date"
                    name="date"
                    value={form.date}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label>
                  Due Date *
                  <input
                    type="date"
                    name="dueDate"
                    value={form.dueDate}
                    onChange={handleChange}
                    min={form.date}
                    required
                  />
                </label>

                <label>
                  Currency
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
                  Service *
                  <input
                    name="service"
                    value={form.service}
                    onChange={handleChange}
                    placeholder="e.g. Data Entry"
                    required
                  />
                </label>

                <label>
                  Quantity / Hours
                  <input
                    type="number"
                    name="quantity"
                    min="1"
                    value={form.quantity}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label>
                  Rate per Unit
                  <input
                    type="number"
                    name="rate"
                    min="0"
                    step="0.01"
                    value={form.rate}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label>
                  Tax (%)
                  <input
                    type="number"
                    name="tax"
                    min="0"
                    max="100"
                    value={form.tax}
                    onChange={handleChange}
                  />
                </label>

                <label>
                  Status
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    <option value="Draft">Draft</option>
                    <option value="Pending">Pending</option>
                    <option value="Paid">Paid</option>
                    <option value="Overdue">Overdue</option>
                  </select>
                </label>
              </div>

              <label className="invoice-notes-label">
                Notes
                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  placeholder="Additional invoice details..."
                  rows="3"
                />
              </label>

              <div className="invoice-total-preview">
                <span>Invoice Total</span>
                <strong>
                  {formatMoney(
                    Number(form.quantity || 0) *
                      Number(form.rate || 0) *
                      (1 + Number(form.tax || 0) / 100),
                    form.currency,
                  )}
                </strong>
              </div>

              <div className="invoice-form-actions">
                <button
                  type="button"
                  className="invoice-cancel-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="invoice-save-btn">
                  {editingId ? "Save Changes" : "Create Invoice"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Invoices;
