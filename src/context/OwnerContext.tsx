import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { apiUrl } from '../utils/api.ts';

export interface OwnerAuthStatus {
  checked: boolean;
  backendAvailable: boolean;
  setupRequired: boolean;
  passwordEnvConfigured: boolean;
  adminTokenConfigured: boolean;
}

interface AuthActionResult {
  ok: boolean;
  error?: string;
}

interface OwnerContextType {
  isOwner: boolean;
  sessionToken: string | null;
  authExpiresAt: string | null;
  authStatus: OwnerAuthStatus;
  login: (password: string) => Promise<AuthActionResult>;
  setupPassword: (password: string) => Promise<AuthActionResult>;
  logout: () => Promise<void>;
  refreshAuthStatus: () => Promise<OwnerAuthStatus>;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  isDashboardOpen: boolean;
  openDashboard: () => void;
  closeDashboard: () => void;
}

const OwnerContext = createContext<OwnerContextType | undefined>(undefined);

const INITIAL_STATUS: OwnerAuthStatus = {
  checked: false,
  backendAvailable: false,
  setupRequired: false,
  passwordEnvConfigured: false,
  adminTokenConfigured: false,
};

/**
 * Server-verified owner authentication context.
 * The opaque session token lives ONLY in React memory (never localStorage/sessionStorage).
 * All privileged server mutations verify this token on the backend.
 */
export const OwnerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [authExpiresAt, setAuthExpiresAt] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<OwnerAuthStatus>(INITIAL_STATUS);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [isDashboardOpen, setIsDashboardOpen] = useState<boolean>(false);

  const isOwner = Boolean(sessionToken);

  // Clean up any legacy localStorage auth flag from earlier versions
  useEffect(() => {
    try {
      localStorage.removeItem('sudarshan_is_owner_authenticated');
    } catch {
      // Ignore storage access errors
    }
  }, []);

  // Automatically clear in-memory session when its expiry passes
  useEffect(() => {
    if (!sessionToken || !authExpiresAt) return;
    const msLeft = Date.parse(authExpiresAt) - Date.now();
    if (Number.isNaN(msLeft) || msLeft <= 0) {
      setSessionToken(null);
      setAuthExpiresAt(null);
      setIsDashboardOpen(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setSessionToken(null);
      setAuthExpiresAt(null);
      setIsDashboardOpen(false);
    }, Math.min(msLeft, 2_147_483_647));
    return () => window.clearTimeout(timer);
  }, [sessionToken, authExpiresAt]);

  const refreshAuthStatus = useCallback(async (): Promise<OwnerAuthStatus> => {
    try {
      const headers: Record<string, string> = {};
      if (sessionToken) {
        headers.Authorization = `Bearer ${sessionToken}`;
      }
      const res = await fetch(apiUrl('/api/auth/status'), {
        method: 'GET',
        headers,
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();
      if (sessionToken && data.authenticated === false) {
        setSessionToken(null);
        setAuthExpiresAt(null);
      }

      const next: OwnerAuthStatus = {
        checked: true,
        backendAvailable: true,
        setupRequired: Boolean(data.setupRequired),
        passwordEnvConfigured: Boolean(data.passwordEnvConfigured),
        adminTokenConfigured: Boolean(data.adminTokenConfigured),
      };
      setAuthStatus(next);
      return next;
    } catch {
      const offline: OwnerAuthStatus = {
        checked: true,
        backendAvailable: false,
        setupRequired: false,
        passwordEnvConfigured: false,
        adminTokenConfigured: false,
      };
      setAuthStatus(offline);
      return offline;
    }
  }, [sessionToken]);

  const login = useCallback(async (password: string): Promise<AuthActionResult> => {
    try {
      const res = await fetch(apiUrl('/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data?.setupRequired) {
          setAuthStatus((prev) => ({ ...prev, setupRequired: true, backendAvailable: true, checked: true }));
        }
        return { ok: false, error: data?.error || 'Sign-in failed. Please verify your password.' };
      }

      if (!data?.token || typeof data.token !== 'string') {
        return { ok: false, error: 'Server did not return a valid session.' };
      }

      setSessionToken(data.token);
      setAuthExpiresAt(typeof data.expiresAt === 'string' ? data.expiresAt : null);
      setAuthStatus((prev) => ({ ...prev, backendAvailable: true, setupRequired: false, checked: true }));
      setIsAuthModalOpen(false);
      setIsDashboardOpen(true);
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: 'Backend server is unreachable. Owner authentication requires the running Express API.',
      };
    }
  }, []);

  const setupPassword = useCallback(async (password: string): Promise<AuthActionResult> => {
    try {
      const res = await fetch(apiUrl('/api/auth/setup'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data?.error || 'Could not create owner password.' };
      }

      if (!data?.token || typeof data.token !== 'string') {
        return { ok: false, error: 'Password created, please sign in.' };
      }

      setSessionToken(data.token);
      setAuthExpiresAt(typeof data.expiresAt === 'string' ? data.expiresAt : null);
      setAuthStatus((prev) => ({ ...prev, backendAvailable: true, setupRequired: false, checked: true }));
      setIsAuthModalOpen(false);
      setIsDashboardOpen(true);
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: 'Backend server is unreachable. First-run setup requires the running Express API.',
      };
    }
  }, []);

  const logout = useCallback(async () => {
    const token = sessionToken;
    setSessionToken(null);
    setAuthExpiresAt(null);
    setIsDashboardOpen(false);

    if (token) {
      try {
        await fetch(apiUrl('/api/auth/logout'), {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // In-memory token is already cleared locally
      }
    }
  }, [sessionToken]);

  const openAuthModal = useCallback(() => {
    if (isOwner) {
      setIsDashboardOpen(true);
      return;
    }
    setIsAuthModalOpen(true);
    void refreshAuthStatus();
  }, [isOwner, refreshAuthStatus]);

  return (
    <OwnerContext.Provider
      value={{
        isOwner,
        sessionToken,
        authExpiresAt,
        authStatus,
        login,
        setupPassword,
        logout,
        refreshAuthStatus,
        isAuthModalOpen,
        openAuthModal,
        closeAuthModal: () => setIsAuthModalOpen(false),
        isDashboardOpen,
        openDashboard: () => {
          if (isOwner) setIsDashboardOpen(true);
          else openAuthModal();
        },
        closeDashboard: () => setIsDashboardOpen(false),
      }}
    >
      {children}
    </OwnerContext.Provider>
  );
};

export const useOwner = (): OwnerContextType => {
  const context = useContext(OwnerContext);
  if (!context) {
    throw new Error('useOwner must be used within an OwnerProvider');
  }
  return context;
};
