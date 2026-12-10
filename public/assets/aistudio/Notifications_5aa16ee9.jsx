import { useEffect, useMemo, useState } from "react";
import "./Notifications.css";

const initialNotifications = [
  {
    id: 1,
    title: "Welcome to VirtualEases",
    message: "Your Notifications Center is ready to use.",
    type: "System",
    date: new Date().toISOString(),
    read: false,
  },
  {
    id: 2,
    title: "Review pending tasks",
    message: "Check your task list for work that needs attention.",
    type: "Task",
    date: new Date().toISOString(),
    read: false,
  },
  {
    id: 3,
    title: "Check payment records",
    message: "Review pending and completed client payments.",
    type: "Payment",
    date: new Date().toISOString(),
    read: true,
  },
];

function Notifications() {
  const [notifications, setNotifications] = useState(() => {
    try {
      const saved = localStorage.getItem("virtualeases_notifications");
      return saved ? JSON.parse(saved) : initialNotifications;
    } catch {
      return initialNotifications;
    }
  });

  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");

  useEffect(() => {
    localStorage.setItem(
      "virtualeases_notifications",
      JSON.stringify(notifications),
    );
  }, [notifications]);

  const unreadCount = notifications.filter((item) => !item.read).length;

  const filteredNotifications = useMemo(() => {
    return notifications.filter((item) => {
      const matchesFilter = filter === "All" || item.type === filter;
      const matchesSearch =
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        item.message.toLowerCase().includes(search.toLowerCase());

      return matchesFilter && matchesSearch;
    });
  }, [notifications, filter, search]);

  const markAsRead = (id) => {
    setNotifications((previous) =>
      previous.map((item) => (item.id === id ? { ...item, read: true } : item)),
    );
  };

  const markAllAsRead = () => {
    setNotifications((previous) =>
      previous.map((item) => ({ ...item, read: true })),
    );
  };

  const deleteNotification = (id) => {
    setNotifications((previous) => previous.filter((item) => item.id !== id));
  };

  const clearAll = () => {
    if (!window.confirm("Delete all notifications?")) return;
    setNotifications([]);
  };

  const addSampleNotification = () => {
    const newNotification = {
      id: Date.now(),
      title: "New business update",
      message: "This is a sample notification for testing.",
      type: "System",
      date: new Date().toISOString(),
      read: false,
    };

    setNotifications((previous) => [newNotification, ...previous]);
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="notifications-page">
      <div className="notifications-header">
        <div>
          <span className="notifications-eyebrow">BUSINESS ACTIVITY</span>
          <h1>Notifications Center</h1>
          <p>Stay updated with important VirtualEases activities.</p>
        </div>

        <button
          className="notification-primary-btn"
          onClick={addSampleNotification}
        >
          + Add Test Notification
        </button>
      </div>

      <div className="notification-stats">
        <div className="notification-stat-card">
          <span>Total Notifications</span>
          <strong>{notifications.length}</strong>
        </div>

        <div className="notification-stat-card">
          <span>Unread</span>
          <strong>{unreadCount}</strong>
        </div>

        <div className="notification-stat-card">
          <span>Read</span>
          <strong>{notifications.length - unreadCount}</strong>
        </div>
      </div>

      <div className="notifications-panel">
        <div className="notifications-toolbar">
          <div>
            <h2>All Notifications</h2>
            <p>You have {unreadCount} unread notifications.</p>
          </div>

          <div className="notification-toolbar-actions">
            <button onClick={markAllAsRead} disabled={unreadCount === 0}>
              Mark all as read
            </button>
            <button onClick={clearAll} disabled={notifications.length === 0}>
              Clear all
            </button>
          </div>
        </div>

        <input
          className="notification-search"
          placeholder="Search notifications..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <div className="notification-filters">
          {[
            "All",
            "Task",
            "Project",
            "Payment",
            "Employee",
            "Client",
            "System",
          ].map((type) => (
            <button
              key={type}
              className={filter === type ? "active" : ""}
              onClick={() => setFilter(type)}
            >
              {type}
            </button>
          ))}
        </div>

        <div className="notification-list">
          {filteredNotifications.length === 0 ? (
            <div className="notification-empty">
              <span>♧</span>
              <h3>No notifications found</h3>
              <p>New notifications will appear here.</p>
            </div>
          ) : (
            filteredNotifications.map((item) => (
              <article
                key={item.id}
                className={`notification-item ${item.read ? "read" : "unread"}`}
              >
                <div className="notification-type-icon">
                  {item.type === "Task"
                    ? "✓"
                    : item.type === "Payment"
                      ? "$"
                      : item.type === "Project"
                        ? "▣"
                        : item.type === "Employee"
                          ? "♙"
                          : item.type === "Client"
                            ? "♧"
                            : "●"}
                </div>

                <div className="notification-content">
                  <div className="notification-title-row">
                    <h3>{item.title}</h3>
                    {!item.read && (
                      <span className="unread-indicator">New</span>
                    )}
                  </div>

                  <p>{item.message}</p>

                  <div className="notification-meta">
                    <span>{item.type}</span>
                    <span>{formatDate(item.date)}</span>
                  </div>
                </div>

                <div className="notification-item-actions">
                  {!item.read && (
                    <button onClick={() => markAsRead(item.id)}>
                      Mark read
                    </button>
                  )}

                  <button
                    className="notification-delete"
                    onClick={() => deleteNotification(item.id)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default Notifications;
