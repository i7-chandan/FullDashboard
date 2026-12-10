import { useState } from "react";
import "./Settings.css";

const STORAGE_KEY = "virtualeases_settings";

const defaultSettings = {
  companyName: "VirtualEases",
  email: "info@virtualeases.com",
  phone: "",
  website: "https://virtualeases.com",
  address: "",
  logoUrl: "",
  country: "India",
  timezone: "Asia/Kolkata",
  language: "English",
  dateFormat: "DD/MM/YYYY",
  currency: "USD",
  taxName: "GST",
  taxRate: "18",
  invoicePrefix: "VE",
  paymentTerms: "15",
  fullName: "",
  jobTitle: "Administrator",
};

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return { ...defaultSettings, ...(saved || {}) };
  } catch {
    return { ...defaultSettings };
  }
}

function Settings() {
  const [settings, setSettings] = useState(loadSettings);
  const [activeTab, setActiveTab] = useState("company");
  const [message, setMessage] = useState("");

  const updateField = (field, value) => {
    setSettings((previous) => ({
      ...previous,
      [field]: value,
    }));
    setMessage("");
  };

  const saveSettings = (event) => {
    event.preventDefault();

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      setMessage("Settings saved successfully!");
    } catch {
      setMessage("Unable to save settings. Please try again.");
    }
  };

  const resetSettings = () => {
    if (window.confirm("Reset all settings to default values?")) {
      setSettings({ ...defaultSettings });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultSettings));
      setMessage("Settings reset successfully!");
    }
  };

  const tabs = [
    { id: "company", label: "Company Profile", icon: "▣" },
    { id: "general", label: "Regional Settings", icon: "⚙" },
    { id: "currency", label: "Currency & Finance", icon: "₹" },
    { id: "invoice", label: "Invoice & Tax", icon: "▤" },
    { id: "profile", label: "User Profile", icon: "♙" },
    { id: "data", label: "Data Management", icon: "▥" },
  ];

  return (
    <div className="settings-page">
      <div className="settings-header">
        <div>
          <span className="settings-eyebrow">PREFERENCES & CONFIGURATION</span>
          <h1>Business Settings</h1>
          <p>Manage your company, financial and regional preferences.</p>
        </div>
      </div>

      <div className="settings-layout">
        <aside className="settings-sidebar">
          <h3>SETTINGS MENU</h3>

          {tabs.map((tab) => (
            <button
              type="button"
              key={tab.id}
              className={`settings-tab ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => {
                setActiveTab(tab.id);
                setMessage("");
              }}
            >
              <span>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </aside>

        <form className="settings-content" onSubmit={saveSettings}>
          {activeTab === "company" && (
            <section>
              <div className="settings-section-heading">
                <h2>Company Profile</h2>
                <p>Manage your official business information.</p>
              </div>

              <div className="settings-form-grid">
                <label>
                  Company Name
                  <input
                    value={settings.companyName}
                    onChange={(e) => updateField("companyName", e.target.value)}
                    required
                  />
                </label>

                <label>
                  Business Email
                  <input
                    type="email"
                    value={settings.email}
                    onChange={(e) => updateField("email", e.target.value)}
                  />
                </label>

                <label>
                  Phone Number
                  <input
                    value={settings.phone}
                    onChange={(e) => updateField("phone", e.target.value)}
                    placeholder="Enter business phone"
                  />
                </label>

                <label>
                  Website
                  <input
                    type="url"
                    value={settings.website}
                    onChange={(e) => updateField("website", e.target.value)}
                  />
                </label>

                <label>
                  Country
                  <select
                    value={settings.country}
                    onChange={(e) => updateField("country", e.target.value)}
                  >
                    <option>India</option>
                    <option>United States</option>
                    <option>United Kingdom</option>
                    <option>Canada</option>
                    <option>Australia</option>
                    <option>United Arab Emirates</option>
                    <option>Germany</option>
                    <option>France</option>
                    <option>Other</option>
                  </select>
                </label>

                <label>
                  Company Logo URL
                  <input
                    type="url"
                    value={settings.logoUrl}
                    onChange={(e) => updateField("logoUrl", e.target.value)}
                    placeholder="https://example.com/logo.png"
                  />
                </label>

                <label className="settings-full-width">
                  Business Address
                  <textarea
                    rows="3"
                    value={settings.address}
                    onChange={(e) => updateField("address", e.target.value)}
                    placeholder="Enter company address"
                  />
                </label>
              </div>

              {settings.logoUrl && (
                <div className="settings-info">
                  <strong>Logo Preview</strong>
                  <p>
                    <img
                      src={settings.logoUrl}
                      alt="Company logo preview"
                      style={{
                        maxWidth: "160px",
                        maxHeight: "80px",
                        objectFit: "contain",
                      }}
                    />
                  </p>
                </div>
              )}
            </section>
          )}

          {activeTab === "general" && (
            <section>
              <div className="settings-section-heading">
                <h2>Regional Settings</h2>
                <p>Configure language, timezone and date preferences.</p>
              </div>

              <div className="settings-form-grid">
                <label>
                  Language
                  <select
                    value={settings.language}
                    onChange={(e) => updateField("language", e.target.value)}
                  >
                    <option>English</option>
                    <option>Hindi</option>
                    <option>French</option>
                    <option>German</option>
                    <option>Spanish</option>
                    <option>Arabic</option>
                  </select>
                </label>

                <label>
                  Timezone
                  <select
                    value={settings.timezone}
                    onChange={(e) => updateField("timezone", e.target.value)}
                  >
                    <option value="Asia/Kolkata">India (IST)</option>
                    <option value="Europe/London">London</option>
                    <option value="America/New_York">New York</option>
                    <option value="America/Los_Angeles">Los Angeles</option>
                    <option value="America/Chicago">Chicago</option>
                    <option value="Europe/Paris">Paris</option>
                    <option value="Europe/Berlin">Berlin</option>
                    <option value="Australia/Sydney">Sydney</option>
                    <option value="Asia/Dubai">Dubai</option>
                    <option value="UTC">UTC</option>
                  </select>
                </label>

                <label>
                  Date Format
                  <select
                    value={settings.dateFormat}
                    onChange={(e) => updateField("dateFormat", e.target.value)}
                  >
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  </select>
                </label>
              </div>

              <div className="settings-info">
                These are saved preferences. They do not automatically translate
                the entire application or change existing records.
              </div>
            </section>
          )}

          {activeTab === "currency" && (
            <section>
              <div className="settings-section-heading">
                <h2>Currency & Finance</h2>
                <p>Choose your preferred default business currency.</p>
              </div>

              <div className="settings-form-grid">
                <label>
                  Default Currency
                  <select
                    value={settings.currency}
                    onChange={(e) => updateField("currency", e.target.value)}
                  >
                    <option value="USD">USD — US Dollar ($)</option>
                    <option value="INR">INR — Indian Rupee (₹)</option>
                    <option value="GBP">GBP — British Pound (£)</option>
                    <option value="EUR">EUR — Euro (€)</option>
                  </select>
                </label>
              </div>

              <div className="settings-info">
                Existing invoices, payments and financial records retain their
                own currency. This preference does not convert currencies or
                update existing records.
              </div>
            </section>
          )}

          {activeTab === "invoice" && (
            <section>
              <div className="settings-section-heading">
                <h2>Invoice & Tax Settings</h2>
                <p>Configure default invoice and tax preferences.</p>
              </div>

              <div className="settings-form-grid">
                <label>
                  Invoice Prefix
                  <input
                    value={settings.invoicePrefix}
                    onChange={(e) =>
                      updateField("invoicePrefix", e.target.value)
                    }
                    maxLength="10"
                    required
                  />
                </label>

                <label>
                  Default Payment Terms
                  <select
                    value={settings.paymentTerms}
                    onChange={(e) =>
                      updateField("paymentTerms", e.target.value)
                    }
                  >
                    <option value="7">7 Days</option>
                    <option value="15">15 Days</option>
                    <option value="30">30 Days</option>
                    <option value="45">45 Days</option>
                    <option value="60">60 Days</option>
                  </select>
                </label>

                <label>
                  Tax Name
                  <select
                    value={settings.taxName}
                    onChange={(e) => updateField("taxName", e.target.value)}
                  >
                    <option value="GST">GST</option>
                    <option value="VAT">VAT</option>
                    <option value="Sales Tax">Sales Tax</option>
                    <option value="Other">Other</option>
                    <option value="None">No Tax</option>
                  </select>
                </label>

                <label>
                  Default Tax Rate (%)
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={settings.taxRate}
                    onChange={(e) => updateField("taxRate", e.target.value)}
                  />
                </label>
              </div>

              <div className="settings-info">
                Tax settings are saved as defaults only. They do not
                automatically calculate tax in your invoice module yet. Confirm
                applicable tax rates with a qualified tax professional.
              </div>
            </section>
          )}

          {activeTab === "profile" && (
            <section>
              <div className="settings-section-heading">
                <h2>User Profile</h2>
                <p>Manage your administrator display information.</p>
              </div>

              <div className="settings-form-grid">
                <label>
                  Full Name
                  <input
                    value={settings.fullName}
                    onChange={(e) => updateField("fullName", e.target.value)}
                    placeholder="Enter your name"
                  />
                </label>

                <label>
                  Job Title
                  <input
                    value={settings.jobTitle}
                    onChange={(e) => updateField("jobTitle", e.target.value)}
                  />
                </label>
              </div>

              <div className="settings-info">
                This profile is currently stored locally. It is not an
                authenticated user account.
              </div>
            </section>
          )}

          {activeTab === "data" && (
            <section>
              <div className="settings-section-heading">
                <h2>Data Management</h2>
                <p>Understand how your application stores business records.</p>
              </div>

              <div className="settings-info">
                <strong>Browser storage</strong>
                <p>
                  Your current business records are stored in this browser using
                  localStorage. They are not synchronized with a cloud database
                  or another computer.
                </p>
              </div>

              <div className="settings-info">
                <strong>Backup recommendation</strong>
                <p>
                  Export your records from individual modules regularly. A
                  future database and backup system will provide more reliable
                  business data protection.
                </p>
              </div>

              <div className="settings-warning">
                Do not clear browser data unless you have backed up your
                business records.
              </div>

              <button
                type="button"
                className="settings-reset-button"
                onClick={resetSettings}
              >
                Reset Settings to Default
              </button>
            </section>
          )}

          <div className="settings-save-row">
            <span className="settings-message" role="status">
              {message}
            </span>

            <button type="submit" className="settings-save-button">
              Save Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Settings;
