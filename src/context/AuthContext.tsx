import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, setAuthToken, setUnauthorizedHandler, settingsApi } from '../services/api';
import type { BusinessSettings, User } from '../types/erp';

interface AuthContextValue {
  user: User | null;
  needsSetup: boolean;
  requiresPasscode: boolean;
  statusError: string | null;
  loading: boolean;
  settings: BusinessSettings;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
    phone?: string;
  }) => Promise<void>;
  setupAdmin: (payload: {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
    admin_passcode?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  retryStatus: () => Promise<void>;
  refreshUser: () => Promise<void>;
  refreshSettings: () => Promise<void>;
  hasPermission: (moduleName: string) => boolean;
}

const DEFAULT_SETTINGS: BusinessSettings = {
  businessName: 'FHS',
  businessEmail: 'admin@fhs.com',
  businessPhone: '+91 9876543210',
  businessAddress: 'Mumbai, India',
  website: 'https://fhs.com',
  gstTaxNumber: '',
  defaultCurrency: 'USD',
  taxRate: '18',
  invoicePrefix: 'INV-',
  paymentTerms: 'Net 15 Days',
  logoUrl: '',
  emailNotifications: 'true',
  taskReminders: 'true',
  invoiceAlerts: 'true',
  attendanceAlerts: 'true',
};

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [requiresPasscode, setRequiresPasscode] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<BusinessSettings>(DEFAULT_SETTINGS);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await settingsApi.get();
      setSettings(res.settings);
    } catch {
      // keep defaults if unavailable
    }
  }, []);

  const checkStatus = useCallback(async () => {
    setLoading(true);
    setStatusError(null);
    try {
      const res = await authApi.status();
      setNeedsSetup(Boolean(res.needs_setup));
      setRequiresPasscode(Boolean(res.requires_passcode));
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Unable to verify server status.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
    });
    void checkStatus();
  }, [checkStatus]);

  const login = async (email: string, password: string) => {
    const res = await authApi.login({ email, password });
    setAuthToken(res.token);
    setUser(res.user);
    await refreshSettings();
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
    phone?: string;
  }) => {
    const res = await authApi.register(payload);
    setAuthToken(res.token);
    setUser(res.user);
    await refreshSettings();
  };

  const setupAdmin = async (payload: {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
    admin_passcode?: string;
  }) => {
    const res = await authApi.setupAdmin(payload);
    setAuthToken(res.token);
    setUser(res.user);
    setNeedsSetup(false);
    setRequiresPasscode(false);
    await refreshSettings();
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // ignore token already invalidated
    }
    setAuthToken(null);
    setUser(null);
    void authApi
      .status()
      .then((res) => {
        setNeedsSetup(Boolean(res.needs_setup));
        setRequiresPasscode(Boolean(res.requires_passcode));
      })
      .catch(() => undefined);
  };

  const refreshUser = async () => {
    const res = await authApi.me();
    setUser(res.user);
  };

  const hasPermission = useCallback(
    (moduleName: string): boolean => {
      if (!user || !user.role) return false;
      if (user.role.slug === 'super-admin') return true;
      return user.role.permissions.includes(moduleName);
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        needsSetup,
        requiresPasscode,
        statusError,
        loading,
        settings,
        login,
        register,
        setupAdmin,
        logout,
        retryStatus: checkStatus,
        refreshUser,
        refreshSettings,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
