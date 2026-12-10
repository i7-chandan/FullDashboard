import { useEffect, useMemo, useState } from "react";
import "./Attendance.css";

const EMPLOYEE_KEY = "virtualeases_employees";
const ATTENDANCE_KEY = "virtualeases_attendance";
const LEAVE_KEY = "virtualeases_leaves";

const todayString = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const readData = (key) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};

const createId = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const formatDate = (date) =>
  date
    ? new Date(`${date}T12:00:00`).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

const downloadCSV = (filename, rows) => {
  if (!rows.length) {
    alert("No records available to export.");
    return;
  }

  const escape = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

  const csv = rows.map((row) => row.map(escape).join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

function Attendance() {
  const [employees] = useState(() => readData(EMPLOYEE_KEY));
  const [records, setRecords] = useState(() => readData(ATTENDANCE_KEY));
  const [leaves, setLeaves] = useState(() => readData(LEAVE_KEY));

  const [activeTab, setActiveTab] = useState("attendance");
  const [search, setSearch] = useState("");
  const [monthFilter, setMonthFilter] = useState(todayString().slice(0, 7));
  const [statusFilter, setStatusFilter] = useState("All");

  const [attendanceForm, setAttendanceForm] = useState({
    employeeId: "",
    date: todayString(),
    status: "Present",
    checkIn: "09:00",
    checkOut: "17:00",
    notes: "",
  });

  const [leaveForm, setLeaveForm] = useState({
    employeeId: "",
    leaveType: "Casual Leave",
    startDate: todayString(),
    endDate: todayString(),
    reason: "",
  });

  const [editingAttendance, setEditingAttendance] = useState(null);
  const [editingLeave, setEditingLeave] = useState(null);
  const [showAttendanceForm, setShowAttendanceForm] = useState(false);
  const [showLeaveForm, setShowLeaveForm] = useState(false);

  useEffect(() => {
    localStorage.setItem(ATTENDANCE_KEY, JSON.stringify(records));
  }, [records]);

  useEffect(() => {
    localStorage.setItem(LEAVE_KEY, JSON.stringify(leaves));
  }, [leaves]);

  const getEmployeeName = (id) => {
    const employee = employees.find((item) => String(item.id) === String(id));
    return employee?.name || employee?.employeeName || "Unknown Employee";
  };

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const matchesSearch = getEmployeeName(record.employeeId)
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesMonth = !monthFilter || record.date?.startsWith(monthFilter);

      const matchesStatus =
        statusFilter === "All" || record.status === statusFilter;

      return matchesSearch && matchesMonth && matchesStatus;
    });
  }, [records, search, monthFilter, statusFilter, employees]);

  const filteredLeaves = useMemo(() => {
    return leaves.filter((leave) => {
      const matchesSearch = getEmployeeName(leave.employeeId)
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "All" || leave.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [leaves, search, statusFilter, employees]);

  const presentCount = records.filter(
    (record) => record.date === todayString() && record.status === "Present",
  ).length;

  const absentCount = records.filter(
    (record) => record.date === todayString() && record.status === "Absent",
  ).length;

  const pendingLeaves = leaves.filter(
    (leave) => leave.status === "Pending",
  ).length;

  const totalAttendanceHours = records.reduce((total, record) => {
    if (!record.checkIn || !record.checkOut) return total;

    const [inHour, inMinute] = record.checkIn.split(":").map(Number);
    const [outHour, outMinute] = record.checkOut.split(":").map(Number);

    let minutes = outHour * 60 + outMinute - (inHour * 60 + inMinute);
    if (minutes < 0) minutes += 24 * 60;

    return total + minutes / 60;
  }, 0);

  const resetAttendanceForm = () => {
    setAttendanceForm({
      employeeId: "",
      date: todayString(),
      status: "Present",
      checkIn: "09:00",
      checkOut: "17:00",
      notes: "",
    });
    setEditingAttendance(null);
    setShowAttendanceForm(false);
  };

  const saveAttendance = (event) => {
    event.preventDefault();

    if (!attendanceForm.employeeId) {
      alert("Please select an employee.");
      return;
    }

    if (
      attendanceForm.checkIn &&
      attendanceForm.checkOut &&
      attendanceForm.status === "Present" &&
      attendanceForm.checkIn === attendanceForm.checkOut
    ) {
      alert("Check-in and check-out times cannot be the same.");
      return;
    }

    const duplicate = records.some(
      (record) =>
        String(record.employeeId) === String(attendanceForm.employeeId) &&
        record.date === attendanceForm.date &&
        record.id !== editingAttendance,
    );

    if (duplicate) {
      alert("Attendance for this employee and date already exists.");
      return;
    }

    if (
      attendanceForm.status === "Present" &&
      attendanceForm.checkIn &&
      attendanceForm.checkOut
    ) {
      const [ih, im] = attendanceForm.checkIn.split(":").map(Number);
      const [oh, om] = attendanceForm.checkOut.split(":").map(Number);
      if (ih * 60 + im === oh * 60 + om) {
        alert("Please enter different check-in and check-out times.");
        return;
      }
    }

    const record = {
      ...attendanceForm,
      id: editingAttendance || createId(),
      employeeId: String(attendanceForm.employeeId),
    };

    setRecords((previous) =>
      editingAttendance
        ? previous.map((item) =>
            item.id === editingAttendance ? record : item,
          )
        : [record, ...previous],
    );

    resetAttendanceForm();
  };

  const editAttendance = (record) => {
    setAttendanceForm({
      employeeId: String(record.employeeId),
      date: record.date,
      status: record.status,
      checkIn: record.checkIn || "",
      checkOut: record.checkOut || "",
      notes: record.notes || "",
    });
    setEditingAttendance(record.id);
    setShowAttendanceForm(true);
  };

  const deleteAttendance = (id) => {
    if (window.confirm("Delete this attendance record?")) {
      setRecords((previous) => previous.filter((item) => item.id !== id));
    }
  };

  const resetLeaveForm = () => {
    setLeaveForm({
      employeeId: "",
      leaveType: "Casual Leave",
      startDate: todayString(),
      endDate: todayString(),
      reason: "",
    });
    setEditingLeave(null);
    setShowLeaveForm(false);
  };

  const saveLeave = (event) => {
    event.preventDefault();

    if (!leaveForm.employeeId) {
      alert("Please select an employee.");
      return;
    }

    if (leaveForm.endDate < leaveForm.startDate) {
      alert("End date cannot be before start date.");
      return;
    }

    const leave = {
      ...leaveForm,
      id: editingLeave || createId(),
      employeeId: String(leaveForm.employeeId),
      status: editingLeave
        ? leaves.find((item) => item.id === editingLeave)?.status || "Pending"
        : "Pending",
    };

    setLeaves((previous) =>
      editingLeave
        ? previous.map((item) => (item.id === editingLeave ? leave : item))
        : [leave, ...previous],
    );

    resetLeaveForm();
  };

  const editLeave = (leave) => {
    setLeaveForm({
      employeeId: String(leave.employeeId),
      leaveType: leave.leaveType,
      startDate: leave.startDate,
      endDate: leave.endDate,
      reason: leave.reason || "",
    });
    setEditingLeave(leave.id);
    setShowLeaveForm(true);
  };

  const updateLeaveStatus = (id, status) => {
    setLeaves((previous) =>
      previous.map((leave) => (leave.id === id ? { ...leave, status } : leave)),
    );
  };

  const deleteLeave = (id) => {
    if (window.confirm("Delete this leave request?")) {
      setLeaves((previous) => previous.filter((item) => item.id !== id));
    }
  };

  const exportAttendance = () => {
    downloadCSV("virtualeases-attendance.csv", [
      ["Employee", "Date", "Status", "Check In", "Check Out", "Notes"],
      ...filteredRecords.map((record) => [
        getEmployeeName(record.employeeId),
        record.date,
        record.status,
        record.checkIn,
        record.checkOut,
        record.notes,
      ]),
    ]);
  };

  const exportLeaves = () => {
    downloadCSV("virtualeases-leave-records.csv", [
      ["Employee", "Leave Type", "Start Date", "End Date", "Reason", "Status"],
      ...filteredLeaves.map((leave) => [
        getEmployeeName(leave.employeeId),
        leave.leaveType,
        leave.startDate,
        leave.endDate,
        leave.reason,
        leave.status,
      ]),
    ]);
  };

  return (
    <div className="attendance-page">
      <header className="attendance-header">
        <div>
          <span className="attendance-eyebrow">HUMAN RESOURCES</span>
          <h1>Attendance & Leave</h1>
          <p>Manage employee attendance, working hours and leave requests.</p>
        </div>
        <button
          className="attendance-primary-btn"
          onClick={() => {
            if (activeTab === "attendance") {
              setShowAttendanceForm(true);
            } else {
              setShowLeaveForm(true);
            }
          }}
        >
          + {activeTab === "attendance" ? "Add Attendance" : "Apply Leave"}
        </button>
      </header>

      <section className="attendance-stats">
        <article className="attendance-stat-card">
          <span>Total Employees</span>
          <strong>{employees.length}</strong>
          <small>Registered employees</small>
        </article>
        <article className="attendance-stat-card">
          <span>Present Today</span>
          <strong>{presentCount}</strong>
          <small>Marked present</small>
        </article>
        <article className="attendance-stat-card">
          <span>Absent Today</span>
          <strong>{absentCount}</strong>
          <small>Marked absent</small>
        </article>
        <article className="attendance-stat-card">
          <span>Pending Leave Requests</span>
          <strong>{pendingLeaves}</strong>
          <small>Awaiting approval</small>
        </article>
        <article className="attendance-stat-card">
          <span>Recorded Work Hours</span>
          <strong>{totalAttendanceHours.toFixed(1)}</strong>
          <small>Across all attendance records</small>
        </article>
      </section>

      <div className="attendance-tabs">
        <button
          className={activeTab === "attendance" ? "selected" : ""}
          onClick={() => {
            setActiveTab("attendance");
            setStatusFilter("All");
          }}
        >
          Attendance Records
        </button>
        <button
          className={activeTab === "leaves" ? "selected" : ""}
          onClick={() => {
            setActiveTab("leaves");
            setStatusFilter("All");
          }}
        >
          Leave Management
        </button>
      </div>

      <section className="attendance-panel">
        <div className="attendance-toolbar">
          <input
            type="search"
            placeholder="Search employee..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          {activeTab === "attendance" && (
            <input
              type="month"
              value={monthFilter}
              onChange={(event) => setMonthFilter(event.target.value)}
            />
          )}

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All Statuses</option>
            {activeTab === "attendance" ? (
              <>
                <option value="Present">Present</option>
                <option value="Absent">Absent</option>
                <option value="Half Day">Half Day</option>
              </>
            ) : (
              <>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </>
            )}
          </select>

          <button
            className="attendance-export-btn"
            onClick={
              activeTab === "attendance" ? exportAttendance : exportLeaves
            }
          >
            Export CSV
          </button>
        </div>

        {activeTab === "attendance" ? (
          <div className="attendance-table-wrap">
            <table className="attendance-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Notes</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="attendance-empty">
                      No attendance records found.
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((record) => (
                    <tr key={record.id}>
                      <td>
                        <strong>{getEmployeeName(record.employeeId)}</strong>
                      </td>
                      <td>{formatDate(record.date)}</td>
                      <td>
                        <span
                          className={`attendance-status ${record.status.toLowerCase().replace(" ", "-")}`}
                        >
                          {record.status}
                        </span>
                      </td>
                      <td>{record.checkIn || "—"}</td>
                      <td>{record.checkOut || "—"}</td>
                      <td>{record.notes || "—"}</td>
                      <td>
                        <div className="attendance-actions">
                          <button onClick={() => editAttendance(record)}>
                            Edit
                          </button>
                          <button
                            className="delete"
                            onClick={() => deleteAttendance(record.id)}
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
        ) : (
          <div className="attendance-table-wrap">
            <table className="attendance-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Leave Type</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeaves.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="attendance-empty">
                      No leave requests found.
                    </td>
                  </tr>
                ) : (
                  filteredLeaves.map((leave) => (
                    <tr key={leave.id}>
                      <td>
                        <strong>{getEmployeeName(leave.employeeId)}</strong>
                      </td>
                      <td>{leave.leaveType}</td>
                      <td>{formatDate(leave.startDate)}</td>
                      <td>{formatDate(leave.endDate)}</td>
                      <td>{leave.reason || "—"}</td>
                      <td>
                        <span
                          className={`attendance-status ${leave.status.toLowerCase()}`}
                        >
                          {leave.status}
                        </span>
                      </td>
                      <td>
                        <div className="attendance-actions">
                          <button onClick={() => editLeave(leave)}>Edit</button>
                          {leave.status === "Pending" && (
                            <>
                              <button
                                onClick={() =>
                                  updateLeaveStatus(leave.id, "Approved")
                                }
                              >
                                Approve
                              </button>
                              <button
                                className="delete"
                                onClick={() =>
                                  updateLeaveStatus(leave.id, "Rejected")
                                }
                              >
                                Reject
                              </button>
                            </>
                          )}
                          <button
                            className="delete"
                            onClick={() => deleteLeave(leave.id)}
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
        )}
      </section>

      {showAttendanceForm && (
        <div className="attendance-modal-backdrop">
          <form className="attendance-modal" onSubmit={saveAttendance}>
            <div className="attendance-modal-heading">
              <div>
                <h2>
                  {editingAttendance ? "Edit Attendance" : "Add Attendance"}
                </h2>
                <p>Enter the employee's attendance information.</p>
              </div>
              <button type="button" onClick={resetAttendanceForm}>
                ×
              </button>
            </div>

            <label>Employee *</label>
            <select
              required
              value={attendanceForm.employeeId}
              onChange={(event) =>
                setAttendanceForm({
                  ...attendanceForm,
                  employeeId: event.target.value,
                })
              }
            >
              <option value="">Select Employee</option>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.name || employee.employeeName || "Unnamed Employee"}
                </option>
              ))}
            </select>

            <label>Date *</label>
            <input
              required
              type="date"
              value={attendanceForm.date}
              onChange={(event) =>
                setAttendanceForm({
                  ...attendanceForm,
                  date: event.target.value,
                })
              }
            />

            <label>Status *</label>
            <select
              value={attendanceForm.status}
              onChange={(event) =>
                setAttendanceForm({
                  ...attendanceForm,
                  status: event.target.value,
                })
              }
            >
              <option>Present</option>
              <option>Absent</option>
              <option>Half Day</option>
            </select>

            <div className="attendance-form-grid">
              <div>
                <label>Check In</label>
                <input
                  type="time"
                  value={attendanceForm.checkIn}
                  onChange={(event) =>
                    setAttendanceForm({
                      ...attendanceForm,
                      checkIn: event.target.value,
                    })
                  }
                />
              </div>
              <div>
                <label>Check Out</label>
                <input
                  type="time"
                  value={attendanceForm.checkOut}
                  onChange={(event) =>
                    setAttendanceForm({
                      ...attendanceForm,
                      checkOut: event.target.value,
                    })
                  }
                />
              </div>
            </div>

            <label>Notes</label>
            <textarea
              rows="3"
              value={attendanceForm.notes}
              onChange={(event) =>
                setAttendanceForm({
                  ...attendanceForm,
                  notes: event.target.value,
                })
              }
              placeholder="Optional notes..."
            />

            <div className="attendance-modal-actions">
              <button type="button" onClick={resetAttendanceForm}>
                Cancel
              </button>
              <button type="submit" className="attendance-primary-btn">
                Save Attendance
              </button>
            </div>
          </form>
        </div>
      )}

      {showLeaveForm && (
        <div className="attendance-modal-backdrop">
          <form className="attendance-modal" onSubmit={saveLeave}>
            <div className="attendance-modal-heading">
              <div>
                <h2>
                  {editingLeave ? "Edit Leave Request" : "Apply for Leave"}
                </h2>
                <p>Submit an employee leave request.</p>
              </div>
              <button type="button" onClick={resetLeaveForm}>
                ×
              </button>
            </div>

            <label>Employee *</label>
            <select
              required
              value={leaveForm.employeeId}
              onChange={(event) =>
                setLeaveForm({ ...leaveForm, employeeId: event.target.value })
              }
            >
              <option value="">Select Employee</option>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.name || employee.employeeName || "Unnamed Employee"}
                </option>
              ))}
            </select>

            <label>Leave Type *</label>
            <select
              value={leaveForm.leaveType}
              onChange={(event) =>
                setLeaveForm({ ...leaveForm, leaveType: event.target.value })
              }
            >
              <option>Casual Leave</option>
              <option>Sick Leave</option>
              <option>Annual Leave</option>
              <option>Unpaid Leave</option>
              <option>Personal Leave</option>
            </select>

            <div className="attendance-form-grid">
              <div>
                <label>Start Date *</label>
                <input
                  required
                  type="date"
                  value={leaveForm.startDate}
                  onChange={(event) =>
                    setLeaveForm({
                      ...leaveForm,
                      startDate: event.target.value,
                    })
                  }
                />
              </div>
              <div>
                <label>End Date *</label>
                <input
                  required
                  type="date"
                  value={leaveForm.endDate}
                  onChange={(event) =>
                    setLeaveForm({ ...leaveForm, endDate: event.target.value })
                  }
                />
              </div>
            </div>

            <label>Reason</label>
            <textarea
              rows="3"
              value={leaveForm.reason}
              onChange={(event) =>
                setLeaveForm({ ...leaveForm, reason: event.target.value })
              }
              placeholder="Enter reason for leave..."
            />

            <div className="attendance-modal-actions">
              <button type="button" onClick={resetLeaveForm}>
                Cancel
              </button>
              <button type="submit" className="attendance-primary-btn">
                Submit Request
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default Attendance;
