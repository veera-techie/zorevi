import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import apiClient from '../services/apiClient';

const AuthContext = createContext(null);
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const response = await apiClient.get('/auth/me');
      setUser(response.data);
      return response.data;
    } catch (error) {
      if (error.status !== 401) console.error('Could not restore the account session.', error);
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { refreshUser(); }, [refreshUser]);

  const login = useCallback(async (role, identifier, password) => {
    setIsLoading(true);
    try {
      const response = await apiClient.post('/auth/login', { role, username: identifier, password });
      setUser(response.data);
      return { success: true, user: response.data };
    } catch (error) {
      return { success: false, error: error.message };
    } finally {
      setIsLoading(false);
    }
  }, []);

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
    setUser(response.data);
    return response.data;
  }, []);

  const resendEmailVerification = useCallback((email) =>
    apiClient.post('/auth/email-verification/resend', { email }), []);

  const requestPasswordReset = useCallback((email) =>
    apiClient.post('/auth/password-reset/request', { email }), []);

  const confirmPasswordReset = useCallback((email, code, newPassword) =>
    apiClient.post('/auth/password-reset/confirm', { email, code, newPassword }), []);

  const loginWithGoogle = useCallback(async (role = 'customer') => {
    try {
      const status = await apiClient.get('/auth/google/status');
      if (!status.data.enabled) return { success: false, error: 'Google sign-in is not configured yet. Use email and password.' };
<<<<<<< HEAD
      const query = new URLSearchParams({ role, termsAccepted: String(options.termsAccepted === true) });
      if (options.returnTo) query.set('returnTo', options.returnTo);
=======
      const query = new URLSearchParams({ role });
>>>>>>> ffceb4bd1739d8b57a66f9b50fba3975681d2616
      window.location.assign(`${API_BASE_URL}/auth/oauth/google?${query.toString()}`);
      return { success: true, redirecting: true };
    } catch (error) {
      return { success: false, error: error.message || 'Google sign-in could not be started.' };
    }
  }, []);

  const logout = useCallback(async () => {
    try { await apiClient.post('/auth/logout', {}); }
    finally { setUser(null); }
  }, []);

  const isAuthenticated = !!user;
  const roles = user?.roles || (user?.role ? [user.role] : []);
  const isCustomer = roles.includes('customer');
  const isDesigner = roles.includes('designer');
  const isAdmin = roles.includes('admin');

  return (
    <AuthContext.Provider value={{
      user, isLoading, isAuthenticated, isCustomer, isDesigner, isAdmin,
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
