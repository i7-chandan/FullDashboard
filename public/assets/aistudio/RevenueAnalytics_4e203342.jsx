import { useEffect, useMemo, useState } from "react";
import "./RevenueAnalytics.css";

const STORAGE_KEY = "virtualeases_payments";

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function loadPayments() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

function formatMoney(amount, currency) {
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount || 0);
}

function RevenueChart({ title, currency, data }) {
  const maxValue = Math.max(...data.map((item) => item.amount), 1);

  return (
    <section className="revenue-chart-card">
      <div className="revenue-chart-heading">
        <div>
          <h3>{title}</h3>
          <p>Completed revenue by month</p>
        </div>
        <span className={`currency-tag ${currency.toLowerCase()}`}>
          {currency}
        </span>
      </div>

      <div className="revenue-chart">
        {data.map((item) => (
          <div className="revenue-bar-column" key={item.month}>
            <div className="revenue-bar-value">
              {item.amount > 0 ? formatMoney(item.amount, currency) : ""}
            </div>
            <div className="revenue-bar-track">
              <div
                className={`revenue-bar ${currency.toLowerCase()}`}
                style={{
                  height: `${(item.amount / maxValue) * 100}%`,
                }}
                title={formatMoney(item.amount, currency)}
              />
            </div>
            <span className="revenue-month-label">
              {item.month.slice(0, 3)}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

function ClientRevenue({ payments, currency }) {
  const clients = {};

  payments
    .filter(
      (payment) =>
        payment.status === "Completed" && payment.currency === currency,
    )
    .forEach((payment) => {
      const name = payment.client || "Unknown client";
      clients[name] = (clients[name] || 0) + Number(payment.amount || 0);
    });

  const entries = Object.entries(clients).sort((a, b) => b[1] - a[1]);

  return (
    <section className="revenue-client-card">
      <h3>{currency} Revenue by Client</h3>

      {entries.length === 0 ? (
        <p className="revenue-empty">No completed payments yet.</p>
      ) : (
        entries.map(([name, amount]) => (
          <div className="client-revenue-row" key={name}>
            <span>{name}</span>
            <strong>{formatMoney(amount, currency)}</strong>
          </div>
        ))
      )}
    </section>
  );
}

export default function RevenueAnalytics() {
  const [payments, setPayments] = useState(loadPayments);
  const [selectedYear, setSelectedYear] = useState(
    String(new Date().getFullYear()),
  );
  const [selectedMonth, setSelectedMonth] = useState("All");

  useEffect(() => {
    setPayments(loadPayments());
  }, []);

  const years = useMemo(() => {
    const paymentYears = payments
      .map((payment) => payment.date?.slice(0, 4))
      .filter(Boolean);

    return [
      ...new Set([String(new Date().getFullYear()), ...paymentYears]),
    ].sort((a, b) => Number(b) - Number(a));
  }, [payments]);

  const filteredPayments = useMemo(() => {
    return payments.filter((payment) => {
      const yearMatches = payment.date?.slice(0, 4) === selectedYear;
      const monthMatches =
        selectedMonth === "All" ||
        Number(payment.date?.slice(5, 7)) === Number(selectedMonth);

      return yearMatches && monthMatches;
    });
  }, [payments, selectedYear, selectedMonth]);

  const getTotal = (currency, status) =>
    filteredPayments
      .filter(
        (payment) => payment.currency === currency && payment.status === status,
      )
      .reduce((total, payment) => total + Number(payment.amount || 0), 0);

  const chartData = (currency) =>
    months.map((month, index) => {
      const amount = payments
        .filter(
          (payment) =>
            payment.currency === currency &&
            payment.status === "Completed" &&
            payment.date?.slice(0, 4) === selectedYear &&
            (selectedMonth === "All" ||
              Number(payment.date?.slice(5, 7)) === Number(selectedMonth)) &&
            Number(payment.date?.slice(5, 7)) === index + 1,
        )
        .reduce((total, payment) => total + Number(payment.amount || 0), 0);

      return { month, amount };
    });

  const completedUSD = getTotal("USD", "Completed");
  const completedINR = getTotal("INR", "Completed");
  const pendingUSD = getTotal("USD", "Pending");
  const pendingINR = getTotal("INR", "Pending");

  return (
    <div className="revenue-analytics">
      <div className="revenue-page-header">
        <div>
          <span className="revenue-eyebrow">FINANCIAL OVERVIEW</span>
          <h1>Revenue Analytics</h1>
          <p>Track business revenue separately across USD and INR.</p>
        </div>

        <div className="revenue-filters">
          <select
            value={selectedYear}
            onChange={(event) => setSelectedYear(event.target.value)}
          >
            {years.map((year) => (
              <option value={year} key={year}>
                {year}
              </option>
            ))}
          </select>

          <select
            value={selectedMonth}
            onChange={(event) => setSelectedMonth(event.target.value)}
          >
            <option value="All">All Months</option>
            {months.map((month, index) => (
              <option value={String(index + 1)} key={month}>
                {month}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="revenue-stat-grid">
        <div className="revenue-stat-card">
          <span>Completed Revenue · USD</span>
          <strong>{formatMoney(completedUSD, "USD")}</strong>
          <small>Successfully received</small>
        </div>

        <div className="revenue-stat-card">
          <span>Completed Revenue · INR</span>
          <strong>{formatMoney(completedINR, "INR")}</strong>
          <small>Successfully received</small>
        </div>

        <div className="revenue-stat-card">
          <span>Pending Payments · USD</span>
          <strong>{formatMoney(pendingUSD, "USD")}</strong>
          <small>Awaiting payment</small>
        </div>

        <div className="revenue-stat-card">
          <span>Pending Payments · INR</span>
          <strong>{formatMoney(pendingINR, "INR")}</strong>
          <small>Awaiting payment</small>
        </div>
      </div>

      <div className="revenue-charts-grid">
        <RevenueChart
          title="USD Revenue Trend"
          currency="USD"
          data={chartData("USD")}
        />
        <RevenueChart
          title="INR Revenue Trend"
          currency="INR"
          data={chartData("INR")}
        />
      </div>

      <div className="revenue-client-grid">
        <ClientRevenue payments={filteredPayments} currency="USD" />
        <ClientRevenue payments={filteredPayments} currency="INR" />
      </div>

      <section className="revenue-transactions-card">
        <h3>Recent Transactions</h3>
        {filteredPayments.length === 0 ? (
          <p className="revenue-empty">
            No transactions found for this period.
          </p>
        ) : (
          <div className="revenue-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Transaction ID</th>
                  <th>Client</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {[...filteredPayments]
                  .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
                  .slice(0, 8)
                  .map((payment) => (
                    <tr key={payment.id}>
                      <td>{payment.transactionId || payment.id}</td>
                      <td>{payment.client}</td>
                      <td>{payment.date}</td>
                      <td>
                        {formatMoney(
                          Number(payment.amount || 0),
                          payment.currency,
                        )}
                      </td>
                      <td>
                        <span
                          className={`revenue-status ${String(payment.status).toLowerCase()}`}
                        >
                          {payment.status}
                        </span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
