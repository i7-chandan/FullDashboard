import React, { useCallback, useEffect, useState } from 'react';
import { Upload, Trash2, Eye, Download, X, FileText } from 'lucide-react';
import { documentsApi } from '../services/api';
import { useToast } from '../components/Toast';
import type { DocumentItem } from '../types/erp';

export const Documents: React.FC = () => {
  const { notify } = useToast();
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Contract');
  const [client, setClient] = useState('');

  const loadDocs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await documentsApi.list();
      setDocs(res.documents);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load documents.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadDocs();
  }, [loadDocs]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      notify('Maximum file size is 2 MB.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      try {
        await documentsApi.create({
          name: name.trim() || file.name,
          category,
          client: client.trim() || null,
          file_name: file.name,
          file_type: file.type || 'File',
          file_size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
          size_bytes: file.size,
          upload_date: new Date().toISOString().slice(0, 10),
          data_url: dataUrl,
        });
        setName('');
        setClient('');
        e.target.value = '';
        notify('Document uploaded.');
        await loadDocs();
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Upload failed.', 'error');
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Document Vault</h1>
        <p className="mt-1 text-sm text-slate-500">Store client contracts, onboarding SOPs, NDAs, and downloadable files (up to 2 MB).</p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Document title (optional)" className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
            <option value="Contract">Contract</option>
            <option value="SOP">SOP</option>
            <option value="NDA">NDA</option>
            <option value="Invoice Copy">Invoice Copy</option>
            <option value="General">General</option>
          </select>
          <input value={client} onChange={(e) => setClient(e.target.value)} placeholder="Client name (optional)" className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
            <Upload size={15} />
            <span>Upload File</span>
            <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.txt" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Document</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Size & Date</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Loading documents...</td></tr>
            ) : docs.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No documents uploaded yet.</td></tr>
            ) : (
              docs.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <FileText size={16} className="text-blue-600" />
                      <div>
                        <div className="font-semibold text-slate-900">{d.name}</div>
                        <div className="text-xs text-slate-400">{d.file_name}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-slate-700">{d.category}</td>
                  <td className="px-4 py-3.5 text-slate-600">{d.client || 'Internal'}</td>
                  <td className="px-4 py-3.5 text-xs tabular-nums text-slate-500">{d.file_size} · {d.upload_date}</td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex gap-1">
                      {d.data_url && (
                        <>
                          <button type="button" onClick={() => setPreviewDoc(d)} title="Preview" className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600"><Eye size={15} /></button>
                          <a href={d.data_url} download={d.file_name} title="Download" className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-600"><Download size={15} /></a>
                        </>
                      )}
                      <button type="button" onClick={() => void documentsApi.remove(d.id).then(loadDocs)} className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {previewDoc && previewDoc.data_url && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <h3 className="text-base font-bold text-slate-900">{previewDoc.name}</h3>
              <button type="button" onClick={() => setPreviewDoc(null)} className="rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <div className="flex-1 overflow-auto p-4">
              {previewDoc.data_url.startsWith('data:image/') ? (
                <img src={previewDoc.data_url} alt={previewDoc.name} className="mx-auto max-h-[70vh] rounded-lg" />
              ) : (
                <iframe title={previewDoc.name} src={previewDoc.data_url} className="h-[70vh] w-full rounded-lg border border-slate-200" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
