import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { SessionUser } from '../types/readcircle.ts';
import { apiUrl } from '../utils/apiUrl.ts';

export interface ReportTarget {
  targetType: 'review' | 'comment' | 'user';
  targetId: string;
  targetSummary: string;
  excerpt?: string;
}

interface AppContextValue {
  user: SessionUser | null;
  token: string | null;
  currentPath: string;
  searchParams: URLSearchParams;
  navigate: (to: string) => void;
  setSession: (token: string | null, user: SessionUser | null) => void;
  refreshMe: () => Promise<void>;
  apiFetch: <T>(url: string, init?: RequestInit) => Promise<T>;
  showToast: (message: string) => void;
  toastMessage: string | null;
  reportTarget: ReportTarget | null;
  openReportModal: (target: ReportTarget) => void;
  closeReportModal: () => void;
  loginAsDemo: () => Promise<boolean>;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [locationState, setLocationState] = useState(() => ({
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
  }));
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);

  useEffect(() => {
    const onPopState = () => {
      setLocationState({
        pathname: window.location.pathname || '/',
        search: window.location.search || '',
      });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3000);
  }, []);

  const navigate = useCallback((to: string) => {
    const [pathAndQuery, hash] = to.split('#');
    const url = new URL(pathAndQuery || '/', window.location.origin);
    window.history.pushState({}, '', `${url.pathname}${url.search}${hash ? `#${hash}` : ''}`);
    setLocationState({
      pathname: url.pathname,
      search: url.search,
    });
    if (hash) {
      window.setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const setSession = useCallback((newToken: string | null, newUser: SessionUser | null) => {
    setToken(newToken);
    setUser(newUser);
  }, []);

  const apiFetch = useCallback(
    async <T,>(url: string, init: RequestInit = {}): Promise<T> => {
      const headers = new Headers(init.headers);
      if (!headers.has('Content-Type') && init.body) {
        headers.set('Content-Type', 'application/json');
      }
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      const res = await fetch(apiUrl(url), { ...init, headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      return data as T;
    },
    [token]
  );

  const refreshMe = useCallback(async () => {
    if (!token) {
      setUser(null);
      return;
    }
    try {
      const data = await apiFetch<{ user: SessionUser | null }>('/api/auth/me');
      setUser(data.user);
    } catch {
      setToken(null);
      setUser(null);
    }
  }, [apiFetch, token]);

  const loginAsDemo = useCallback(async () => {
    try {
      const res = await fetch(apiUrl('/api/auth/demo'), { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not start demo session');
        return false;
      }
      setToken(data.token);
      setUser(data.user);
      return true;
    } catch {
      showToast('Network error starting demo session');
      return false;
    }
  }, [showToast]);

  const logout = useCallback(async () => {
    try {
      await fetch(apiUrl('/api/auth/logout'), {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
    } catch {
      // Ignore network errors on sign out
    }
    setToken(null);
    setUser(null);
    navigate('/');
    showToast('Signed out of ReadCircle');
  }, [navigate, showToast, token]);

  const openReportModal = useCallback((target: ReportTarget) => {
    setReportTarget(target);
  }, []);

  const closeReportModal = useCallback(() => {
    setReportTarget(null);
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        token,
        currentPath: locationState.pathname,
        searchParams: new URLSearchParams(locationState.search),
        navigate,
        setSession,
        refreshMe,
        apiFetch,
        showToast,
        toastMessage,
        reportTarget,
        openReportModal,
        closeReportModal,
        loginAsDemo,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
