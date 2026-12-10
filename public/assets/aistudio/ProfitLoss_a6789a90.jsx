import { useEffect, useMemo, useState } from "react";
import "./ProfitLoss.css";

const PAYMENT_KEY = "virtualeases_payments";
const EXPENSE_KEY = "virtualeases_expenses";

const readStorage = (key) => {
  try {
    const saved = localStorage.getItem(key);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const formatMoney = (amount, currency) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);

const getMonth = (date) => (date || "").slice(0, 7);

function ProfitLoss() {
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [period, setPeriod] = useState("all");
  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toISOString().slice(0, 7),
  );

  useEffect(() => {
    const loadData = () => {
      setPayments(readStorage(PAYMENT_KEY));
      setExpenses(readStorage(EXPENSE_KEY));
    };

    loadData();

    const handleFocus = () => loadData();
    window.addEventListener("focus", handleFocus);

    return () => window.removeEventListener("focus", handleFocus);
  }, []);

  const availableMonths = useMemo(() => {
    const months = [
      ...payments.map((item) => getMonth(item.date)),
      ...expenses.map((item) => getMonth(item.date)),
    ].filter(Boolean);

    return [...new Set(months)].sort().reverse();
  }, [payments, expenses]);

  const filteredPayments = useMemo(() => {
    return payments.filter((item) => {
      if (item.status !== "Completed") return false;
      if (period === "month") return getMonth(item.date) === selectedMonth;

      if (period === "year") {
        return item.date?.startsWith(String(new Date().getFullYear()));
      }

      return true;
    });
  }, [payments, period, selectedMonth]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter((item) => {
      if (period === "month") return getMonth(item.date) === selectedMonth;

      if (period === "year") {
        return item.date?.startsWith(String(new Date().getFullYear()));
      }

      return true;
    });
  }, [expenses, period, selectedMonth]);

  const calculate = (items, currency) =>
    items
      .filter((item) => item.currency === currency)
      .reduce((total, item) => total + Number(item.amount || 0), 0);

  const usdRevenue = calculate(filteredPayments, "USD");
  const inrRevenue = calculate(filteredPayments, "INR");

  const usdExpenses = calculate(filteredExpenses, "USD");
  const inrExpenses = calculate(filteredExpenses, "INR");

  const usdProfit = usdRevenue - usdExpenses;
  const inrProfit = inrRevenue - inrExpenses;

  const usdMargin = usdRevenue > 0 ? (usdProfit / usdRevenue) * 100 : 0;

  const inrMargin = inrRevenue > 0 ? (inrProfit / inrRevenue) * 100 : 0;

  const totalRevenueCount = filteredPayments.length;
  const totalExpenseCount = filteredExpenses.length;

  const monthlyData = useMemo(() => {
    const months = availableMonths.slice(0, 6).reverse();

    return months.map((month) => {
      const monthPayments = filteredPayments.filter(
        (item) => getMonth(item.date) === month,
      );

      const monthExpenses = filteredExpenses.filter(
        (item) => getMonth(item.date) === month,
      );

      return {
        month,
        usdRevenue: calculate(monthPayments, "USD"),
        usdExpenses: calculate(monthExpenses, "USD"),
        inrRevenue: calculate(monthPayments, "INR"),
        inrExpenses: calculate(monthExpenses, "INR"),
      };
    });
  }, [availableMonths, filteredPayments, filteredExpenses]);

  const exportCSV = () => {
    const rows = [
      ["Profit & Loss Report"],
      [
        "Period",
        period === "all"
          ? "All Records"
          : period === "month"
            ? selectedMonth
            : "Current Year",
      ],
      [],
      ["Currency", "Revenue", "Expenses", "Net Profit", "Profit Margin"],
      ["USD", usdRevenue, usdExpenses, usdProfit, `${usdMargin.toFixed(2)}%`],
      ["INR", inrRevenue, inrExpenses, inrProfit, `${inrMargin.toFixed(2)}%`],
      [],
      [
        "Type",
        "Date",
        "Description",
        "Category",
        "Currency",
        "Amount",
        "Status",
      ],
      ...filteredPayments.map((item) => [
        "Revenue",
        item.date || "",
        item.client || "",
        item.method || "",
        item.currency || "",
        item.amount || 0,
        item.status || "",
      ]),
      ...filteredExpenses.map((item) => [
        "Expense",
        item.date || "",
        item.title || item.description || "",
        item.category || "",
        item.currency || "",
        item.amount || 0,
        item.status || "Recorded",
      ]),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "virtualeases-profit-loss.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="profit-loss-page">
      <div className="pl-header">
        <div>
          <span className="pl-eyebrow">FINANCIAL MANAGEMENT</span>
          <h1>Profit &amp; Loss</h1>
          <p>Monitor your business revenue, expenses and profitability.</p>
        </div>

        <button className="pl-export-button" onClick={exportCSV}>
          ↓ Export Report
        </button>
      </div>

      <div className="pl-filter-bar">
        <div>
          <label>Report Period</label>
          <select value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="all">All Records</option>
            <option value="month">Monthly</option>
            <option value="year">Current Year</option>
          </select>
        </div>

        {period === "month" && (
          <div>
            <label>Select Month</label>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
            />
          </div>
        )}
      </div>

      <div className="pl-section-heading">
        <div>
          <h2>Financial Overview</h2>
          <p>Revenue and expenses are calculated separately by currency.</p>
        </div>
      </div>

      <div className="pl-summary-grid">
        <article className="pl-card">
          <span>Total Revenue</span>
          <h3>{formatMoney(usdRevenue, "USD")}</h3>
          <p>{formatMoney(inrRevenue, "INR")} in INR</p>
        </article>

        <article className="pl-card">
          <span>Total Expenses</span>
          <h3>{formatMoney(usdExpenses, "USD")}</h3>
          <p>{formatMoney(inrExpenses, "INR")} in INR</p>
        </article>

        <article className="pl-card">
          <span>Net Profit / Loss</span>
          <h3 className={usdProfit >= 0 ? "pl-positive" : "pl-negative"}>
            {formatMoney(usdProfit, "USD")}
          </h3>
          <p className={inrProfit >= 0 ? "pl-positive" : "pl-negative"}>
            {formatMoney(inrProfit, "INR")} in INR
          </p>
        </article>

        <article className="pl-card">
          <span>Profit Margin</span>
          <h3>{usdMargin.toFixed(2)}%</h3>
          <p>{inrMargin.toFixed(2)}% in INR</p>
        </article>
      </div>

      <div className="pl-section-heading">
        <div>
          <h2>Currency Breakdown</h2>
          <p>Detailed profit and loss statement.</p>
        </div>
      </div>

      <div className="pl-table-wrapper">
        <table className="pl-table">
          <thead>
            <tr>
              <th>Financial Metric</th>
              <th>USD ($)</th>
              <th>INR (₹)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Total Revenue</td>
              <td>{formatMoney(usdRevenue, "USD")}</td>
              <td>{formatMoney(inrRevenue, "INR")}</td>
            </tr>
            <tr>
              <td>Total Expenses</td>
              <td>{formatMoney(usdExpenses, "USD")}</td>
              <td>{formatMoney(inrExpenses, "INR")}</td>
            </tr>
            <tr className="pl-total-row">
              <td>Net Profit / Loss</td>
              <td className={usdProfit >= 0 ? "pl-positive" : "pl-negative"}>
                {formatMoney(usdProfit, "USD")}
              </td>
              <td className={inrProfit >= 0 ? "pl-positive" : "pl-negative"}>
                {formatMoney(inrProfit, "INR")}
              </td>
            </tr>
            <tr>
              <td>Profit Margin</td>
              <td>{usdMargin.toFixed(2)}%</td>
              <td>{inrMargin.toFixed(2)}%</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="pl-section-heading">
        <div>
          <h2>Monthly Financial Activity</h2>
          <p>Revenue and expenses for the available months.</p>
        </div>
      </div>

      <div className="pl-month-grid">
        {monthlyData.length === 0 ? (
          <div className="pl-empty">
            No monthly financial records available.
          </div>
        ) : (
          monthlyData.map((item) => (
            <article className="pl-month-card" key={item.month}>
              <h3>{item.month}</h3>
              <div>
                <span>USD Revenue</span>
                <strong>{formatMoney(item.usdRevenue, "USD")}</strong>
              </div>
              <div>
                <span>USD Expenses</span>
                <strong>{formatMoney(item.usdExpenses, "USD")}</strong>
              </div>
              <div>
                <span>INR Revenue</span>
                <strong>{formatMoney(item.inrRevenue, "INR")}</strong>
              </div>
              <div>
                <span>INR Expenses</span>
                <strong>{formatMoney(item.inrExpenses, "INR")}</strong>
              </div>
              <div className="pl-month-profit">
                <span>USD Net Profit</span>
                <strong
                  className={
                    item.usdRevenue - item.usdExpenses >= 0
                      ? "pl-positive"
                      : "pl-negative"
                  }
                >
                  {formatMoney(item.usdRevenue - item.usdExpenses, "USD")}
                </strong>
              </div>
              <div className="pl-month-profit">
                <span>INR Net Profit</span>
                <strong
                  className={
                    item.inrRevenue - item.inrExpenses >= 0
                      ? "pl-positive"
                      : "pl-negative"
                  }
                >
                  {formatMoney(item.inrRevenue - item.inrExpenses, "INR")}
                </strong>
              </div>
            </article>
          ))
        )}
      </div>

      <div className="pl-footer-summary">
        <div>
          <strong>{totalRevenueCount}</strong>
          <span>Completed payment records</span>
        </div>
        <div>
          <strong>{totalExpenseCount}</strong>
          <span>Expense records</span>
        </div>
      </div>
    </div>
  );
}

export default ProfitLoss;
