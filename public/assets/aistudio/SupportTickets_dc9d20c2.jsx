import { useEffect, useMemo, useState } from "react";
import "./SupportTickets.css";

const STORAGE_KEY = "virtualeases_support_tickets";

const readTickets = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

function SupportTickets() {
  const [tickets, setTickets] = useState(readTickets);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [reply, setReply] = useState("");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        (ticket.subject || "").toLowerCase().includes(searchText) ||
        (ticket.client || "").toLowerCase().includes(searchText) ||
        (ticket.description || "").toLowerCase().includes(searchText);

      const matchesStatus =
        statusFilter === "All" || ticket.status === statusFilter;

      const matchesPriority =
        priorityFilter === "All" || ticket.priority === priorityFilter;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [tickets, search, statusFilter, priorityFilter]);

  const updateTicket = (id, changes) => {
    setTickets((previous) =>
      previous.map((ticket) =>
        String(ticket.id) === String(id) ? { ...ticket, ...changes } : ticket,
      ),
    );

    setSelectedTicket((previous) =>
      previous && String(previous.id) === String(id)
        ? { ...previous, ...changes }
        : previous,
    );
  };

  const deleteTicket = (id) => {
    if (!window.confirm("Are you sure you want to delete this ticket?")) {
      return;
    }

    setTickets((previous) =>
      previous.filter((ticket) => String(ticket.id) !== String(id)),
    );

    if (selectedTicket && String(selectedTicket.id) === String(id)) {
      setSelectedTicket(null);
    }
  };

  const addReply = () => {
    if (!reply.trim() || !selectedTicket) return;

    const newReply = {
      id: Date.now(),
      message: reply.trim(),
      author: "Administrator",
      createdAt: new Date().toISOString(),
    };

    const replies = Array.isArray(selectedTicket.replies)
      ? selectedTicket.replies
      : [];

    updateTicket(selectedTicket.id, {
      replies: [...replies, newReply],
      updatedAt: new Date().toISOString(),
    });

    setReply("");
  };

  const exportTickets = () => {
    const headers = [
      "Client",
      "Subject",
      "Category",
      "Priority",
      "Status",
      "Created",
    ];
    const rows = filteredTickets.map((ticket) => [
      ticket.client || "",
      ticket.subject || "",
      ticket.category || "",
      ticket.priority || "",
      ticket.status || "",
      ticket.createdAt || "",
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","),
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "virtualeases-support-tickets.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const formatDate = (date) => {
    if (!date) return "—";

    const parsed = new Date(date);
    return Number.isNaN(parsed.getTime())
      ? date
      : parsed.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        });
  };

  const openCount = tickets.filter((ticket) => ticket.status === "Open").length;

  const progressCount = tickets.filter(
    (ticket) => ticket.status === "In Progress",
  ).length;

  const resolvedCount = tickets.filter(
    (ticket) => ticket.status === "Resolved" || ticket.status === "Closed",
  ).length;

  const urgentCount = tickets.filter(
    (ticket) => ticket.priority === "Urgent",
  ).length;

  return (
    <div className="support-page">
      <header className="support-header">
        <div>
          <span className="support-eyebrow">CUSTOMER SERVICE</span>
          <h1>Support Tickets</h1>
          <p>Manage client requests and keep customer support organized.</p>
        </div>

        <button className="support-export" onClick={exportTickets}>
          ↓ Export CSV
        </button>
      </header>

      <section className="support-stats">
        <article className="support-stat">
          <span>Total Tickets</span>
          <strong>{tickets.length}</strong>
          <small>All client requests</small>
        </article>

        <article className="support-stat">
          <span>Open Tickets</span>
          <strong>{openCount}</strong>
          <small>Awaiting action</small>
        </article>

        <article className="support-stat">
          <span>In Progress</span>
          <strong>{progressCount}</strong>
          <small>Currently being handled</small>
        </article>

        <article className="support-stat">
          <span>Resolved</span>
          <strong>{resolvedCount}</strong>
          <small>Resolved or closed</small>
        </article>

        <article className="support-stat">
          <span>Urgent Tickets</span>
          <strong>{urgentCount}</strong>
          <small>High-priority attention</small>
        </article>
      </section>

      <section className="support-panel">
        <div className="support-panel-heading">
          <div>
            <h2>All Support Requests</h2>
            <p>Review, update and respond to client tickets.</p>
          </div>
        </div>

        <div className="support-filters">
          <input
            type="search"
            placeholder="Search client, subject or description..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Open">Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
            <option value="Closed">Closed</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(event) => setPriorityFilter(event.target.value)}
          >
            <option value="All">All Priorities</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Urgent">Urgent</option>
          </select>
        </div>

        <div className="support-table-wrap">
          <table className="support-table">
            <thead>
              <tr>
                <th>Client / Subject</th>
                <th>Category</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredTickets.length === 0 ? (
                <tr>
                  <td colSpan="6" className="support-empty">
                    No support tickets found.
                  </td>
                </tr>
              ) : (
                filteredTickets.map((ticket) => (
                  <tr key={ticket.id}>
                    <td>
                      <strong>{ticket.subject || "Untitled request"}</strong>
                      <small>{ticket.client || "Unknown client"}</small>
                    </td>
                    <td>{ticket.category || "General"}</td>
                    <td>
                      <span
                        className={`support-priority ${(ticket.priority || "Medium").toLowerCase()}`}
                      >
                        {ticket.priority || "Medium"}
                      </span>
                    </td>
                    <td>
                      <select
                        className="support-status-select"
                        value={ticket.status || "Open"}
                        onChange={(event) =>
                          updateTicket(ticket.id, {
                            status: event.target.value,
                          })
                        }
                      >
                        <option value="Open">Open</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                        <option value="Closed">Closed</option>
                      </select>
                    </td>
                    <td>{formatDate(ticket.createdAt)}</td>
                    <td>
                      <div className="support-actions">
                        <button
                          onClick={() => {
                            setSelectedTicket(ticket);
                            setReply("");
                          }}
                        >
                          View
                        </button>
                        <button
                          className="support-delete"
                          onClick={() => deleteTicket(ticket.id)}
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

        <div className="support-table-footer">
          Showing {filteredTickets.length} of {tickets.length} tickets
        </div>
      </section>

      {selectedTicket && (
        <div
          className="support-modal-backdrop"
          onClick={() => setSelectedTicket(null)}
        >
          <section
            className="support-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="support-modal-heading">
              <div>
                <span className="support-eyebrow">TICKET DETAILS</span>
                <h2>{selectedTicket.subject || "Untitled request"}</h2>
              </div>
              <button onClick={() => setSelectedTicket(null)}>×</button>
            </div>

            <div className="support-ticket-info">
              <p>
                <strong>Client:</strong> {selectedTicket.client || "Unknown"}
              </p>
              <p>
                <strong>Category:</strong>{" "}
                {selectedTicket.category || "General"}
              </p>
              <p>
                <strong>Created:</strong> {formatDate(selectedTicket.createdAt)}
              </p>
              <p>
                <strong>Priority:</strong> {selectedTicket.priority || "Medium"}
              </p>
            </div>

            <div className="support-description">
              <strong>Client Message</strong>
              <p>{selectedTicket.description || "No description provided."}</p>
            </div>

            <label className="support-field-label">Update Priority</label>
            <select
              value={selectedTicket.priority || "Medium"}
              onChange={(event) =>
                updateTicket(selectedTicket.id, {
                  priority: event.target.value,
                })
              }
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </select>

            <label className="support-field-label">Admin Reply</label>

            <div className="support-replies">
              {(selectedTicket.replies || []).map((item) => (
                <div className="support-reply" key={item.id}>
                  <strong>{item.author || "Administrator"}</strong>
                  <p>{item.message}</p>
                  <small>{formatDate(item.createdAt)}</small>
                </div>
              ))}
              {(selectedTicket.replies || []).length === 0 && (
                <p className="support-no-replies">No replies yet.</p>
              )}
            </div>

            <textarea
              value={reply}
              onChange={(event) => setReply(event.target.value)}
              placeholder="Write a response..."
              rows="4"
            />

            <div className="support-modal-actions">
              <button
                className="support-cancel"
                onClick={() => setSelectedTicket(null)}
              >
                Close
              </button>
              <button className="support-submit" onClick={addReply}>
                Send Reply
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default SupportTickets;
