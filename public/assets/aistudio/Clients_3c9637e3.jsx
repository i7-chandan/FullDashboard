import { useEffect, useMemo, useState } from "react";
import "./Clients.css";

import {
  getClients,
  createClient,
  updateClient,
  deleteClient as deleteClientAPI,
} from "./api";

const STORAGE_KEY = "virtualeases_clients";

const initialClients = [
  {
    id: 1,
    name: "John Smith",
    company: "Global Solutions LLC",
    email: "john@example.com",
    phone: "+1 202 555 0145",
    country: "United States",
    service: "Virtual Assistant",
    assistant: "Unassigned",
    currency: "USD",
    status: "Active",
    createdAt: "2026-11-20",
  },
  {
    id: 2,
    name: "Sarah Williams",
    company: "Bright Marketing",
    email: "sarah@example.com",
    phone: "+44 20 7946 0123",
    country: "United Kingdom",
    service: "Lead Generation",
    assistant: "Unassigned",
    currency: "USD",
    status: "Active",
    createdAt: "2026-11-21",
  },
  {
    id: 3,
    name: "Rahul Sharma",
    company: "Digital India Pvt Ltd",
    email: "rahul@example.com",
    phone: "+91 98765 43210",
    country: "India",
    service: "Data Entry",
    assistant: "Unassigned",
    currency: "INR",
    status: "Inactive",
    createdAt: "2026-11-22",
  },
];

const emptyForm = {
  name: "",
  company: "",
  email: "",
  phone: "",
  country: "India",
  service: "Virtual Assistant",
  assistant: "",
  currency: "INR",
  status: "Active",
};

function readClients() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : initialClients;
  } catch {
    return initialClients;
  }
}

function Clients() {
  const [clients, setClients] = useState(readClients);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");

  useEffect(() => {
    async function loadClients() {
      try {
        const result = await getClients();

        if (!result.success) {
          throw new Error("Could not load database clients");
        }

        let databaseClients = result.clients;

        // Read existing browser records for migration
        const savedData = localStorage.getItem(STORAGE_KEY);
        const localClients = savedData ? JSON.parse(savedData) : [];

        // Transfer missing clients to PostgreSQL
        for (const localClient of localClients) {
          const alreadyExists = databaseClients.some(
            (client) =>
              client.email?.toLowerCase() === localClient.email?.toLowerCase(),
          );

          if (!alreadyExists && localClient.email) {
            const response = await createClient(localClient);

            if (response.success) {
              databaseClients = [...databaseClients, response.client];
            }
          }
        }

        const formattedClients = databaseClients.map((client) => ({
          ...client,
          createdAt: client.created_at ? client.created_at.slice(0, 10) : "",
        }));

        setClients(formattedClients);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(formattedClients));
      } catch (error) {
        setApiError("Unable to load or migrate clients. Check the backend.");
        console.error(error);
      } finally {
        setLoading(false);
      }
    }

    loadClients();
  }, []);

  const filteredClients = useMemo(() => {
    return clients.filter((client) => {
      const searchText = search.toLowerCase();

      const matchesSearch = [
        client.name,
        client.company,
        client.email,
        client.country,
        client.phone,
      ].some((value) => (value || "").toLowerCase().includes(searchText));

      const matchesStatus =
        statusFilter === "All" || client.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [clients, search, statusFilter]);

  const activeCount = clients.filter(
    (client) => client.status === "Active",
  ).length;

  const inactiveCount = clients.filter(
    (client) => client.status === "Inactive",
  ).length;

  function openAddForm() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setShowForm(true);
  }

  function openEditForm(client) {
    setEditingId(client.id);
    setForm({
      ...emptyForm,
      ...client,
    });
    setError("");
    setShowForm(true);
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "country"
        ? { currency: value === "India" ? "INR" : "USD" }
        : {}),
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const cleanEmail = form.email.trim().toLowerCase();

    if (!form.name.trim() || !form.company.trim() || !cleanEmail) {
      setError("Please fill in the client name, company and email.");
      return;
    }

    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!validEmail.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    const duplicate = clients.some(
      (client) =>
        client.email.toLowerCase() === cleanEmail &&
        String(client.id) !== String(editingId),
    );

    if (duplicate) {
      setError("A client with this email address already exists.");
      return;
    }

    const clientData = {
      ...form,
      name: form.name.trim(),
      company: form.company.trim(),
      email: cleanEmail,
      phone: form.phone.trim(),
      assistant: form.assistant.trim() || "Unassigned",
    };

    try {
      if (editingId !== null) {
        const result = await updateClient(editingId, clientData);

        if (!result.success) {
          throw new Error("Client update failed");
        }

        const updatedClient = {
          ...result.client,
          createdAt: result.client.created_at?.slice(0, 10) || "",
        };

        setClients((previous) =>
          previous.map((client) =>
            client.id === editingId ? updatedClient : client,
          ),
        );
      } else {
        const result = await createClient(clientData);

        if (!result.success) {
          throw new Error("Client creation failed");
        }

        const newClient = {
          ...result.client,
          createdAt: result.client.created_at?.slice(0, 10) || "",
        };

        setClients((previous) => [newClient, ...previous]);
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);
    } catch (error) {
      console.error(error);
      setError("Unable to save client. Please check the backend.");
    }
  }

  async function deleteClient(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this client?",
    );

    if (!confirmed) return;

    try {
      await deleteClientAPI(id);

      setClients((previous) => previous.filter((client) => client.id !== id));
    } catch (error) {
      console.error(error);
      setError("Unable to delete client. Please check the backend.");
    }
  }

  function exportClients() {
    const headers = [
      "Name",
      "Company",
      "Email",
      "Phone",
      "Country",
      "Service",
      "Assistant",
      "Currency",
      "Status",
    ];

    const rows = filteredClients.map((client) =>
      [
        client.name,
        client.company,
        client.email,
        client.phone,
        client.country,
        client.service,
        client.assistant,
        client.currency,
        client.status,
      ]
        .map((value) => `"${String(value || "").replace(/"/g, '""')}"`)
        .join(","),
    );

    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "virtualeases-clients.csv";
    link.click();

    URL.revokeObjectURL(url);
  }

  return (
    <div className="clients-page">
      {loading && (
        <p className="client-loading">Loading clients from database...</p>
      )}
      {apiError && <p className="client-form-error">{apiError}</p>}{" "}
      <div className="clients-heading">
        <div>
          <span className="clients-eyebrow">
            CUSTOMER RELATIONSHIP MANAGEMENT
          </span>
          <h1>Client Management</h1>
          <p>Manage your Indian and international business clients.</p>
        </div>

        <button className="client-add-button" onClick={openAddForm}>
          + Add New Client
        </button>
      </div>
      <div className="client-statistics">
        <div className="client-stat-card">
          <span>Total Clients</span>
          <strong>{clients.length}</strong>
          <small>All registered clients</small>
        </div>

        <div className="client-stat-card">
          <span>Active Clients</span>
          <strong>{activeCount}</strong>
          <small>Currently active</small>
        </div>

        <div className="client-stat-card">
          <span>Inactive Clients</span>
          <strong>{inactiveCount}</strong>
          <small>Currently inactive</small>
        </div>
      </div>
      <div className="clients-table-container">
        <div className="clients-toolbar">
          <div>
            <h2>All Clients</h2>
            <p>{filteredClients.length} clients found</p>
          </div>

          <div className="clients-controls">
            <input
              className="client-search"
              type="search"
              placeholder="Search clients..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <select
              className="client-filter"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>

            <button className="client-export-button" onClick={exportClients}>
              ↓ Export CSV
            </button>
          </div>
        </div>

        <div className="clients-table-scroll">
          <table className="clients-table">
            <thead>
              <tr>
                <th>CLIENT</th>
                <th>COMPANY</th>
                <th>CONTACT</th>
                <th>COUNTRY</th>
                <th>CURRENCY</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {filteredClients.map((client) => (
                <tr key={client.id}>
                  <td>
                    <strong className="client-name">{client.name}</strong>
                    <small className="client-subtext">{client.service}</small>
                  </td>

                  <td>{client.company}</td>

                  <td>
                    <span>{client.email}</span>
                    <small className="client-subtext">{client.phone}</small>
                  </td>

                  <td>{client.country}</td>

                  <td>
                    <span className="currency-label">{client.currency}</span>
                  </td>

                  <td>
                    <span
                      className={`client-status ${
                        client.status === "Active"
                          ? "status-active"
                          : "status-inactive"
                      }`}
                    >
                      {client.status}
                    </span>
                  </td>

                  <td>
                    <div className="client-actions">
                      <button
                        className="edit-client"
                        onClick={() => openEditForm(client)}
                        title="Edit client"
                      >
                        Edit
                      </button>

                      <button
                        className="delete-client"
                        onClick={() => deleteClient(client.id)}
                        title="Delete client"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredClients.length === 0 && (
                <tr>
                  <td colSpan="7" className="empty-clients">
                    No clients found. Try another search or add a new client.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      {showForm && (
        <div
          className="client-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowForm(false);
            }
          }}
        >
          <div className="client-modal">
            <div className="client-modal-header">
              <div>
                <h2>{editingId !== null ? "Edit Client" : "Add New Client"}</h2>
                <p>Enter your client's business information.</p>
              </div>

              <button
                className="client-close-button"
                onClick={() => setShowForm(false)}
                aria-label="Close form"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="client-form-grid">
                <label>
                  Client Name *
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Enter full name"
                    required
                  />
                </label>

                <label>
                  Company Name *
                  <input
                    name="company"
                    value={form.company}
                    onChange={handleChange}
                    placeholder="Enter company name"
                    required
                  />
                </label>

                <label>
                  Email Address *
                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="client@company.com"
                    required
                  />
                </label>

                <label>
                  Phone Number
                  <input
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="+1 202 555 0100"
                  />
                </label>

                <label>
                  Country *
                  <select
                    name="country"
                    value={form.country}
                    onChange={handleChange}
                  >
                    <option>India</option>
                    <option>United States</option>
                    <option>United Kingdom</option>
                    <option>Canada</option>
                    <option>Australia</option>
                    <option>United Arab Emirates</option>
                    <option>Germany</option>
                    <option>France</option>
                    <option>Other</option>
                  </select>
                </label>

                <label>
                  Payment Currency *
                  <select
                    name="currency"
                    value={form.currency}
                    onChange={handleChange}
                  >
                    <option value="INR">INR - Indian Rupee</option>
                    <option value="USD">USD - US Dollar</option>
                  </select>
                </label>

                <label>
                  Service Required
                  <select
                    name="service"
                    value={form.service}
                    onChange={handleChange}
                  >
                    <option>Virtual Assistant</option>
                    <option>Data Entry</option>
                    <option>Email Management</option>
                    <option>Customer Support</option>
                    <option>Lead Generation</option>
                    <option>Social Media Management</option>
                    <option>Research</option>
                    <option>Appointment Scheduling</option>
                    <option>Other</option>
                  </select>
                </label>

                <label>
                  Assigned Assistant
                  <input
                    name="assistant"
                    value={form.assistant}
                    onChange={handleChange}
                    placeholder="Assistant name (optional)"
                  />
                </label>

                <label>
                  Client Status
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

              {error && <p className="client-form-error">{error}</p>}

              <div className="client-form-actions">
                <button
                  type="button"
                  className="client-cancel-button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="client-save-button">
                  {editingId !== null ? "Save Changes" : "Add Client"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Clients;
