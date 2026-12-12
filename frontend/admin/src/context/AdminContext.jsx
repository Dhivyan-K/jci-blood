import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { adminApi, adminLogin, clearAdminToken, getAdminToken, setAdminToken } from '../lib/api.js';

const AuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshAdmin = useCallback(async () => {
    const token = getAdminToken();
    if (!token) {
      setAdmin(null);
      setLoading(false);
      return null;
    }
    try {
      const current = await adminApi.settings();
      setAdmin(current);
      return current;
    } catch (error) {
      if (error.status === 401 || error.status === 403) {
        clearAdminToken();
        setAdmin(null);
      }
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const token = getAdminToken();
    if (!token) {
      setLoading(false);
      return undefined;
    }
    adminApi.settings().then((current) => {
      if (active) setAdmin(current);
    }).catch((error) => {
      if (!active) return;
      if (error.status === 401 || error.status === 403) clearAdminToken();
      setAdmin(null);
    }).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const signIn = useCallback(async (username, password) => {
    const result = await adminLogin(username, password);
    if (!result?.token || result.user?.role !== 'admin') throw new Error('The server did not issue an administrator session.');
    setAdminToken(result.token);
    setAdmin(result.user);
    return result.user;
  }, []);

  const signOut = useCallback(() => {
    clearAdminToken();
    setAdmin(null);
  }, []);

  const value = useMemo(() => ({ admin, loading, signIn, signOut, refreshAdmin }), [admin, loading, signIn, signOut, refreshAdmin]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAdminAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAdminAuth must be used within AdminAuthProvider');
  return value;
}
