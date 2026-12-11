import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Phone,
  RotateCcw,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

type AuthMode = 'setup' | 'login' | 'register';

export const AuthView: React.FC = () => {
  const { needsSetup, requiresPasscode, statusError, retryStatus, setupAdmin, login, register } = useAuth();
  const [overrideMode, setOverrideMode] = useState<'login' | 'register' | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [adminPasscode, setAdminPasscode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showPasscode, setShowPasscode] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const activeMode: AuthMode = overrideMode ?? (needsSetup ? 'setup' : 'login');

  const passwordChecks = useMemo(
    () => ({
      length: password.length >= 8,
      upper: /[A-Z]/.test(password),
      lower: /[a-z]/.test(password),
      number: /\d/.test(password),
      match: password.length > 0 && password === passwordConfirm,
    }),
    [password, passwordConfirm]
  );

  const switchMode = (next: 'login' | 'register' | null) => {
    setOverrideMode(next);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (activeMode === 'setup' || activeMode === 'register') {
      if (!cleanName) {
        setError('Please enter your full name.');
        return;
      }
      if (!passwordChecks.length || !passwordChecks.upper || !passwordChecks.lower || !passwordChecks.number) {
        setError('Password must be at least 8 characters and include uppercase, lowercase, and a number.');
        return;
      }
      if (!passwordChecks.match) {
        setError('Passwords do not match.');
        return;
      }
      if (activeMode === 'setup' && requiresPasscode && !adminPasscode.trim()) {
        setError('Enter the admin setup passcode configured in Settings -> Secrets.');
        return;
      }
    } else if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      if (activeMode === 'setup') {
        await setupAdmin({
          name: cleanName,
          email: cleanEmail,
          password,
          password_confirmation: passwordConfirm,
          ...(requiresPasscode ? { admin_passcode: adminPasscode.trim() } : {}),
        });
      } else if (activeMode === 'register') {
        await register({
          name: cleanName,
          email: cleanEmail,
          phone: phone.trim() || undefined,
          password,
          password_confirmation: passwordConfirm,
        });
      } else {
        await login(cleanEmail, password);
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
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold tracking-tight">
              FHS
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight">FHS</p>
              <p className="text-xs text-slate-400">Business Operations &amp; ERP Suite</p>
            </div>
          </div>
          <h1 className="mt-12 text-3xl font-bold leading-tight tracking-tight text-white">
            Unified operations for clients, talent, and finance.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            Manage client retainers, virtual assistant teams, time tracking, invoicing, payroll, and printable financial statements from a single role-secured workspace.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4 border-t border-slate-800 pt-6 text-xs text-slate-400">
          <div>
            <p className="font-semibold text-slate-200">Role-Based Access</p>
            <p className="mt-1">
              Granular module permissions across Super Admin, Admin, Manager, Employee, and Client roles.
            </p>
          </div>
          <div>
            <p className="font-semibold text-slate-200">Protected Workspace</p>
            <p className="mt-1">
              Hashed credentials, session tokens verified on the server, and isolated role access.
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
          {statusError ? (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900">Unable to connect</h2>
              <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {statusError}
              </p>
              <button
                type="button"
                onClick={() => void retryStatus()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <RotateCcw size={15} />
                <span>Retry Connection</span>
              </button>
            </div>
          ) : (
            <>
              {activeMode === 'setup' ? (
                <div className="mb-6">
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-blue-700">
                    Initial Workspace Setup
                  </p>
                  <h2 className="text-xl font-bold text-slate-900">Create Super Admin Account</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    No administrator exists yet. Set up your primary Super Admin account to unlock all modules.
                  </p>
                </div>
              ) : (
                <div className="mb-6">
                  <div className="mb-5 flex rounded-lg border border-slate-200 bg-slate-50 p-1">
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className={`flex-1 rounded-md py-2 text-sm font-medium transition ${
                        activeMode === 'login'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode('register')}
                      className={`flex-1 rounded-md py-2 text-sm font-medium transition ${
                        activeMode === 'register'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Create Account
                    </button>
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {activeMode === 'login' ? 'Sign in to FHS' : 'Register Team Account'}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {activeMode === 'login'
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
                {(activeMode === 'setup' || activeMode === 'register') && (
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Full Name
                    </label>
                    <div className="relative">
                      <UserIcon size={16} className="absolute top-3 left-3 text-slate-400" />
                      <input
                        type="text"
                        required
                        autoComplete="name"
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
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.com"
                      className="w-full rounded-lg border border-slate-200 py-2.5 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-blue-600"
                    />
                  </div>
                </div>

                {activeMode === 'register' && (
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Phone (Optional)
                    </label>
                    <div className="relative">
                      <Phone size={16} className="absolute top-3 left-3 text-slate-400" />
                      <input
                        type="tel"
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+1 555 0100"
                        className="w-full rounded-lg border border-slate-200 py-2.5 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>
                )}

                {activeMode === 'setup' && requiresPasscode && (
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Admin Setup Passcode
                    </label>
                    <div className="relative">
                      <KeyRound size={16} className="absolute top-3 left-3 text-slate-400" />
                      <input
                        type={showPasscode ? 'text' : 'password'}
                        required
                        autoComplete="off"
                        value={adminPasscode}
                        onChange={(e) => setAdminPasscode(e.target.value)}
                        placeholder="Enter ADMIN_PASSCODE from Secrets"
                        className="w-full rounded-lg border border-slate-200 py-2.5 pr-10 pl-9 text-sm text-slate-900 outline-none focus:border-blue-600"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasscode((v) => !v)}
                        aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                        className="absolute top-2.5 right-2.5 rounded p-1 text-slate-400 hover:text-slate-700"
                      >
                        {showPasscode ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Matches the ADMIN_PASSCODE secret configured for this workspace.
                    </p>
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Password
                  </label>
                  <div className="relative">
                    <Lock size={16} className="absolute top-3 left-3 text-slate-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete={activeMode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        activeMode === 'login' ? 'Enter password' : 'Min 8 chars, upper/lower & number'
                      }
                      className="w-full rounded-lg border border-slate-200 py-2.5 pr-10 pl-9 text-sm text-slate-900 outline-none focus:border-blue-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute top-2.5 right-2.5 rounded p-1 text-slate-400 hover:text-slate-700"
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                {(activeMode === 'setup' || activeMode === 'register') && (
                  <>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                        Confirm Password
                      </label>
                      <div className="relative">
                        <Lock size={16} className="absolute top-3 left-3 text-slate-400" />
                        <input
                          type={showConfirm ? 'text' : 'password'}
                          required
                          autoComplete="new-password"
                          value={passwordConfirm}
                          onChange={(e) => setPasswordConfirm(e.target.value)}
                          placeholder="Re-enter password"
                          className="w-full rounded-lg border border-slate-200 py-2.5 pr-10 pl-9 text-sm text-slate-900 outline-none focus:border-blue-600"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirm((v) => !v)}
                          aria-label={showConfirm ? 'Hide confirmation' : 'Show confirmation'}
                          className="absolute top-2.5 right-2.5 rounded p-1 text-slate-400 hover:text-slate-700"
                        >
                          {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>

                    {password.length > 0 && (
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                        {[
                          { ok: passwordChecks.length, label: '8+ characters' },
                          { ok: passwordChecks.upper, label: 'Uppercase letter' },
                          { ok: passwordChecks.lower, label: 'Lowercase letter' },
                          { ok: passwordChecks.number, label: 'Contains number' },
                          { ok: passwordChecks.match, label: 'Passwords match' },
                        ].map((rule) => (
                          <span
                            key={rule.label}
                            className={`inline-flex items-center gap-1 ${
                              rule.ok ? 'text-emerald-700 font-medium' : 'text-slate-400'
                            }`}
                          >
                            <Check size={12} className={rule.ok ? 'opacity-100' : 'opacity-30'} />
                            {rule.label}
                          </span>
                        ))}
                      </div>
                    )}
                  </>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
                >
                  <span>
                    {submitting
                      ? 'Please wait...'
                      : activeMode === 'setup'
                        ? 'Complete Admin Setup'
                        : activeMode === 'register'
                          ? 'Create Account'
                          : 'Sign In'}
                  </span>
                  <ArrowRight size={16} />
                </button>
              </form>

              {needsSetup && (
                <div className="mt-5 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
                  {activeMode === 'setup' ? (
                    <span>
                      Joining as a team member instead?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('register')}
                        className="font-semibold text-blue-600 hover:underline"
                      >
                        Create team account
                      </button>
                      {' · '}
                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="font-semibold text-blue-600 hover:underline"
                      >
                        Sign in
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => switchMode(null)}
                      className="font-semibold text-blue-600 hover:underline"
                    >
                      Back to Super Admin setup
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
