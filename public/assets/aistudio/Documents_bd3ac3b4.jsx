import { useEffect, useMemo, useRef, useState } from "react";
import "./Documents.css";

const STORAGE_KEY = "virtualeases_documents";

const initialDocuments = [
  {
    id: 1,
    name: "Client Service Agreement",
    category: "Contracts",
    client: "Global Solutions",
    project: "Website Management",
    fileName: "service-agreement.pdf",
    fileType: "PDF",
    fileSize: "245 KB",
    uploadDate: "2026-12-01",
    dataUrl: "",
  },
  {
    id: 2,
    name: "Monthly Performance Report",
    category: "Reports",
    client: "Bright Marketing",
    project: "Data Entry Operations",
    fileName: "monthly-report.xlsx",
    fileType: "Excel",
    fileSize: "128 KB",
    uploadDate: "2026-12-02",
    dataUrl: "",
  },
];

const categories = [
  "Contracts",
  "Invoices",
  "Reports",
  "Client Documents",
  "Employee Documents",
  "Project Files",
  "Other",
];

function Documents() {
  const [documents, setDocuments] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : initialDocuments;
    } catch {
      return initialDocuments;
    }
  });

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    name: "",
    category: "Client Documents",
    client: "",
    project: "",
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(documents));
    } catch {
      alert("Browser storage is full. Please remove some large files.");
    }
  }, [documents]);

  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      const matchesSearch =
        `${doc.name} ${doc.client} ${doc.project} ${doc.fileName}`
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchesCategory =
        categoryFilter === "All" || doc.category === categoryFilter;

      return matchesSearch && matchesCategory;
    });
  }, [documents, search, categoryFilter]);

  const totalSize = documents.reduce(
    (total, doc) => total + (Number(doc.sizeBytes) || 0),
    0,
  );

  const formatSize = (bytes) => {
    if (!bytes) return "0 KB";
    if (bytes < 1024 * 1024) {
      return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const getFileType = (fileName) => {
    const extension = fileName.split(".").pop().toLowerCase();

    if (extension === "pdf") return "PDF";
    if (["doc", "docx"].includes(extension)) return "Word";
    if (["xls", "xlsx", "csv"].includes(extension)) return "Excel";
    if (["png", "jpg", "jpeg", "webp"].includes(extension)) return "Image";
    if (["txt"].includes(extension)) return "Text";

    return extension.toUpperCase() || "File";
  };

  const openAddModal = () => {
    setEditingId(null);
    setSelectedFile(null);
    setForm({
      name: "",
      category: "Client Documents",
      client: "",
      project: "",
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
    setShowModal(true);
  };

  const openEditModal = (doc) => {
    setEditingId(doc.id);
    setSelectedFile(null);
    setForm({
      name: doc.name,
      category: doc.category,
      client: doc.client,
      project: doc.project,
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
    setShowModal(true);
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert("Please choose a file smaller than 2 MB for browser storage.");
      event.target.value = "";
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!form.name.trim()) {
      alert("Please enter a document name.");
      return;
    }

    if (!editingId && !selectedFile) {
      alert("Please select a file to upload.");
      return;
    }

    const saveDocument = (dataUrl = "") => {
      const oldDocument = documents.find((doc) => doc.id === editingId);

      const updatedDocument = {
        id: editingId || Date.now(),
        name: form.name.trim(),
        category: form.category,
        client: form.client.trim(),
        project: form.project.trim(),
        fileName: selectedFile?.name || oldDocument?.fileName || "",
        fileType: selectedFile
          ? getFileType(selectedFile.name)
          : oldDocument?.fileType || "File",
        fileSize: selectedFile
          ? formatSize(selectedFile.size)
          : oldDocument?.fileSize || "0 KB",
        sizeBytes: selectedFile?.size || oldDocument?.sizeBytes || 0,
        uploadDate: selectedFile
          ? new Date().toISOString().slice(0, 10)
          : oldDocument?.uploadDate || new Date().toISOString().slice(0, 10),
        dataUrl: selectedFile ? dataUrl : oldDocument?.dataUrl || "",
      };

      setDocuments((current) =>
        editingId
          ? current.map((doc) => (doc.id === editingId ? updatedDocument : doc))
          : [updatedDocument, ...current],
      );

      setShowModal(false);
      setSelectedFile(null);
      setEditingId(null);
    };

    if (selectedFile) {
      const reader = new FileReader();
      reader.onload = () => saveDocument(reader.result);
      reader.onerror = () => alert("Unable to read this file.");
      reader.readAsDataURL(selectedFile);
    } else {
      saveDocument();
    }
  };

  const deleteDocument = (id) => {
    if (window.confirm("Are you sure you want to delete this document?")) {
      setDocuments((current) => current.filter((doc) => doc.id !== id));
    }
  };

  const downloadDocument = (doc) => {
    if (!doc.dataUrl) {
      alert("This is a sample record. Please upload the actual file.");
      return;
    }

    const link = document.createElement("a");
    link.href = doc.dataUrl;
    link.download = doc.fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const previewDocument = (doc) => {
    if (!doc.dataUrl) {
      alert("This is a sample record. Please upload the actual file.");
      return;
    }

    const newWindow = window.open();
    if (newWindow) {
      newWindow.document.write(
        `<iframe src="${doc.dataUrl}" style="width:100%;height:100%;border:0"></iframe>`,
      );
    } else {
      alert("Please allow pop-ups to preview this document.");
    }
  };

  const exportCSV = () => {
    const headers = [
      "Document Name",
      "Category",
      "Client",
      "Project",
      "File Name",
      "File Type",
      "File Size",
      "Upload Date",
    ];

    const rows = documents.map((doc) => [
      doc.name,
      doc.category,
      doc.client,
      doc.project,
      doc.fileName,
      doc.fileType,
      doc.fileSize,
      doc.uploadDate,
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "virtualeases_documents.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="documents-page">
      <header className="documents-header">
        <div>
          <span className="documents-eyebrow">FILE MANAGEMENT</span>
          <h1>Documents</h1>
          <p>Organize and manage your business documents in one place.</p>
        </div>

        <div className="documents-header-actions">
          <button className="documents-export-btn" onClick={exportCSV}>
            ↓ Export CSV
          </button>
          <button className="documents-add-btn" onClick={openAddModal}>
            + Upload Document
          </button>
        </div>
      </header>

      <section className="documents-stats">
        <article className="document-stat-card">
          <span>Total Documents</span>
          <h2>{documents.length}</h2>
          <small>All stored records</small>
        </article>
        <article className="document-stat-card">
          <span>Categories</span>
          <h2>{new Set(documents.map((doc) => doc.category)).size}</h2>
          <small>Categories in use</small>
        </article>
        <article className="document-stat-card">
          <span>Storage Used</span>
          <h2>{formatSize(totalSize)}</h2>
          <small>Uploaded file sizes</small>
        </article>
      </section>

      <section className="documents-toolbar">
        <input
          type="search"
          placeholder="Search documents, clients or projects..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
        >
          <option value="All">All Categories</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </section>

      <section className="documents-table-wrapper">
        <table className="documents-table">
          <thead>
            <tr>
              <th>Document</th>
              <th>Category</th>
              <th>Client / Project</th>
              <th>File Size</th>
              <th>Upload Date</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredDocuments.length === 0 ? (
              <tr>
                <td colSpan="6" className="documents-empty">
                  No documents found. Upload your first document.
                </td>
              </tr>
            ) : (
              filteredDocuments.map((doc) => (
                <tr key={doc.id}>
                  <td>
                    <div className="document-name-cell">
                      <span className="document-file-icon">
                        {doc.fileType === "PDF"
                          ? "PDF"
                          : doc.fileType === "Image"
                            ? "IMG"
                            : doc.fileType === "Excel"
                              ? "XLS"
                              : doc.fileType === "Word"
                                ? "DOC"
                                : "FILE"}
                      </span>
                      <div>
                        <strong>{doc.name}</strong>
                        <small>{doc.fileName}</small>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="document-category">{doc.category}</span>
                  </td>
                  <td>
                    <strong>{doc.client || "—"}</strong>
                    <small className="document-project">
                      {doc.project || "No project"}
                    </small>
                  </td>
                  <td>{doc.fileSize}</td>
                  <td>{doc.uploadDate}</td>
                  <td>
                    <div className="document-actions">
                      <button onClick={() => previewDocument(doc)}>View</button>
                      <button onClick={() => downloadDocument(doc)}>
                        Download
                      </button>
                      <button onClick={() => openEditModal(doc)}>Edit</button>
                      <button
                        className="document-delete-btn"
                        onClick={() => deleteDocument(doc.id)}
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
      </section>

      {showModal && (
        <div
          className="document-modal-overlay"
          onClick={(event) => {
            if (event.target === event.currentTarget) setShowModal(false);
          }}
        >
          <form className="document-modal" onSubmit={handleSubmit}>
            <div className="document-modal-header">
              <div>
                <h2>{editingId ? "Edit Document" : "Upload Document"}</h2>
                <p>
                  {editingId
                    ? "Update document details."
                    : "Add a file and organize its details."}
                </p>
              </div>
              <button
                type="button"
                className="document-close-btn"
                onClick={() => setShowModal(false)}
              >
                ×
              </button>
            </div>

            <div className="document-form-grid">
              <label>
                Document Name *
                <input
                  required
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  placeholder="Enter document name"
                />
              </label>

              <label>
                Category *
                <select
                  value={form.category}
                  onChange={(event) =>
                    setForm({ ...form, category: event.target.value })
                  }
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Client Name
                <input
                  value={form.client}
                  onChange={(event) =>
                    setForm({ ...form, client: event.target.value })
                  }
                  placeholder="Enter client name"
                />
              </label>

              <label>
                Project Name
                <input
                  value={form.project}
                  onChange={(event) =>
                    setForm({ ...form, project: event.target.value })
                  }
                  placeholder="Enter project name"
                />
              </label>
            </div>

            <label className="document-file-label">
              {editingId ? "Replace File (optional)" : "Select File *"}
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.png,.jpg,.jpeg,.webp,.txt"
                required={!editingId}
                onChange={handleFileChange}
              />
              <small>Maximum file size: 2 MB per file</small>
            </label>

            {selectedFile && (
              <p className="document-selected-file">
                Selected: {selectedFile.name} ({formatSize(selectedFile.size)})
              </p>
            )}

            <div className="document-form-actions">
              <button
                type="button"
                className="document-cancel-btn"
                onClick={() => setShowModal(false)}
              >
                Cancel
              </button>
              <button type="submit" className="document-save-btn">
                {editingId ? "Save Changes" : "Upload Document"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default Documents;
