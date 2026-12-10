import { useEffect, useMemo, useState } from "react";
import "./EmployeePortal.css";

const readStorage = (key) => {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
};

const saveStorage = (key, data) => {
  localStorage.setItem(key, JSON.stringify(data));
};

function EmployeePortal() {
  const [employees, setEmployees] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [payroll, setPayroll] = useState([]);
  const [performance, setPerformance] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [activeTab, setActiveTab] = useState("Overview");
  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [leaveForm, setLeaveForm] = useState({
    type: "Casual",
    startDate: "",
    endDate: "",
    reason: "",
  });

  useEffect(() => {
    const employeeData = readStorage("virtualeases_employees");
    setEmployees(employeeData);
    setAttendance(readStorage("virtualeases_attendance"));
    setLeaves(readStorage("virtualeases_leaves"));
    setPayroll(readStorage("virtualeases_payroll"));
    setPerformance(readStorage("virtualeases_performance"));
    setDocuments(readStorage("virtualeases_documents"));

    if (employeeData.length > 0) {
      setSelectedEmployee(String(employeeData[0].id));
    }
  }, []);

  const employee = employees.find(
    (item) => String(item.id) === String(selectedEmployee),
  );

  const employeeName = employee
    ? employee.name || employee.employeeName || "Employee"
    : "";

  const myAttendance = useMemo(
    () =>
      attendance.filter(
        (item) => String(item.employeeId) === String(selectedEmployee),
      ),
    [attendance, selectedEmployee],
  );

  const myLeaves = useMemo(
    () =>
      leaves.filter(
        (item) => String(item.employeeId) === String(selectedEmployee),
      ),
    [leaves, selectedEmployee],
  );

  const myPayroll = useMemo(
    () =>
      payroll.filter(
        (item) => String(item.employeeId) === String(selectedEmployee),
      ),
    [payroll, selectedEmployee],
  );

  const myPerformance = useMemo(
    () =>
      performance.filter(
        (item) => String(item.employeeId) === String(selectedEmployee),
      ),
    [performance, selectedEmployee],
  );

  const myDocuments = useMemo(
    () =>
      documents.filter(
        (item) => String(item.employeeId) === String(selectedEmployee),
      ),
    [documents, selectedEmployee],
  );

  const presentDays = myAttendance.filter(
    (item) => item.status === "Present",
  ).length;

  const pendingLeaves = myLeaves.filter(
    (item) => item.status === "Pending",
  ).length;

  const latestPayroll = [...myPayroll].sort((a, b) =>
    String(b.paymentDate || b.month || "").localeCompare(
      String(a.paymentDate || a.month || ""),
    ),
  )[0];

  const getScore = (record) => {
    const values = [
      Number(record.productivity || 0),
      Number(record.quality || 0),
      Number(record.attendance || 0),
      Number(record.communication || 0),
    ];
    return Math.round(values.reduce((sum, value) => sum + value, 0) / 4);
  };

  const submitLeave = (event) => {
    event.preventDefault();

    if (!selectedEmployee || !leaveForm.startDate || !leaveForm.endDate) {
      alert("Please complete the required leave details.");
      return;
    }

    if (leaveForm.endDate < leaveForm.startDate) {
      alert("End date cannot be earlier than start date.");
      return;
    }

    const newLeave = {
      id: Date.now(),
      employeeId: selectedEmployee,
      employeeName,
      type: leaveForm.type,
      startDate: leaveForm.startDate,
      endDate: leaveForm.endDate,
      reason: leaveForm.reason,
      status: "Pending",
    };

    const updatedLeaves = [newLeave, ...leaves];
    setLeaves(updatedLeaves);
    saveStorage("virtualeases_leaves", updatedLeaves);

    setLeaveForm({
      type: "Casual",
      startDate: "",
      endDate: "",
      reason: "",
    });
    setShowLeaveForm(false);
    alert("Your leave request has been submitted.");
  };

  const tabs = [
    "Overview",
    "My Profile",
    "Attendance",
    "Leave",
    "Payroll",
    "Performance",
    "Documents",
  ];

  if (employees.length === 0) {
    return (
      <div className="employee-portal">
        <div className="ep-empty-state">
          <h2>No employees found</h2>
          <p>Please add an employee in the Employees module first.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="employee-portal">
      <header className="ep-header">
        <div>
          <span className="ep-eyebrow">EMPLOYEE SELF-SERVICE</span>
          <h1>My Workspace</h1>
          <p>Access your employment information and company records.</p>
        </div>

        <div className="ep-employee-select">
          <label htmlFor="ep-employee">Preview employee</label>
          <select
            id="ep-employee"
            value={selectedEmployee}
            onChange={(event) => setSelectedEmployee(event.target.value)}
          >
            {employees.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name || item.employeeName || "Employee"}
              </option>
            ))}
          </select>
        </div>
      </header>

      <section className="ep-welcome-card">
        <div className="ep-avatar">{employeeName.charAt(0).toUpperCase()}</div>
        <div className="ep-welcome-copy">
          <span>WELCOME BACK</span>
          <h2>{employeeName}</h2>
          <p>
            {employee?.jobTitle || employee?.designation || "Team Member"}
            {employee?.department ? ` · ${employee.department}` : ""}
          </p>
        </div>
        <div className="ep-welcome-status">
          <span className="ep-status-dot" />
          {employee?.status || "Employee"}
        </div>
      </section>

      <nav className="ep-tabs">
        {tabs.map((tab) => (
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
          <div className="ep-stat-grid">
            <article className="ep-stat-card">
              <span>Attendance Records</span>
              <strong>{myAttendance.length}</strong>
              <small>Total recorded entries</small>
            </article>
            <article className="ep-stat-card">
              <span>Present Days</span>
              <strong>{presentDays}</strong>
              <small>Marked as present</small>
            </article>
            <article className="ep-stat-card">
              <span>Pending Leave Requests</span>
              <strong>{pendingLeaves}</strong>
              <small>Awaiting approval</small>
            </article>
            <article className="ep-stat-card">
              <span>Performance Reviews</span>
              <strong>{myPerformance.length}</strong>
              <small>Available reviews</small>
            </article>
          </div>

          <div className="ep-content-grid">
            <section className="ep-panel">
              <div className="ep-panel-heading">
                <div>
                  <h3>Latest Attendance</h3>
                  <p>Your recent attendance records</p>
                </div>
                <button onClick={() => setActiveTab("Attendance")}>
                  View all →
                </button>
              </div>
              {myAttendance.length === 0 ? (
                <p className="ep-empty">No attendance records available.</p>
              ) : (
                [...myAttendance]
                  .sort((a, b) => String(b.date).localeCompare(String(a.date)))
                  .slice(0, 5)
                  .map((item) => (
                    <div className="ep-list-row" key={item.id}>
                      <div>
                        <strong>{item.date}</strong>
                        <small>
                          {item.checkIn || "--"} – {item.checkOut || "--"}
                        </small>
                      </div>
                      <span
                        className={`ep-pill ${String(item.status).toLowerCase().replace(" ", "-")}`}
                      >
                        {item.status}
                      </span>
                    </div>
                  ))
              )}
            </section>

            <section className="ep-panel">
              <div className="ep-panel-heading">
                <div>
                  <h3>Latest Payroll</h3>
                  <p>Your latest payroll information</p>
                </div>
                <button onClick={() => setActiveTab("Payroll")}>
                  View all →
                </button>
              </div>
              {latestPayroll ? (
                <div className="ep-payroll-highlight">
                  <small>Latest net salary</small>
                  <strong>
                    {latestPayroll.currency || "USD"}{" "}
                    {Number(
                      latestPayroll.netSalary ??
                        Number(latestPayroll.basicSalary || 0) +
                          Number(latestPayroll.bonus || 0) +
                          Number(latestPayroll.allowances || 0) -
                          Number(latestPayroll.deductions || 0),
                    ).toLocaleString()}
                  </strong>
                  <span>{latestPayroll.status || "Recorded"}</span>
                </div>
              ) : (
                <p className="ep-empty">No payroll records available.</p>
              )}
            </section>
          </div>
        </>
      )}

      {activeTab === "My Profile" && (
        <section className="ep-panel">
          <div className="ep-panel-heading">
            <div>
              <h3>Personal & Employment Profile</h3>
              <p>Your saved employee information</p>
            </div>
          </div>
          <div className="ep-profile-grid">
            {[
              ["Employee Name", employeeName],
              ["Email", employee?.email],
              ["Phone", employee?.phone],
              ["Department", employee?.department],
              ["Designation", employee?.jobTitle || employee?.designation],
              ["Employment Type", employee?.employmentType || employee?.type],
              ["Country", employee?.country],
              ["Currency", employee?.currency],
            ].map(([label, value]) => (
              <div className="ep-profile-field" key={label}>
                <span>{label}</span>
                <strong>{value || "Not provided"}</strong>
              </div>
            ))}
          </div>
          <p className="ep-note">
            Profile updates are managed by your administrator.
          </p>
        </section>
      )}

      {activeTab === "Attendance" && (
        <section className="ep-panel">
          <div className="ep-panel-heading">
            <div>
              <h3>My Attendance</h3>
              <p>Your recorded attendance history</p>
            </div>
          </div>
          <div className="ep-table-wrap">
            <table className="ep-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {myAttendance.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="ep-empty">
                      No attendance records found.
                    </td>
                  </tr>
                ) : (
                  myAttendance.map((item) => (
                    <tr key={item.id}>
                      <td>{item.date}</td>
                      <td>{item.status}</td>
                      <td>{item.checkIn || "—"}</td>
                      <td>{item.checkOut || "—"}</td>
                      <td>{item.notes || "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === "Leave" && (
        <section className="ep-panel">
          <div className="ep-panel-heading">
            <div>
              <h3>My Leave Requests</h3>
              <p>Submit a request and follow its approval status</p>
            </div>
            <button
              className="ep-primary-btn"
              onClick={() => setShowLeaveForm(!showLeaveForm)}
            >
              {showLeaveForm ? "Close Form" : "+ Request Leave"}
            </button>
          </div>

          {showLeaveForm && (
            <form className="ep-leave-form" onSubmit={submitLeave}>
              <label>
                Leave Type
                <select
                  value={leaveForm.type}
                  onChange={(event) =>
                    setLeaveForm({ ...leaveForm, type: event.target.value })
                  }
                >
                  <option>Casual</option>
                  <option>Sick</option>
                  <option>Annual</option>
                  <option>Unpaid</option>
                  <option>Personal</option>
                </select>
              </label>
              <label>
                Start Date
                <input
                  type="date"
                  required
                  value={leaveForm.startDate}
                  onChange={(event) =>
                    setLeaveForm({
                      ...leaveForm,
                      startDate: event.target.value,
                    })
                  }
                />
              </label>
              <label>
                End Date
                <input
                  type="date"
                  required
                  value={leaveForm.endDate}
                  onChange={(event) =>
                    setLeaveForm({ ...leaveForm, endDate: event.target.value })
                  }
                />
              </label>
              <label className="ep-full-width">
                Reason
                <textarea
                  rows="3"
                  value={leaveForm.reason}
                  onChange={(event) =>
                    setLeaveForm({ ...leaveForm, reason: event.target.value })
                  }
                  placeholder="Enter the reason for your leave..."
                />
              </label>
              <button type="submit" className="ep-primary-btn">
                Submit Request
              </button>
            </form>
          )}

          <div className="ep-table-wrap">
            <table className="ep-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th>Reason</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {myLeaves.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="ep-empty">
                      No leave requests found.
                    </td>
                  </tr>
                ) : (
                  myLeaves.map((item) => (
                    <tr key={item.id}>
                      <td>{item.type || item.leaveType}</td>
                      <td>{item.startDate}</td>
                      <td>{item.endDate}</td>
                      <td>{item.reason || "—"}</td>
                      <td>
                        <span
                          className={`ep-pill ${String(item.status).toLowerCase()}`}
                        >
                          {item.status || "Pending"}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === "Payroll" && (
        <section className="ep-panel">
          <div className="ep-panel-heading">
            <div>
              <h3>My Payroll History</h3>
              <p>Review your recorded salary information</p>
            </div>
          </div>
          <div className="ep-table-wrap">
            <table className="ep-table">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Basic Salary</th>
                  <th>Bonus</th>
                  <th>Deductions</th>
                  <th>Net Salary</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {myPayroll.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="ep-empty">
                      No payroll records found.
                    </td>
                  </tr>
                ) : (
                  myPayroll.map((item) => {
                    const net = Number(
                      item.netSalary ??
                        Number(item.basicSalary || 0) +
                          Number(item.bonus || 0) +
                          Number(item.allowances || 0) -
                          Number(item.deductions || 0),
                    );
                    return (
                      <tr key={item.id}>
                        <td>{item.month || item.paymentDate || "—"}</td>
                        <td>
                          {item.currency || ""}{" "}
                          {Number(item.basicSalary || 0).toLocaleString()}
                        </td>
                        <td>
                          {Number(
                            item.bonus || item.allowances || 0,
                          ).toLocaleString()}
                        </td>
                        <td>{Number(item.deductions || 0).toLocaleString()}</td>
                        <td>
                          <strong>
                            {item.currency || ""} {net.toLocaleString()}
                          </strong>
                        </td>
                        <td>{item.status || "—"}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === "Performance" && (
        <section className="ep-panel">
          <div className="ep-panel-heading">
            <div>
              <h3>My Performance Reviews</h3>
              <p>View your review scores and manager feedback</p>
            </div>
          </div>
          {myPerformance.length === 0 ? (
            <p className="ep-empty">No performance reviews available.</p>
          ) : (
            myPerformance.map((item) => (
              <article className="ep-review-card" key={item.id}>
                <div className="ep-review-top">
                  <strong>{item.period || "Performance Review"}</strong>
                  <span>{item.reviewDate}</span>
                </div>
                <div className="ep-review-score">{getScore(item)}%</div>
                <div className="ep-score-grid">
                  <span>Productivity: {item.productivity}%</span>
                  <span>Quality: {item.quality}%</span>
                  <span>Attendance: {item.attendance}%</span>
                  <span>Communication: {item.communication}%</span>
                </div>
                <p>
                  <strong>Goals:</strong> {item.goals || "No goals recorded."}
                </p>
                <p>
                  <strong>Feedback:</strong>{" "}
                  {item.feedback || "No feedback recorded."}
                </p>
                <span className="ep-pill">{item.status}</span>
              </article>
            ))
          )}
        </section>
      )}

      {activeTab === "Documents" && (
        <section className="ep-panel">
          <div className="ep-panel-heading">
            <div>
              <h3>My Documents</h3>
              <p>Employee documents associated with your record</p>
            </div>
          </div>
          {myDocuments.length === 0 ? (
            <p className="ep-empty">
              No employee-specific documents found. Documents must be linked to
              your employee ID to appear here.
            </p>
          ) : (
            myDocuments.map((item) => (
              <div className="ep-list-row" key={item.id}>
                <div>
                  <strong>
                    {item.name ||
                      item.title ||
                      item.fileName ||
                      "Employee Document"}
                  </strong>
                  <small>{item.category || item.type || "Document"}</small>
                </div>
                <span>{item.status || "Available"}</span>
              </div>
            ))
          )}
        </section>
      )}

      <footer className="ep-footer">
        VirtualEases Employee Workspace · Internal preview
      </footer>
    </div>
  );
}

export default EmployeePortal;
