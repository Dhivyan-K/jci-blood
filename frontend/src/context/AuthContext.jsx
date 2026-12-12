import { createContext, useCallback, useMemo, useState } from 'react';
import { loginUser, registerUser } from '../lib/authService.js';
import { clearSession, readSession, writeSession } from '../lib/storage.js';
import { http } from '../lib/http.js';
import { ENDPOINTS } from '../lib/apiContract.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // localStorage is read synchronously, so there is no "loading session" flash.
  const [session, setSession] = useState(() => readSession());

  const signUp = useCallback((values) => registerUser(values), []);

  const signIn = useCallback(async (values) => {
    const next = await loginUser(values);
    writeSession(next);
    setSession(next);
    return next;
  }, []);

  const signOut = useCallback(async () => {
    try {
      await http.post(ENDPOINTS.logout);
    } catch {
      // Local session cleanup is still performed when the server is unreachable.
    }
    clearSession();
    setSession(null);
  }, []);

  const value = useMemo(
    () => ({ user: session?.user ?? null, signUp, signIn, signOut }),
    [session, signUp, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
