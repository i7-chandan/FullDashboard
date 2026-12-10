import { useEffect, useMemo, useState } from "react";
import "./ClientPortal.css";

const CLIENTS_KEY = "virtualeases_clients";
const PROJECTS_KEY = "virtualeases_projects";
const TASKS_KEY = "virtualeases_tasks";
const INVOICES_KEY = "virtualeases_invoices";
const PAYMENTS_KEY = "virtualeases_payments";
const DOCUMENTS_KEY = "virtualeases_documents";
const SUPPORT_KEY = "virtualeases_support_tickets";

const readStorage = (key) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};

const saveStorage = (key, value) => {
  localStorage.setItem(key, JSON.stringify(value));
};

const money = (amount, currency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency === "INR" ? "INR" : "USD",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

function ClientPortal() {
  const [clients] = useState(() => readStorage(CLIENTS_KEY));
  const [projects] = useState(() => readStorage(PROJECTS_KEY));
  const [tasks] = useState(() => readStorage(TASKS_KEY));
  const [invoices] = useState(() => readStorage(INVOICES_KEY));
  const [payments] = useState(() => readStorage(PAYMENTS_KEY));
  const [documents] = useState(() => readStorage(DOCUMENTS_KEY));
  const [tickets, setTickets] = useState(() => readStorage(SUPPORT_KEY));

  const [selectedClient, setSelectedClient] = useState(() =>
    String(readStorage(CLIENTS_KEY)[0]?.id ?? ""),
  );
  const [activeTab, setActiveTab] = useState("Overview");
  const [showTicketForm, setShowTicketForm] = useState(false);
  const [ticketForm, setTicketForm] = useState({
    subject: "",
    category: "General Support",
    priority: "Medium",
    description: "",
  });

  useEffect(() => {
    saveStorage(SUPPORT_KEY, tickets);
  }, [tickets]);

  const client = clients.find((item) => String(item.id) === selectedClient);

  const clientProjects = useMemo(
    () =>
      projects.filter(
        (item) =>
          String(item.clientId ?? "") === selectedClient ||
          String(item.client ?? "").toLowerCase() ===
            String(client?.company ?? client?.name ?? "").toLowerCase(),
      ),
    [projects, selectedClient, client],
  );

  const clientTasks = useMemo(
    () =>
      tasks.filter(
        (item) =>
          String(item.clientId ?? "") === selectedClient ||
          String(item.client ?? "").toLowerCase() ===
            String(client?.company ?? client?.name ?? "").toLowerCase(),
      ),
    [tasks, selectedClient, client],
  );

  const clientInvoices = invoices.filter(
    (item) =>
      String(item.clientId ?? "") === selectedClient ||
      String(item.client ?? "").toLowerCase() ===
        String(client?.company ?? client?.name ?? "").toLowerCase(),
  );

  const clientPayments = payments.filter(
    (item) =>
      String(item.clientId ?? "") === selectedClient ||
      String(item.client ?? "").toLowerCase() ===
        String(client?.company ?? client?.name ?? "").toLowerCase(),
  );

  const clientDocuments = documents.filter(
    (item) =>
      String(item.clientId ?? "") === selectedClient ||
      String(item.client ?? "").toLowerCase() ===
        String(client?.company ?? client?.name ?? "").toLowerCase(),
  );

  const clientTickets = tickets.filter(
    (item) => String(item.clientId) === selectedClient,
  );

  const pendingInvoices = clientInvoices.filter(
    (item) => !["Paid", "Completed"].includes(item.status),
  );

  const submitTicket = (event) => {
    event.preventDefault();

    if (!ticketForm.subject.trim() || !ticketForm.description.trim()) {
      alert("Please enter a subject and description.");
      return;
    }

    const newTicket = {
      id: Date.now(),
      clientId: client.id,
      client: client.company || client.name,
      subject: ticketForm.subject.trim(),
      category: ticketForm.category,
      priority: ticketForm.priority,
      description: ticketForm.description.trim(),
      status: "Open",
      createdAt: new Date().toISOString(),
    };

    setTickets((previous) => [newTicket, ...previous]);
    setTicketForm({
      subject: "",
      category: "General Support",
      priority: "Medium",
      description: "",
    });
    setShowTicketForm(false);
    alert("Support request submitted successfully.");
  };

  if (clients.length === 0) {
    return (
      <div className="client-portal">
        <div className="cp-empty">
          <h2>No clients found</h2>
          <p>
            Add a client in the Clients module before previewing the portal.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="client-portal">
      <header className="cp-header">
        <div>
          <span className="cp-eyebrow">VIRTUALEASES CUSTOMER EXPERIENCE</span>
          <h1>Client Portal</h1>
          <p>Manage client information, projects and support in one place.</p>
        </div>

        <div className="cp-client-select">
          <label htmlFor="cp-client">Preview client</label>
          <select
            id="cp-client"
            value={selectedClient}
            onChange={(event) => setSelectedClient(event.target.value)}
          >
            {clients.map((item) => (
              <option key={item.id} value={String(item.id)}>
                {item.company || item.name}
              </option>
            ))}
          </select>
        </div>
      </header>

      {client && (
        <>
          <section className="cp-welcome">
            <div>
              <span>CLIENT WORKSPACE</span>
              <h2>Welcome, {client.name || client.company}!</h2>
              <p>
                Here's an overview of your business relationship with
                VirtualEases.
              </p>
            </div>
            <div className="cp-welcome-mark">V</div>
          </section>

          <nav className="cp-tabs">
            {[
              "Overview",
              "Profile",
              "Projects",
              "Tasks",
              "Invoices",
              "Payments",
              "Documents",
              "Support",
            ].map((tab) => (
              <button
                key={tab}
                className={activeTab === tab ? "active" : ""}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </nav>

          {activeTab === "Overview" && (
            <>
              <section className="cp-stats">
                <article className="cp-stat">
                  <span>Projects</span>
                  <strong>{clientProjects.length}</strong>
                  <small>Associated projects</small>
                </article>
                <article className="cp-stat">
                  <span>Tasks</span>
                  <strong>{clientTasks.length}</strong>
                  <small>Associated tasks</small>
                </article>
                <article className="cp-stat">
                  <span>Pending Invoices</span>
                  <strong>{pendingInvoices.length}</strong>
                  <small>Awaiting payment</small>
                </article>
                <article className="cp-stat">
                  <span>Support Requests</span>
                  <strong>{clientTickets.length}</strong>
                  <small>Submitted requests</small>
                </article>
              </section>

              <section className="cp-panel">
                <h3>Account Information</h3>
                <div className="cp-profile-grid">
                  <div>
                    <small>Company</small>
                    <strong>{client.company || "—"}</strong>
                  </div>
                  <div>
                    <small>Contact Person</small>
                    <strong>{client.name || "—"}</strong>
                  </div>
                  <div>
                    <small>Email</small>
                    <strong>{client.email || "—"}</strong>
                  </div>
                  <div>
                    <small>Country</small>
                    <strong>{client.country || "—"}</strong>
                  </div>
                  <div>
                    <small>Service</small>
                    <strong>{client.service || "—"}</strong>
                  </div>
                  <div>
                    <small>Account Status</small>
                    <strong>{client.status || "—"}</strong>
                  </div>
                </div>
              </section>

              <section className="cp-panel">
                <h3>Recent Projects</h3>
                {clientProjects.length ? (
                  clientProjects.slice(0, 5).map((project) => (
                    <div className="cp-list-row" key={project.id}>
                      <div>
                        <strong>{project.name}</strong>
                        <small>{project.status || "Not specified"}</small>
                      </div>
                      <span>{Number(project.progress) || 0}%</span>
                    </div>
                  ))
                ) : (
                  <p className="cp-muted">
                    No projects linked to this client yet.
                  </p>
                )}
              </section>
            </>
          )}

          {activeTab === "Profile" && (
            <section className="cp-panel">
              <h3>Company Profile</h3>
              <div className="cp-profile-grid">
                {[
                  ["Company", client.company],
                  ["Contact Person", client.name],
                  ["Email", client.email],
                  ["Phone", client.phone],
                  ["Country", client.country],
                  ["Service", client.service],
                  ["Currency", client.currency],
                  ["Status", client.status],
                ].map(([label, value]) => (
                  <div key={label}>
                    <small>{label}</small>
                    <strong>{value || "—"}</strong>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeTab === "Projects" && (
            <section className="cp-panel">
              <h3>My Projects</h3>
              {clientProjects.length ? (
                clientProjects.map((project) => (
                  <div className="cp-list-row" key={project.id}>
                    <div>
                      <strong>{project.name}</strong>
                      <small>{project.status || "—"}</small>
                    </div>
                    <span>{Number(project.progress) || 0}% complete</span>
                  </div>
                ))
              ) : (
                <p className="cp-muted">No projects linked to this client.</p>
              )}
            </section>
          )}

          {activeTab === "Tasks" && (
            <section className="cp-panel">
              <h3>My Tasks</h3>
              {clientTasks.length ? (
                clientTasks.map((task) => (
                  <div className="cp-list-row" key={task.id}>
                    <div>
                      <strong>{task.title || task.name}</strong>
                      <small>Due: {task.dueDate || "Not specified"}</small>
                    </div>
                    <span>{task.status || "—"}</span>
                  </div>
                ))
              ) : (
                <p className="cp-muted">No tasks linked to this client.</p>
              )}
            </section>
          )}

          {activeTab === "Invoices" && (
            <section className="cp-panel">
              <h3>Invoice History</h3>
              {clientInvoices.length ? (
                <div className="cp-table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Invoice</th>
                        <th>Date</th>
                        <th>Amount</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {clientInvoices.map((invoice) => (
                        <tr key={invoice.id}>
                          <td>
                            {invoice.invoiceNumber ||
                              invoice.number ||
                              invoice.id}
                          </td>
                          <td>{invoice.date || "—"}</td>
                          <td>
                            {money(
                              invoice.amount,
                              invoice.currency || client.currency,
                            )}
                          </td>
                          <td>
                            <span className="cp-status">
                              {invoice.status || "—"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="cp-muted">No invoices linked to this client.</p>
              )}
            </section>
          )}

          {activeTab === "Payments" && (
            <section className="cp-panel">
              <h3>Payment History</h3>
              {clientPayments.length ? (
                <div className="cp-table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Transaction</th>
                        <th>Date</th>
                        <th>Amount</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {clientPayments.map((payment) => (
                        <tr key={payment.id}>
                          <td>
                            {payment.transactionId ||
                              payment.reference ||
                              payment.id}
                          </td>
                          <td>{payment.date || "—"}</td>
                          <td>
                            {money(
                              payment.amount,
                              payment.currency || client.currency,
                            )}
                          </td>
                          <td>
                            <span className="cp-status">
                              {payment.status || "—"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="cp-muted">No payments linked to this client.</p>
              )}
            </section>
          )}

          {activeTab === "Documents" && (
            <section className="cp-panel">
              <h3>Shared Documents</h3>
              {clientDocuments.length ? (
                clientDocuments.map((document) => (
                  <div className="cp-list-row" key={document.id}>
                    <div>
                      <strong>{document.name || document.title}</strong>
                      <small>
                        {document.category || document.type || "Document"}
                      </small>
                    </div>
                    <span>{document.status || "Available"}</span>
                  </div>
                ))
              ) : (
                <p className="cp-muted">No documents linked to this client.</p>
              )}
            </section>
          )}

          {activeTab === "Support" && (
            <section className="cp-panel">
              <div className="cp-panel-heading">
                <div>
                  <h3>Support Center</h3>
                  <p>Submit and track your support requests.</p>
                </div>
                <button
                  className="cp-primary"
                  onClick={() => setShowTicketForm(!showTicketForm)}
                >
                  {showTicketForm ? "Close Form" : "+ New Request"}
                </button>
              </div>

              {showTicketForm && (
                <form className="cp-ticket-form" onSubmit={submitTicket}>
                  <label>
                    Subject
                    <input
                      value={ticketForm.subject}
                      onChange={(e) =>
                        setTicketForm({
                          ...ticketForm,
                          subject: e.target.value,
                        })
                      }
                      placeholder="Briefly describe your issue"
                      required
                    />
                  </label>
                  <label>
                    Category
                    <select
                      value={ticketForm.category}
                      onChange={(e) =>
                        setTicketForm({
                          ...ticketForm,
                          category: e.target.value,
                        })
                      }
                    >
                      <option>General Support</option>
                      <option>Project</option>
                      <option>Billing</option>
                      <option>Technical Issue</option>
                    </select>
                  </label>
                  <label>
                    Priority
                    <select
                      value={ticketForm.priority}
                      onChange={(e) =>
                        setTicketForm({
                          ...ticketForm,
                          priority: e.target.value,
                        })
                      }
                    >
                      <option>Low</option>
                      <option>Medium</option>
                      <option>High</option>
                      <option>Urgent</option>
                    </select>
                  </label>
                  <label>
                    Description
                    <textarea
                      value={ticketForm.description}
                      onChange={(e) =>
                        setTicketForm({
                          ...ticketForm,
                          description: e.target.value,
                        })
                      }
                      rows="4"
                      placeholder="Explain how our team can help"
                      required
                    />
                  </label>
                  <button className="cp-primary" type="submit">
                    Submit Request
                  </button>
                </form>
              )}

              <h4>Your Requests</h4>
              {clientTickets.length ? (
                clientTickets.map((ticket) => (
                  <div className="cp-ticket" key={ticket.id}>
                    <div>
                      <strong>{ticket.subject}</strong>
                      <small>
                        {ticket.category} · {ticket.priority} priority
                      </small>
                      <p>{ticket.description}</p>
                    </div>
                    <span className="cp-status">{ticket.status}</span>
                  </div>
                ))
              ) : (
                <p className="cp-muted">
                  You haven't submitted any support requests.
                </p>
              )}
            </section>
          )}

          <footer className="cp-footer">
            VirtualEases Client Portal · Client workspace preview
          </footer>
        </>
      )}
    </div>
  );
}

export default ClientPortal;
