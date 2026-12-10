import { useEffect, useMemo, useState } from "react";
import "./Payments.css";

const STORAGE_KEY = "virtualeases_payments";

const initialPayments = [
  {
    id: 1,
    transactionId: "PAY-2026-001",
    client: "Global Solutions",
    invoiceNumber: "VE-2026-001",
    date: "2026-12-02",
    amount: 200,
    currency: "USD",
    method: "Bank Transfer",
    status: "Completed",
    reference: "TRX10001",
    notes: "",
  },
  {
    id: 2,
    transactionId: "PAY-2026-002",
    client: "Digital India Pvt Ltd",
    invoiceNumber: "VE-2026-002",
    date: "2026-12-03",
    amount: 11800,
    currency: "INR",
    method: "UPI",
    status: "Pending",
    reference: "UPI10002",
    notes: "",
  },
];

const emptyForm = {
  client: "",
  invoiceNumber: "",
  date: new Date().toISOString().slice(0, 10),
  amount: "",
  currency: "USD",
  method: "Bank Transfer",
  status: "Pending",
  reference: "",
  notes: "",
};

function Payments() {
  const [payments, setPayments] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : initialPayments;
    } catch {
      return initialPayments;
    }
  });

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payments));
  }, [payments]);

  const formatMoney = (amount, currency) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits: 2,
    }).format(Number(amount || 0));

  const filteredPayments = useMemo(() => {
    return payments.filter((payment) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        payment.transactionId.toLowerCase().includes(searchText) ||
        payment.client.toLowerCase().includes(searchText) ||
        payment.invoiceNumber.toLowerCase().includes(searchText) ||
        payment.reference.toLowerCase().includes(searchText);

      const matchesStatus =
        filterStatus === "All" || payment.status === filterStatus;

      return matchesSearch && matchesStatus;
    });
  }, [payments, search, filterStatus]);

  const completedPayments = payments.filter(
    (payment) => payment.status === "Completed",
  );

  const pendingPayments = payments.filter(
    (payment) => payment.status === "Pending",
  );

  const failedPayments = payments.filter(
    (payment) => payment.status === "Failed",
  );

  const completedCount = completedPayments.length;
  const pendingCount = pendingPayments.length;
  const failedCount = failedPayments.length;

  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEditForm = (payment) => {
    setEditingId(payment.id);
    setForm({ ...payment });
    setShowForm(true);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!form.client.trim() || !form.amount || Number(form.amount) <= 0) {
      alert("Please enter a client name and a valid payment amount.");
      return;
    }

    const paymentData = {
      ...form,
      amount: Number(form.amount),
    };

    if (editingId !== null) {
      setPayments((previous) =>
        previous.map((payment) =>
          payment.id === editingId ? { ...payment, ...paymentData } : payment,
        ),
      );
    } else {
      const nextNumber = String(Date.now()).slice(-6);

      setPayments((previous) => [
        {
          ...paymentData,
          id: Date.now(),
          transactionId: `PAY-${new Date().getFullYear()}-${nextNumber}`,
        },
        ...previous,
      ]);
    }

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const deletePayment = (id) => {
    if (window.confirm("Are you sure you want to delete this payment?")) {
      setPayments((previous) =>
        previous.filter((payment) => payment.id !== id),
      );
    }
  };

  const updateStatus = (id, status) => {
    setPayments((previous) =>
      previous.map((payment) =>
        payment.id === id ? { ...payment, status } : payment,
      ),
    );
  };

  const exportCSV = () => {
    const headers = [
      "Transaction ID",
      "Client",
      "Invoice Number",
      "Date",
      "Amount",
      "Currency",
      "Payment Method",
      "Status",
      "Reference",
    ];

    const rows = filteredPayments.map((payment) => [
      payment.transactionId,
      payment.client,
      payment.invoiceNumber,
      payment.date,
      payment.amount,
      payment.currency,
      payment.method,
      payment.status,
      payment.reference,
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
    link.download = "virtualeases-payments.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="payments-page">
      <div className="payments-header">
        <div>
          <span className="payments-eyebrow">FINANCE MANAGEMENT</span>
          <h1>Payments</h1>
          <p>Track and manage all your client transactions.</p>
        </div>

        <div className="payments-header-actions">
          <button className="payment-export-btn" onClick={exportCSV}>
            Export CSV
          </button>
          <button className="payment-add-btn" onClick={openAddForm}>
            + Record Payment
          </button>
        </div>
      </div>

      <div className="payment-stats">
        <div className="payment-stat-card">
          <span>Total Transactions</span>
          <h2>{payments.length}</h2>
          <small>All recorded payments</small>
        </div>

        <div className="payment-stat-card">
          <span>Completed</span>
          <h2>{completedCount}</h2>
          <small>
            {formatMoney(
              completedPayments.reduce((sum, item) => sum + item.amount, 0),
              "USD",
            )}{" "}
            in USD-equivalent display
          </small>
        </div>

        <div className="payment-stat-card">
          <span>Pending</span>
          <h2>{pendingCount}</h2>
          <small>Awaiting confirmation</small>
        </div>

        <div className="payment-stat-card">
          <span>Failed</span>
          <h2>{failedCount}</h2>
          <small>Unsuccessful transactions</small>
        </div>
      </div>

      <div className="payments-toolbar">
        <input
          type="text"
          placeholder="Search transaction, client or invoice..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={filterStatus}
          onChange={(event) => setFilterStatus(event.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Completed">Completed</option>
          <option value="Pending">Pending</option>
          <option value="Failed">Failed</option>
          <option value="Refunded">Refunded</option>
        </select>
      </div>

      <div className="payments-table-wrapper">
        <table className="payments-table">
          <thead>
            <tr>
              <th>Transaction</th>
              <th>Client</th>
              <th>Invoice</th>
              <th>Date</th>
              <th>Amount</th>
              <th>Method</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredPayments.length === 0 ? (
              <tr>
                <td colSpan="8" className="payment-empty">
                  No payments found.
                </td>
              </tr>
            ) : (
              filteredPayments.map((payment) => (
                <tr key={payment.id}>
                  <td>
                    <strong>{payment.transactionId}</strong>
                    <small>{payment.reference}</small>
                  </td>
                  <td>{payment.client}</td>
                  <td>{payment.invoiceNumber || "—"}</td>
                  <td>{payment.date}</td>
                  <td>
                    <strong>
                      {formatMoney(payment.amount, payment.currency)}
                    </strong>
                  </td>
                  <td>{payment.method}</td>
                  <td>
                    <select
                      className={`payment-status-select ${payment.status.toLowerCase()}`}
                      value={payment.status}
                      onChange={(event) =>
                        updateStatus(payment.id, event.target.value)
                      }
                    >
                      <option value="Completed">Completed</option>
                      <option value="Pending">Pending</option>
                      <option value="Failed">Failed</option>
                      <option value="Refunded">Refunded</option>
                    </select>
                  </td>
                  <td>
                    <div className="payment-actions">
                      <button onClick={() => openEditForm(payment)}>
                        Edit
                      </button>
                      <button
                        className="payment-delete-btn"
                        onClick={() => deletePayment(payment.id)}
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
          className="payment-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowForm(false);
            }
          }}
        >
          <div className="payment-modal">
            <div className="payment-modal-header">
              <div>
                <h2>{editingId ? "Edit Payment" : "Record Payment"}</h2>
                <p>Enter the transaction details below.</p>
              </div>
              <button
                type="button"
                className="payment-close-btn"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="payment-form-grid">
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
                  Invoice Number
                  <input
                    name="invoiceNumber"
                    value={form.invoiceNumber}
                    onChange={handleChange}
                    placeholder="e.g. VE-2026-001"
                  />
                </label>

                <label>
                  Payment Date
                  <input
                    type="date"
                    name="date"
                    value={form.date}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label>
                  Amount *
                  <input
                    type="number"
                    name="amount"
                    min="0.01"
                    step="0.01"
                    value={form.amount}
                    onChange={handleChange}
                    placeholder="Enter amount"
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
                  Payment Method
                  <select
                    name="method"
                    value={form.method}
                    onChange={handleChange}
                  >
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="PayPal">PayPal</option>
                    <option value="Stripe">Stripe</option>
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash</option>
                    <option value="Other">Other</option>
                  </select>
                </label>

                <label>
                  Payment Status
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Completed">Completed</option>
                    <option value="Failed">Failed</option>
                    <option value="Refunded">Refunded</option>
                  </select>
                </label>

                <label>
                  Transaction Reference
                  <input
                    name="reference"
                    value={form.reference}
                    onChange={handleChange}
                    placeholder="Enter transaction reference"
                  />
                </label>
              </div>

              <label className="payment-notes-label">
                Notes
                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  placeholder="Additional payment details..."
                  rows="3"
                />
              </label>

              <div className="payment-form-actions">
                <button
                  type="button"
                  className="payment-cancel-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="payment-save-btn">
                  {editingId ? "Save Changes" : "Record Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Payments;
