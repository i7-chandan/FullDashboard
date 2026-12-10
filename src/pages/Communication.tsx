import React, { useCallback, useEffect, useState } from 'react';
import { Send, Trash2, Mail } from 'lucide-react';
import { communicationsApi } from '../services/api';
import { useToast } from '../components/Toast';
import type { CommunicationMessage } from '../types/erp';

export const Communication: React.FC = () => {
  const { notify } = useToast();
  const [messages, setMessages] = useState<CommunicationMessage[]>([]);
  const [folder, setFolder] = useState<'Sent' | 'Inbox' | 'Drafts'>('Sent');
  const [form, setForm] = useState({ to_email: '', subject: '', message: '' });

  const loadData = useCallback(async () => {
    try {
      const res = await communicationsApi.list();
      setMessages(res.messages);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load messages.', 'error');
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const sendMessage = async (targetFolder: 'Sent' | 'Drafts') => {
    if (!form.to_email.trim() || !form.subject.trim() || !form.message.trim()) {
      notify('Recipient, subject, and message are required.', 'error');
      return;
    }
    try {
      await communicationsApi.create({ ...form, folder: targetFolder });
      setForm({ to_email: '', subject: '', message: '' });
      notify(targetFolder === 'Sent' ? 'Message sent.' : 'Saved to drafts.');
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save message.', 'error');
    }
  };

  const visible = messages.filter((m) => m.folder === folder);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Communication Hub</h1>
        <p className="mt-1 text-sm text-slate-500">Log client emails, team announcements, and outreach drafts.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <h2 className="text-base font-bold text-slate-900">Compose Message</h2>
          <input type="email" value={form.to_email} onChange={(e) => setForm({ ...form, to_email: e.target.value })} placeholder="Recipient email" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          <input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Subject line" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          <textarea rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Write your message..." className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          <div className="flex gap-2">
            <button type="button" onClick={() => void sendMessage('Sent')} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-600 py-2 text-sm font-semibold text-white hover:bg-blue-700">
              <Send size={14} /> Send
            </button>
            <button type="button" onClick={() => void sendMessage('Drafts')} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Save Draft
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white lg:col-span-7">
          <div className="flex gap-2 border-b border-slate-200 p-3">
            {(['Sent', 'Inbox', 'Drafts'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFolder(f)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${folder === f ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                {f} ({messages.filter((m) => m.folder === f).length})
              </button>
            ))}
          </div>
          <div className="divide-y divide-slate-100">
            {visible.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">No messages in {folder}.</div>
            ) : (
              visible.map((m) => (
                <div key={m.id} className="flex items-start justify-between gap-3 p-4">
                  <div className="flex items-start gap-3">
                    <Mail size={16} className="mt-1 shrink-0 text-slate-400" />
                    <div>
                      <p className="text-sm font-bold text-slate-900">{m.subject}</p>
                      <p className="text-xs text-slate-500">To: {m.to_email}</p>
                      <p className="mt-1 text-sm text-slate-600">{m.message}</p>
                    </div>
                  </div>
                  <button type="button" onClick={() => void communicationsApi.remove(m.id).then(loadData)} className="rounded-md p-1.5 text-slate-400 hover:text-red-600">
                    <Trash2 size={15} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
