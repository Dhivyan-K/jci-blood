// Session persistence. Only the user profile and (if the backend issues one) the token are stored.
// Passwords are never written anywhere.
const SESSION_KEY = 'jcibc:session';

export function readSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.user?.username) return null;
    return { user: parsed.user, token: parsed.token ?? null };
  } catch {
    return null;
  }
}

export function writeSession(session) {
  try {
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ user: session.user, token: session.token ?? null }),
    );
  } catch {
    /* storage unavailable: the session lasts for this tab only */
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}
