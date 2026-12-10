import { useEffect, useMemo, useState } from "react";
import "./Communication.css";

const STORAGE_KEY = "virtualeases_communications";

const readEmails = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

function Communication() {
  const [emails, setEmails] = useState(readEmails);
  const [activeTab, setActiveTab] = useState("Inbox");
  const [search, setSearch] = useState("");
  const [selectedEmail, setSelectedEmail] = useState(null);
  const [showComposer, setShowComposer] = useState(false);

  const [form, setForm] = useState({
    to: "",
    subject: "",
    message: "",
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(emails));
  }, [emails]);

  const filteredEmails = useMemo(() => {
    return emails.filter((email) => {
      const matchesTab =
        activeTab === "All" ||
        (activeTab === "Inbox" && email.folder === "Inbox") ||
        (activeTab === "Sent" && email.folder === "Sent") ||
        (activeTab === "Drafts" && email.folder === "Drafts");

      const searchText = search.toLowerCase();

      const matchesSearch =
        (email.to || "").toLowerCase().includes(searchText) ||
        (email.subject || "").toLowerCase().includes(searchText) ||
        (email.message || "").toLowerCase().includes(searchText);

      return matchesTab && matchesSearch;
    });
  }, [emails, activeTab, search]);

  const updateForm = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const saveEmail = (folder) => {
    if (!form.to.trim() || !form.subject.trim() || !form.message.trim()) {
      alert("Please complete all email fields.");
      return;
    }

    const email = {
      id: Date.now(),
      to: form.to.trim(),
      subject: form.subject.trim(),
      message: form.message.trim(),
      folder,
      createdAt: new Date().toISOString(),
      read: false,
    };

    setEmails((previous) => [email, ...previous]);
    setForm({ to: "", subject: "", message: "" });
    setShowComposer(false);
    setActiveTab(folder === "Drafts" ? "Drafts" : "Sent");

    if (folder === "Sent") {
      alert(
        "Email saved in Sent records. It has NOT been delivered. Connect an email provider to send real emails.",
      );
    }
  };

  const deleteEmail = (id) => {
    if (!window.confirm("Delete this email record?")) return;

    setEmails((previous) =>
      previous.filter((email) => String(email.id) !== String(id)),
    );

    if (selectedEmail && String(selectedEmail.id) === String(id)) {
      setSelectedEmail(null);
    }
  };

  const openEmail = (email) => {
    setSelectedEmail(email);

    if (email.folder === "Inbox" && !email.read) {
      setEmails((previous) =>
        previous.map((item) =>
          item.id === email.id ? { ...item, read: true } : item,
        ),
      );
    }
  };

  const inboxCount = emails.filter((email) => email.folder === "Inbox").length;

  const sentCount = emails.filter((email) => email.folder === "Sent").length;

  const draftCount = emails.filter((email) => email.folder === "Drafts").length;

  const unreadCount = emails.filter(
    (email) => email.folder === "Inbox" && !email.read,
  ).length;

  const formatDate = (date) => {
    if (!date) return "—";

    const parsed = new Date(date);

    return Number.isNaN(parsed.getTime())
      ? date
      : parsed.toLocaleString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
  };

  const tabs = [
    { name: "Inbox", count: inboxCount },
    { name: "Sent", count: sentCount },
    { name: "Drafts", count: draftCount },
    { name: "All", count: emails.length },
  ];

  return (
    <div className="communication-page">
      <header className="communication-header">
        <div>
          <span className="communication-eyebrow">BUSINESS COMMUNICATION</span>
          <h1>Email Center</h1>
          <p>Organize client emails and communication records.</p>
        </div>

        <button
          className="communication-compose"
          onClick={() => setShowComposer(true)}
        >
          + Compose Email
        </button>
      </header>

      <section className="communication-stats">
        <article>
          <span>Total Emails</span>
          <strong>{emails.length}</strong>
        </article>

        <article>
          <span>Inbox</span>
          <strong>{inboxCount}</strong>
        </article>

        <article>
          <span>Sent Records</span>
          <strong>{sentCount}</strong>
        </article>

        <article>
          <span>Drafts</span>
          <strong>{draftCount}</strong>
        </article>

        <article>
          <span>Unread</span>
          <strong>{unreadCount}</strong>
        </article>
      </section>

      <section className="communication-panel">
        <div className="communication-toolbar">
          <div className="communication-tabs">
            {tabs.map((tab) => (
              <button
                key={tab.name}
                className={activeTab === tab.name ? "selected" : ""}
                onClick={() => setActiveTab(tab.name)}
              >
                {tab.name}
                <span>{tab.count}</span>
              </button>
            ))}
          </div>

          <input
            type="search"
            placeholder="Search emails..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="communication-list">
          {filteredEmails.length === 0 ? (
            <div className="communication-empty">
              <div className="communication-empty-icon">✉</div>
              <h3>No emails found</h3>
              <p>Your email records will appear here.</p>
              <button onClick={() => setShowComposer(true)}>
                Compose your first email
              </button>
            </div>
          ) : (
            filteredEmails.map((email) => (
              <div
                className={`communication-email ${!email.read && email.folder === "Inbox" ? "unread" : ""}`}
                key={email.id}
              >
                <button
                  className="communication-email-content"
                  onClick={() => openEmail(email)}
                >
                  <div className="communication-email-avatar">
                    {(email.to || "U").charAt(0).toUpperCase()}
                  </div>

                  <div className="communication-email-details">
                    <strong>{email.to}</strong>
                    <span>{email.subject}</span>
                    <small>{email.message}</small>
                  </div>
                </button>

                <div className="communication-email-actions">
                  <small>{formatDate(email.createdAt)}</small>
                  <button onClick={() => deleteEmail(email.id)}>Delete</button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="communication-footer">
          Showing {filteredEmails.length} of {emails.length} email records
        </div>
      </section>

      {showComposer && (
        <div
          className="communication-overlay"
          onClick={() => setShowComposer(false)}
        >
          <section
            className="communication-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="communication-modal-header">
              <div>
                <span className="communication-eyebrow">NEW MESSAGE</span>
                <h2>Compose Email</h2>
              </div>

              <button onClick={() => setShowComposer(false)}>×</button>
            </div>

            <label>To</label>
            <input
              type="email"
              placeholder="client@example.com"
              value={form.to}
              onChange={(event) => updateForm("to", event.target.value)}
            />

            <label>Subject</label>
            <input
              type="text"
              placeholder="Enter email subject"
              value={form.subject}
              onChange={(event) => updateForm("subject", event.target.value)}
            />

            <label>Message</label>
            <textarea
              rows="8"
              placeholder="Write your message..."
              value={form.message}
              onChange={(event) => updateForm("message", event.target.value)}
            />

            <div className="communication-modal-actions">
              <button
                className="communication-cancel"
                onClick={() => setShowComposer(false)}
              >
                Cancel
              </button>

              <button
                className="communication-draft"
                onClick={() => saveEmail("Drafts")}
              >
                Save Draft
              </button>

              <button
                className="communication-send"
                onClick={() => saveEmail("Sent")}
              >
                Save as Sent
              </button>
            </div>
          </section>
        </div>
      )}

      {selectedEmail && (
        <div
          className="communication-overlay"
          onClick={() => setSelectedEmail(null)}
        >
          <section
            className="communication-modal communication-view-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="communication-modal-header">
              <div>
                <span className="communication-eyebrow">EMAIL DETAILS</span>
                <h2>{selectedEmail.subject}</h2>
              </div>

              <button onClick={() => setSelectedEmail(null)}>×</button>
            </div>

            <p>
              <strong>To:</strong> {selectedEmail.to}
            </p>
            <p>
              <strong>Folder:</strong> {selectedEmail.folder}
            </p>
            <p>
              <strong>Date:</strong> {formatDate(selectedEmail.createdAt)}
            </p>

            <div className="communication-message">{selectedEmail.message}</div>

            <button
              className="communication-cancel"
              onClick={() => setSelectedEmail(null)}
            >
              Close
            </button>
          </section>
        </div>
      )}
    </div>
  );
}

export default Communication;
