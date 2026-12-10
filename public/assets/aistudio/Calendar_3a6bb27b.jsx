import { useEffect, useMemo, useState } from "react";
import "./Calendar.css";

const STORAGE_KEY = "virtualeases_calendar_events";

const today = new Date();
const todayString = [
  today.getFullYear(),
  String(today.getMonth() + 1).padStart(2, "0"),
  String(today.getDate()).padStart(2, "0"),
].join("-");

const initialEvents = [
  {
    id: 1,
    title: "Client Strategy Meeting",
    type: "Meeting",
    date: todayString,
    time: "10:00",
    endTime: "11:00",
    client: "US Global Solutions",
    employee: "Admin Assistant",
    notes: "Discuss project progress.",
  },
  {
    id: 2,
    title: "Weekly Project Review",
    type: "Task Deadline",
    date: todayString,
    time: "14:00",
    endTime: "15:00",
    client: "UK Bright Marketing",
    employee: "Data Entry Executive",
    notes: "Review weekly deliverables.",
  },
];

const emptyForm = {
  title: "",
  type: "Meeting",
  date: todayString,
  time: "10:00",
  endTime: "11:00",
  client: "",
  employee: "",
  notes: "",
};

function Calendar() {
  const [events, setEvents] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : initialEvents;
    } catch {
      return initialEvents;
    }
  });

  const [currentDate, setCurrentDate] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [selectedDate, setSelectedDate] = useState(todayString);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
  }, [events]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthName = currentDate.toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });

  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;

    return Array.from({ length: totalCells }, (_, index) => {
      const day = index - firstDay + 1;
      if (day < 1 || day > daysInMonth) return null;

      return [
        year,
        String(month + 1).padStart(2, "0"),
        String(day).padStart(2, "0"),
      ].join("-");
    });
  }, [year, month]);

  const monthEvents = events.filter((event) =>
    event.date.startsWith(`${year}-${String(month + 1).padStart(2, "0")}`),
  );

  const filteredEvents = events
    .filter((event) => event.date === selectedDate)
    .filter((event) => {
      const query = search.toLowerCase();
      return (
        event.title.toLowerCase().includes(query) ||
        event.client.toLowerCase().includes(query) ||
        event.employee.toLowerCase().includes(query) ||
        event.type.toLowerCase().includes(query)
      );
    })
    .sort((a, b) => a.time.localeCompare(b.time));

  const meetingCount = events.filter(
    (event) => event.type === "Meeting",
  ).length;

  const deadlineCount = events.filter(
    (event) => event.type === "Task Deadline",
  ).length;

  const appointmentCount = events.filter(
    (event) => event.type === "Appointment",
  ).length;

  const openAddForm = () => {
    setEditingId(null);
    setForm({ ...emptyForm, date: selectedDate });
    setShowForm(true);
  };

  const openEditForm = (event) => {
    setEditingId(event.id);
    setForm({
      title: event.title,
      type: event.type,
      date: event.date,
      time: event.time,
      endTime: event.endTime,
      client: event.client,
      employee: event.employee,
      notes: event.notes,
    });
    setShowForm(true);
  };

  const saveEvent = (e) => {
    e.preventDefault();

    if (form.endTime <= form.time) {
      alert("End time must be later than start time.");
      return;
    }

    if (editingId !== null) {
      setEvents((previous) =>
        previous.map((event) =>
          event.id === editingId ? { ...form, id: editingId } : event,
        ),
      );
    } else {
      setEvents((previous) => [...previous, { ...form, id: Date.now() }]);
    }

    setSelectedDate(form.date);
    setCurrentDate(new Date(`${form.date}T12:00:00`));
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const deleteEvent = (id) => {
    if (window.confirm("Are you sure you want to delete this event?")) {
      setEvents((previous) => previous.filter((event) => event.id !== id));
    }
  };

  const changeMonth = (direction) => {
    setCurrentDate(new Date(year, month + direction, 1));
  };

  const exportCSV = () => {
    const headers = [
      "Title",
      "Type",
      "Date",
      "Start Time",
      "End Time",
      "Client",
      "Employee",
      "Notes",
    ];

    const rows = events.map((event) =>
      [
        event.title,
        event.type,
        event.date,
        event.time,
        event.endTime,
        event.client,
        event.employee,
        event.notes,
      ]
        .map((value) => `"${String(value || "").replace(/"/g, '""')}"`)
        .join(","),
    );

    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "virtualeases_calendar.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="calendar-page">
      <header className="calendar-header">
        <div>
          <span className="calendar-eyebrow">SCHEDULE MANAGEMENT</span>
          <h1>Calendar</h1>
          <p>Manage meetings, appointments and important deadlines.</p>
        </div>

        <div className="calendar-header-actions">
          <button className="calendar-export" onClick={exportCSV}>
            ↓ Export CSV
          </button>
          <button className="calendar-primary" onClick={openAddForm}>
            + Add Event
          </button>
        </div>
      </header>

      <section className="calendar-stats">
        <article className="calendar-stat-card">
          <span>Total Events</span>
          <strong>{events.length}</strong>
          <small>All scheduled events</small>
        </article>
        <article className="calendar-stat-card">
          <span>Client Meetings</span>
          <strong>{meetingCount}</strong>
          <small>Scheduled meetings</small>
        </article>
        <article className="calendar-stat-card">
          <span>Appointments</span>
          <strong>{appointmentCount}</strong>
          <small>Upcoming appointments</small>
        </article>
        <article className="calendar-stat-card">
          <span>Task Deadlines</span>
          <strong>{deadlineCount}</strong>
          <small>Important deadlines</small>
        </article>
      </section>

      <section className="calendar-layout">
        <div className="calendar-panel">
          <div className="calendar-month-header">
            <div>
              <h2>{monthName}</h2>
              <p>Select a date to view its events.</p>
            </div>

            <div className="calendar-navigation">
              <button onClick={() => changeMonth(-1)}>‹</button>
              <button
                onClick={() => {
                  setCurrentDate(
                    new Date(today.getFullYear(), today.getMonth(), 1),
                  );
                  setSelectedDate(todayString);
                }}
              >
                Today
              </button>
              <button onClick={() => changeMonth(1)}>›</button>
            </div>
          </div>

          <div className="calendar-grid">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <div className="calendar-weekday" key={day}>
                {day}
              </div>
            ))}

            {calendarDays.map((date, index) => {
              if (!date) {
                return (
                  <div className="calendar-empty" key={`empty-${index}`} />
                );
              }

              const dayEvents = monthEvents.filter(
                (event) => event.date === date,
              );

              return (
                <button
                  className={`calendar-day ${
                    selectedDate === date ? "selected" : ""
                  } ${date === todayString ? "is-today" : ""}`}
                  key={date}
                  onClick={() => setSelectedDate(date)}
                >
                  <span className="calendar-day-number">
                    {Number(date.slice(-2))}
                  </span>

                  <div className="calendar-day-events">
                    {dayEvents.slice(0, 2).map((event) => (
                      <span
                        className={`calendar-event-dot ${event.type
                          .toLowerCase()
                          .replaceAll(" ", "-")}`}
                        key={event.id}
                      >
                        {event.title}
                      </span>
                    ))}
                    {dayEvents.length > 2 && (
                      <small>+{dayEvents.length - 2} more</small>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="calendar-legend">
            <span>
              <i className="legend-meeting" /> Meeting
            </span>
            <span>
              <i className="legend-appointment" /> Appointment
            </span>
            <span>
              <i className="legend-deadline" /> Task Deadline
            </span>
            <span>
              <i className="legend-other" /> Other
            </span>
          </div>
        </div>

        <aside className="calendar-events-panel">
          <div className="calendar-events-heading">
            <div>
              <h2>Events</h2>
              <p>
                {new Date(`${selectedDate}T12:00:00`).toLocaleDateString(
                  "en-US",
                  {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  },
                )}
              </p>
            </div>
            <button onClick={openAddForm}>+</button>
          </div>

          <input
            className="calendar-search"
            placeholder="Search events..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="calendar-event-list">
            {filteredEvents.length === 0 ? (
              <div className="calendar-empty-state">
                <span>▦</span>
                <strong>No events found</strong>
                <p>Add an event or select another date.</p>
                <button onClick={openAddForm}>+ Add Event</button>
              </div>
            ) : (
              filteredEvents.map((event) => (
                <article className="calendar-event-card" key={event.id}>
                  <div
                    className={`event-type-line ${event.type
                      .toLowerCase()
                      .replaceAll(" ", "-")}`}
                  />

                  <div className="calendar-event-card-content">
                    <div className="event-card-top">
                      <span
                        className={`event-type-tag ${event.type
                          .toLowerCase()
                          .replaceAll(" ", "-")}`}
                      >
                        {event.type}
                      </span>
                      <div className="event-actions">
                        <button onClick={() => openEditForm(event)}>
                          Edit
                        </button>
                        <button onClick={() => deleteEvent(event.id)}>
                          Delete
                        </button>
                      </div>
                    </div>

                    <h3>{event.title}</h3>
                    <p>
                      ◷ {event.time} – {event.endTime}
                    </p>
                    {event.client && <p>▣ {event.client}</p>}
                    {event.employee && <p>♙ {event.employee}</p>}
                    {event.notes && <small>{event.notes}</small>}
                  </div>
                </article>
              ))
            )}
          </div>
        </aside>
      </section>

      {showForm && (
        <div className="calendar-modal-overlay">
          <form className="calendar-modal" onSubmit={saveEvent}>
            <div className="calendar-modal-header">
              <div>
                <h2>{editingId !== null ? "Edit Event" : "Add New Event"}</h2>
                <p>Enter the event details below.</p>
              </div>
              <button type="button" onClick={() => setShowForm(false)}>
                ×
              </button>
            </div>

            <label>
              Event Title *
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Client meeting"
              />
            </label>

            <label>
              Event Type
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                <option>Meeting</option>
                <option>Appointment</option>
                <option>Task Deadline</option>
                <option>Employee Schedule</option>
                <option>Other</option>
              </select>
            </label>

            <label>
              Date *
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </label>

            <div className="calendar-time-fields">
              <label>
                Start Time *
                <input
                  type="time"
                  required
                  value={form.time}
                  onChange={(e) => setForm({ ...form, time: e.target.value })}
                />
              </label>
              <label>
                End Time *
                <input
                  type="time"
                  required
                  value={form.endTime}
                  onChange={(e) =>
                    setForm({ ...form, endTime: e.target.value })
                  }
                />
              </label>
            </div>

            <label>
              Client
              <input
                value={form.client}
                onChange={(e) => setForm({ ...form, client: e.target.value })}
                placeholder="Client or company name"
              />
            </label>

            <label>
              Employee
              <input
                value={form.employee}
                onChange={(e) => setForm({ ...form, employee: e.target.value })}
                placeholder="Employee name"
              />
            </label>

            <label>
              Notes
              <textarea
                rows="3"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Additional details..."
              />
            </label>

            <div className="calendar-modal-actions">
              <button
                type="button"
                className="calendar-cancel"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
              <button type="submit" className="calendar-primary">
                {editingId !== null ? "Save Changes" : "Add Event"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default Calendar;
