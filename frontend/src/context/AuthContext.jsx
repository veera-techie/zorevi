import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import apiClient from '../services/apiClient';

const AuthContext = createContext(null);
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
const SESSION_EVENT_KEY = 'zorevi-auth-session-change';
const SESSION_EVENT_VERSION = 1;
const SESSION_CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

function normalizeSessionUser(user) {
  if (!user) return null;
  const normalizeRole = (role) => String(role || '').toLowerCase() === 'personal_stylist'
    ? 'designer'
    : String(role || '').toLowerCase();
  const canonicalRole = String(user.role || '').toLowerCase() === 'designer'
    || String(user.role || '').toLowerCase() === 'personal_stylist'
    ? 'personal_stylist'
    : null;
  return {
    ...user,
    role: normalizeRole(user.role),
    roles: Array.isArray(user.roles) ? [...new Set(user.roles.filter(Boolean).map(normalizeRole))] : [],
    personalStylistRole: canonicalRole,
    personalStylistId: user.personalStylistId || user.designerId || null,
  };
}

function readCachedSessionUser() {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  if (window.location.pathname.includes('/oauth/callback')) return null;
  try {
    const raw = window.localStorage.getItem(SESSION_EVENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== SESSION_EVENT_VERSION || !parsed.user) return null;
    if (parsed.sentAt && Date.now() - Number(parsed.sentAt) > SESSION_CACHE_MAX_AGE_MS) {
      return null;
    }
    return normalizeSessionUser(parsed.user);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readCachedSessionUser());
  const [sessionVerified, setSessionVerified] = useState(false);
  const [isLoading, setIsLoading] = useState(() => readCachedSessionUser() === null);
  const authChannelRef = useRef(null);
  const refreshPromiseRef = useRef(null);
  const hasSessionRef = useRef(Boolean(user));

  useEffect(() => {
    hasSessionRef.current = Boolean(user);
  }, [user]);

  const publishSessionChange = useCallback((nextUser) => {
    const event = { version: SESSION_EVENT_VERSION, user: nextUser, sentAt: Date.now() };
    authChannelRef.current?.postMessage(event);
    try {
      localStorage.setItem(SESSION_EVENT_KEY, JSON.stringify(event));
    } catch {
      // Session synchronization can continue through BroadcastChannel.
    }
  }, []);

  const refreshUser = useCallback(async () => {
    if (refreshPromiseRef.current) {
      return refreshPromiseRef.current;
    }
    const request = (async () => {
      try {
        const response = await apiClient.get('/auth/me');
        const normalizedUser = normalizeSessionUser(response.data);
        setUser(normalizedUser);
        setSessionVerified(true);
        publishSessionChange(normalizedUser);
        return normalizedUser;
      } catch (error) {
        if (error.status !== 401) console.error('Could not restore the account session.', error);
        setUser(null);
        setSessionVerified(false);
        if (error.status === 401) publishSessionChange(null);
        return null;
      } finally {
        refreshPromiseRef.current = null;
        setIsLoading(false);
      }
    })();
    refreshPromiseRef.current = request;
    return request;
  }, [publishSessionChange]);

  useEffect(() => {
    const applySessionEvent = (event) => {
      if (!event || event.version !== SESSION_EVENT_VERSION) return;
      setUser(normalizeSessionUser(event.user));
      setSessionVerified(Boolean(event.user));
      setIsLoading(false);
    };

    let channel = null;
    if ('BroadcastChannel' in window) {
      channel = new BroadcastChannel('zorevi-auth-session');
      channel.addEventListener('message', (message) => applySessionEvent(message.data));
      authChannelRef.current = channel;
    }

    const handleStorage = (event) => {
      if (event.key !== SESSION_EVENT_KEY || !event.newValue) return;
      try {
        applySessionEvent(JSON.parse(event.newValue));
      } catch {
        // Ignore malformed session synchronization values.
      }
    };
    const handleWindowFocus = () => {
      if (hasSessionRef.current) refreshUser();
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && hasSessionRef.current) refreshUser();
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', handleWindowFocus);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleWindowFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
      channel?.close();
      authChannelRef.current = null;
    };
  }, [refreshUser]);

  useEffect(() => { refreshUser(); }, [refreshUser]);

  const login = useCallback(async (role, identifier, password) => {
    setIsLoading(true);
    try {
      const response = await apiClient.post('/auth/login', { role, username: identifier, password });
      const normalizedUser = normalizeSessionUser(response.data);
      setUser(normalizedUser);
      setSessionVerified(true);
      publishSessionChange(normalizedUser);
      return { success: true, user: normalizedUser };
    } catch (error) {
      return { success: false, error: error.message };
    } finally {
      setIsLoading(false);
    }
  }, [publishSessionChange]);

  const register = useCallback(async (role = 'customer', userData = {}) => {
    if (role !== 'customer') return { success: false, error: 'Only customer self-registration is available.' };
    setIsLoading(true);
    try {
      const response = await apiClient.post('/auth/register', {
        fullName: userData.name,
        email: userData.email,
        username: userData.username || null,
        password: userData.password,
        termsAccepted: userData.termsAccepted === true,
      });
      return { success: true, ...response.data };
    } catch (error) {
      return { success: false, error: error.message };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const verifyEmail = useCallback(async (email, code) => {
    const response = await apiClient.post('/auth/email-verification/verify', { email, code });
    const normalizedUser = normalizeSessionUser(response.data);
    setUser(normalizedUser);
    setSessionVerified(true);
    publishSessionChange(normalizedUser);
    return normalizedUser;
  }, [publishSessionChange]);

  const resendEmailVerification = useCallback((email) =>
    apiClient.post('/auth/email-verification/resend', { email }), []);

  const requestPasswordReset = useCallback((email) =>
    apiClient.post('/auth/password-reset/request', { email }), []);

  const confirmPasswordReset = useCallback((email, code, newPassword) =>
    apiClient.post('/auth/password-reset/confirm', { email, code, newPassword }), []);

  const loginWithGoogle = useCallback(async (role = 'customer', options = {}) => {
    try {
      const status = await apiClient.get('/auth/google/status');
      if (!status.data.enabled) return { success: false, error: 'Google sign-in is not configured yet. Use email and password.' };
      const query = new URLSearchParams({ role });
      if (options.returnTo) query.set('returnTo', options.returnTo);
      window.location.assign(`${API_BASE_URL}/auth/oauth/google?${query.toString()}`);
      return { success: true, redirecting: true };
    } catch (error) {
      return { success: false, error: error.message || 'Google sign-in could not be started.' };
    }
  }, []);

  const logout = useCallback(async () => {
    try { await apiClient.post('/auth/logout', {}); }
    finally {
      setUser(null);
      setSessionVerified(false);
      publishSessionChange(null);
    }
  }, [publishSessionChange]);

  const isAuthenticated = !!user;
  const roles = Array.isArray(user?.roles) ? user.roles.filter(Boolean) : (user?.role ? [user.role] : []);
  const hasExclusiveRole = (targetRole) => user?.role === targetRole && roles.length === 1 && roles[0] === targetRole;
  const isCustomer = hasExclusiveRole('customer');
  const isDesigner = hasExclusiveRole('designer');
  const isAdmin = hasExclusiveRole('admin');

  return (
    <AuthContext.Provider value={{
      user, isLoading, sessionVerified, isAuthenticated, isCustomer, isDesigner, isAdmin,
      login, register, verifyEmail, resendEmailVerification,
      requestPasswordReset, confirmPasswordReset, loginWithGoogle,
      logout, refreshUser, setUser,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
