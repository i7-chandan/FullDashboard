import { useEffect, useMemo, useState } from "react";
import "./Leads.css";

const initialLeads = [
  {
    id: 1,
    name: "John Smith",
    company: "ABC Solutions",
    email: "john@example.com",
    phone: "+1 202 555 0145",
    country: "USA",
    source: "Website",
    status: "New",
    value: 1200,
  },
  {
    id: 2,
    name: "Sarah Wilson",
    company: "Global Retail",
    email: "sarah@example.com",
    phone: "+44 20 1234 5678",
    country: "UK",
    source: "LinkedIn",
    status: "Contacted",
    value: 2500,
  },
  {
    id: 3,
    name: "David Brown",
    company: "Digital World",
    email: "david@example.com",
    phone: "+1 415 555 0120",
    country: "USA",
    source: "Referral",
    status: "Qualified",
    value: 1800,
  },
];

const emptyLead = {
  name: "",
  company: "",
  email: "",
  phone: "",
  country: "",
  source: "Website",
  status: "New",
  value: "",
};

const statuses = ["New", "Contacted", "Qualified", "Proposal", "Won", "Lost"];

function Leads() {
  const [leads, setLeads] = useState(() => {
    try {
      const saved = localStorage.getItem("virtualeases_leads");
      return saved ? JSON.parse(saved) : initialLeads;
    } catch {
      return initialLeads;
    }
  });

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyLead);

  useEffect(() => {
    localStorage.setItem("virtualeases_leads", JSON.stringify(leads));
  }, [leads]);

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        lead.name.toLowerCase().includes(searchText) ||
        lead.company.toLowerCase().includes(searchText) ||
        lead.email.toLowerCase().includes(searchText);

      const matchesStatus =
        filterStatus === "All" || lead.status === filterStatus;

      return matchesSearch && matchesStatus;
    });
  }, [leads, search, filterStatus]);

  const openAddForm = () => {
    setEditingId(null);
    setFormData(emptyLead);
    setShowForm(true);
  };

  const openEditForm = (lead) => {
    setEditingId(lead.id);
    setFormData({
      ...lead,
      value: String(lead.value ?? ""),
    });
    setShowForm(true);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const leadData = {
      ...formData,
      value: Number(formData.value) || 0,
    };

    if (editingId !== null) {
      setLeads((previous) =>
        previous.map((lead) =>
          lead.id === editingId ? { ...lead, ...leadData } : lead,
        ),
      );
    } else {
      setLeads((previous) => [
        {
          id: Date.now(),
          ...leadData,
        },
        ...previous,
      ]);
    }

    setShowForm(false);
    setEditingId(null);
    setFormData(emptyLead);
  };

  const deleteLead = (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this lead?",
    );

    if (confirmed) {
      setLeads((previous) => previous.filter((lead) => lead.id !== id));
    }
  };

  const exportCSV = () => {
    const headings = [
      "Name",
      "Company",
      "Email",
      "Phone",
      "Country",
      "Source",
      "Status",
      "Estimated Value",
    ];

    const rows = filteredLeads.map((lead) => [
      lead.name,
      lead.company,
      lead.email,
      lead.phone,
      lead.country,
      lead.source,
      lead.status,
      lead.value,
    ]);

    const csvContent = [headings, ...rows]
      .map((row) =>
        row
          .map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "virtualeases-leads.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const totalValue = leads.reduce(
    (total, lead) => total + Number(lead.value || 0),
    0,
  );

  const countByStatus = (status) =>
    leads.filter((lead) => lead.status === status).length;

  return (
    <div className="leads-page">
      <header className="leads-header">
        <div>
          <h1>Lead Management</h1>
          <p>Manage your prospects and grow your business.</p>
        </div>

        <button className="lead-primary-button" onClick={openAddForm}>
          + Add New Lead
        </button>
      </header>

      <section className="lead-statistics">
        <article className="lead-stat-card">
          <span>Total Leads</span>
          <h2>{leads.length}</h2>
          <small>All prospects</small>
        </article>

        <article className="lead-stat-card">
          <span>New Leads</span>
          <h2>{countByStatus("New")}</h2>
          <small>Awaiting contact</small>
        </article>

        <article className="lead-stat-card">
          <span>Qualified Leads</span>
          <h2>{countByStatus("Qualified")}</h2>
          <small>Potential customers</small>
        </article>

        <article className="lead-stat-card">
          <span>Won Leads</span>
          <h2>{countByStatus("Won")}</h2>
          <small>Converted customers</small>
        </article>
      </section>

      <section className="lead-value-card">
        <div>
          <span>Total Estimated Deal Value</span>
          <h2>${totalValue.toLocaleString("en-US")}</h2>
          <small>Combined estimated value in USD</small>
        </div>
        <div className="lead-value-icon">$</div>
      </section>

      <section className="lead-table-panel">
        <div className="lead-panel-heading">
          <div>
            <h3>All Leads</h3>
            <p>View and manage your potential clients.</p>
          </div>

          <button className="lead-export-button" onClick={exportCSV}>
            ↓ Export CSV
          </button>
        </div>

        <div className="lead-filters">
          <input
            type="text"
            placeholder="Search name, company or email..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={filterStatus}
            onChange={(event) => setFilterStatus(event.target.value)}
          >
            <option value="All">All Statuses</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="lead-table-wrapper">
          <table className="lead-table">
            <thead>
              <tr>
                <th>Lead / Company</th>
                <th>Contact Details</th>
                <th>Country</th>
                <th>Source</th>
                <th>Deal Value</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredLeads.map((lead) => (
                <tr key={lead.id}>
                  <td>
                    <strong>{lead.name}</strong>
                    <small>{lead.company}</small>
                  </td>

                  <td>
                    <span>{lead.email}</span>
                    <small>{lead.phone}</small>
                  </td>

                  <td>{lead.country || "—"}</td>
                  <td>{lead.source}</td>
                  <td>${Number(lead.value).toLocaleString("en-US")}</td>

                  <td>
                    <span
                      className={`lead-status status-${lead.status.toLowerCase()}`}
                    >
                      {lead.status}
                    </span>
                  </td>

                  <td>
                    <div className="lead-actions">
                      <button onClick={() => openEditForm(lead)}>Edit</button>
                      <button
                        className="lead-delete-button"
                        onClick={() => deleteLead(lead.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredLeads.length === 0 && (
                <tr>
                  <td colSpan="7" className="lead-empty">
                    No leads found. Try another search or add a new lead.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="lead-table-footer">
          Showing {filteredLeads.length} of {leads.length} leads
        </div>
      </section>

      {showForm && (
        <div
          className="lead-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowForm(false);
            }
          }}
        >
          <div className="lead-modal">
            <div className="lead-modal-heading">
              <div>
                <h2>{editingId !== null ? "Edit Lead" : "Add New Lead"}</h2>
                <p>Enter the prospect's information below.</p>
              </div>
              <button
                className="lead-close-button"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="lead-form-grid">
                <label>
                  Lead Name *
                  <input
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter full name"
                    required
                  />
                </label>

                <label>
                  Company Name *
                  <input
                    name="company"
                    value={formData.company}
                    onChange={handleChange}
                    placeholder="Enter company name"
                    required
                  />
                </label>

                <label>
                  Email Address *
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="name@company.com"
                    required
                  />
                </label>

                <label>
                  Phone Number
                  <input
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="Enter phone number"
                  />
                </label>

                <label>
                  Country
                  <input
                    name="country"
                    value={formData.country}
                    onChange={handleChange}
                    placeholder="e.g. USA, UK, India"
                  />
                </label>

                <label>
                  Lead Source
                  <select
                    name="source"
                    value={formData.source}
                    onChange={handleChange}
                  >
                    <option>Website</option>
                    <option>LinkedIn</option>
                    <option>Email Campaign</option>
                    <option>Referral</option>
                    <option>Social Media</option>
                    <option>Cold Calling</option>
                    <option>Other</option>
                  </select>
                </label>

                <label>
                  Lead Status
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                  >
                    {statuses.map((status) => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Estimated Deal Value (USD)
                  <input
                    type="number"
                    min="0"
                    name="value"
                    value={formData.value}
                    onChange={handleChange}
                    placeholder="e.g. 1500"
                  />
                </label>
              </div>

              <div className="lead-form-actions">
                <button
                  type="button"
                  className="lead-cancel-button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="lead-primary-button">
                  {editingId !== null ? "Save Changes" : "Save Lead"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Leads;
