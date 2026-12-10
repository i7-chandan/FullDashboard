import React, { useState } from 'react';
import { ShieldCheck, Lock, Mail, User as UserIcon, Phone, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const AuthView: React.FC = () => {
  const { needsSetup, setupAdmin, login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (needsSetup) {
        await setupAdmin({
          name: name.trim(),
          email: email.trim(),
          password,
          password_confirmation: passwordConfirm,
        });
      } else if (mode === 'register') {
        await register({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          password,
          password_confirmation: passwordConfirm,
        });
      } else {
        await login(email.trim(), password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <div className="hidden w-5/12 flex-col justify-between bg-slate-900 p-10 text-white lg:flex">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600 text-lg font-bold tracking-tight">
              VE
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight">VirtualEases</p>
              <p className="text-xs text-slate-400">Business Operations & ERP Suite</p>
            </div>
          </div>
          <h1 className="mt-12 text-3xl font-bold leading-tight tracking-tight text-white">
            Unified operations for clients, talent, and finance.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            Manage client retainers, virtual assistant teams, time tracking, invoicing, payroll, and analytics from a single role-secured workspace.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4 border-t border-slate-800 pt-6 text-xs text-slate-400">
          <div>
            <p className="font-semibold text-slate-200">Role-Based Access</p>
            <p className="mt-1">Granular module permissions across Super Admin, Admin, Manager, Employee, and Client roles.</p>
          </div>
          <div>
            <p className="font-semibold text-slate-200">Token-Secured API</p>
            <p className="mt-1">Laravel Sanctum & SQLite-backed persistence with scrypt password hashing.</p>
          </div>
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
          {needsSetup ? (
            <div className="mb-6">
              <div className="mb-3 inline-flex items-center gap-2 rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                <ShieldCheck size={14} />
                Initial Workspace Setup
              </div>
              <h2 className="text-xl font-bold text-slate-900">Create Super Admin Account</h2>
              <p className="mt-1 text-sm text-slate-500">
                No administrator exists yet. Set up your primary Super Admin credentials to unlock VirtualEases.
              </p>
            </div>
          ) : (
            <div className="mb-6">
              <div className="mb-5 flex rounded-lg border border-slate-200 bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                  className={`flex-1 rounded-md py-2 text-sm font-medium transition ${
                    mode === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                  }}
                  className={`flex-1 rounded-md py-2 text-sm font-medium transition ${
                    mode === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Create Account
                </button>
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                {mode === 'login' ? 'Sign in to VirtualEases' : 'Register Team Account'}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {mode === 'login'
                  ? 'Enter your workspace email and password.'
                  : 'New accounts start with Employee workspace access.'}
              </p>
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {(needsSetup || mode === 'register') && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon size={16} className="absolute top-3 left-3 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Jordan Rivera"
                    className="w-full rounded-lg border border-slate-200 py-2.5 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-blue-600"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Email Address
              </label>
              <div className="relative">
                <Mail size={16} className="absolute top-3 left-3 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full rounded-lg border border-slate-200 py-2.5 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-blue-600"
                />
              </div>
            </div>

            {!needsSetup && mode === 'register' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Phone (Optional)
                </label>
                <div className="relative">
                  <Phone size={16} className="absolute top-3 left-3 text-slate-400" />
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 555 0100"
                    className="w-full rounded-lg border border-slate-200 py-2.5 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-blue-600"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Password
              </label>
              <div className="relative">
                <Lock size={16} className="absolute top-3 left-3 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={needsSetup || mode === 'register' ? 'Min 8 chars, upper/lower & number' : 'Enter password'}
                  className="w-full rounded-lg border border-slate-200 py-2.5 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-blue-600"
                />
              </div>
            </div>

            {(needsSetup || mode === 'register') && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock size={16} className="absolute top-3 left-3 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={passwordConfirm}
                    onChange={(e) => setPasswordConfirm(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full rounded-lg border border-slate-200 py-2.5 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-blue-600"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              <span>
                {submitting
                  ? 'Please wait...'
                  : needsSetup
                  ? 'Complete Admin Setup'
                  : mode === 'register'
                  ? 'Create Account'
                  : 'Sign In'}
              </span>
              <ArrowRight size={16} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
