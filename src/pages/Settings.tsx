import React, { useEffect, useState } from 'react';
import { Save, RotateCcw, Lock } from 'lucide-react';
import { authApi, settingsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import type { CurrencyCode } from '../types/erp';

export const Settings: React.FC = () => {
  const { user, settings, refreshSettings, refreshUser } = useAuth();
  const { notify } = useToast();

  const [bizForm, setBizForm] = useState(settings);
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    job_title: user?.job_title || '',
    department: user?.department || '',
    phone: user?.phone || '',
  });
  const [pwForm, setPwForm] = useState({ current_password: '', password: '', password_confirmation: '' });

  useEffect(() => {
    setBizForm(settings);
  }, [settings]);

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        job_title: user.job_title || '',
        department: user.department || '',
        phone: user.phone || '',
      });
    }
  }, [user]);

  const saveBusinessSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await settingsApi.update({
        businessName: bizForm.businessName,
        businessEmail: bizForm.businessEmail,
        businessPhone: bizForm.businessPhone,
        businessAddress: bizForm.businessAddress,
        website: bizForm.website,
        gstTaxNumber: bizForm.gstTaxNumber,
        defaultCurrency: bizForm.defaultCurrency,
        taxRate: bizForm.taxRate,
        invoicePrefix: bizForm.invoicePrefix,
        paymentTerms: bizForm.paymentTerms,
      });
      await refreshSettings();
      notify('Organization settings updated.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save settings.', 'error');
    }
  };

  const resetBusinessSettings = async () => {
    try {
      await settingsApi.reset();
      await refreshSettings();
      notify('Settings restored to defaults.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to reset settings.', 'error');
    }
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await authApi.updateProfile(profileForm);
      await refreshUser();
      notify('Profile updated.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update profile.', 'error');
    }
  };

  const updatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwForm.password !== pwForm.password_confirmation) {
      notify('New password and confirmation do not match.', 'error');
      return;
    }
    try {
      await authApi.changePassword(pwForm);
      setPwForm({ current_password: '', password: '', password_confirmation: '' });
      notify('Password updated successfully.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update password.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Settings & Security</h1>
        <p className="mt-1 text-sm text-slate-500">Manage organization defaults, billing configuration, and your personal account security.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form onSubmit={saveBusinessSettings} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Organization & Billing Defaults</h2>
            <button type="button" onClick={() => void resetBusinessSettings()} className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800">
              <RotateCcw size={13} /> Reset Defaults
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Business Name</label>
              <input value={bizForm.businessName} onChange={(e) => setBizForm({ ...bizForm, businessName: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Business Email</label>
              <input type="email" value={bizForm.businessEmail} onChange={(e) => setBizForm({ ...bizForm, businessEmail: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Phone</label>
              <input value={bizForm.businessPhone} onChange={(e) => setBizForm({ ...bizForm, businessPhone: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Default Currency</label>
              <select value={bizForm.defaultCurrency} onChange={(e) => setBizForm({ ...bizForm, defaultCurrency: e.target.value as CurrencyCode })} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                <option value="USD">USD</option>
                <option value="INR">INR</option>
                <option value="GBP">GBP</option>
                <option value="EUR">EUR</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Invoice Prefix</label>
              <input value={bizForm.invoicePrefix} onChange={(e) => setBizForm({ ...bizForm, invoicePrefix: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Default Tax Rate (%)</label>
              <input value={bizForm.taxRate} onChange={(e) => setBizForm({ ...bizForm, taxRate: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Website</label>
              <input type="url" placeholder="https://example.com" value={bizForm.website} onChange={(e) => setBizForm({ ...bizForm, website: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">GST / Tax ID</label>
              <input value={bizForm.gstTaxNumber} onChange={(e) => setBizForm({ ...bizForm, gstTaxNumber: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600">Address</label>
              <input value={bizForm.businessAddress} onChange={(e) => setBizForm({ ...bizForm, businessAddress: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
          </div>
          <button type="submit" className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
            <Save size={15} /> Save Organization Settings
          </button>
        </form>

        <div className="space-y-6">
          <form onSubmit={saveProfile} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-bold text-slate-900">Your Profile</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Full Name</label>
                <input required value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Job Title</label>
                <input value={profileForm.job_title} onChange={(e) => setProfileForm({ ...profileForm, job_title: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Department</label>
                <input value={profileForm.department} onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Phone</label>
                <input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              </div>
            </div>
            <button type="submit" className="rounded-lg border border-slate-200 bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">
              Update Profile
            </button>
          </form>

          <form onSubmit={updatePassword} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Lock size={16} className="text-blue-600" /> Change Password
            </h2>
            <div className="space-y-3">
              <input type="password" required placeholder="Current password" value={pwForm.current_password} onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              <input type="password" required placeholder="New password (8+ chars, mixed case + num)" value={pwForm.password} onChange={(e) => setPwForm({ ...pwForm, password: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              <input type="password" required placeholder="Confirm new password" value={pwForm.password_confirmation} onChange={(e) => setPwForm({ ...pwForm, password_confirmation: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
              Update Password
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
