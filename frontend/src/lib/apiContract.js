/* ============================================================================
   API CONTRACT — endpoint paths and authentication request/response mapping.
   ========================================================================== */

const env = import.meta.env;

// The backend uses these routes by default; auth paths can be overridden by env.
export const ENDPOINTS = {
  register: (env.VITE_AUTH_REGISTER_PATH || '/auth/register').trim(),
  login: (env.VITE_AUTH_LOGIN_PATH || '/auth/login').trim(),
  logout: '/auth/logout',
  me: '/auth/me',
  profile: '/users/profile',
  donor: '/donors',
  myDonor: '/donors/me',
  donorAvailability: '/donors/availability',
  donorAssignments: '/donors/assignments',
  donations: '/donors/donations',
  notifications: '/notifications',
  requests: '/requests',
  myRequests: '/requests/mine',
};

// The backend accepts JWTs as "<scheme> <token>" in the Authorization header.
export const AUTH_HEADER_SCHEME = (env.VITE_AUTH_HEADER_SCHEME || 'Bearer').trim();

export function authHeaders(token) {
  return token ? { Authorization: `${AUTH_HEADER_SCHEME} ${token}` } : {};
}

export const registerRequest = ({ fullName, username, password }) => ({
  fullName: fullName.trim(),
  username: username.trim(),
  password,
});

export const loginRequest = ({ username, password }) => ({
  username: username.trim(),
  password,
});

export class ContractError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ContractError';
  }
}

const firstString = (...values) =>
  values.find((v) => typeof v === 'string' && v.trim().length > 0)?.trim();

// The backend returns a token and user under `data`.
export function parseLoginResponse(responseData, fallbackUsername) {
  const body = responseData && typeof responseData === 'object' ? responseData : {};
  const payload = body.data && typeof body.data === 'object' ? body.data : body;

  const token = firstString(
    payload.token,
    payload.accessToken,
    payload.access_token,
    body.token,
    body.accessToken,
  );
  const rawUser = payload.user && typeof payload.user === 'object' ? payload.user : null;

  if (!token && !rawUser) {
    throw new ContractError(
      'Login succeeded, but the response had no token or user. Update parseLoginResponse in src/lib/apiContract.js to match the backend.',
    );
  }

  const username = firstString(rawUser?.username) || fallbackUsername;
  const user = {
    id: rawUser?._id ?? rawUser?.id ?? null,
    username,
    fullName: firstString(rawUser?.fullName, rawUser?.fullname, rawUser?.name) || username,
  };

  return { token: token ?? null, user };
}

// HTTP status conventions: 409 = username already exists, 401/403 = bad credentials,
// 400/422 = validation problem.
export function classifyStatus(status) {
  if (status === 409) return 'duplicate';
  if (status === 401 || status === 403) return 'credentials';
  if (status === 400 || status === 422) return 'invalid';
  if (status >= 500) return 'server';
  return 'unknown';
}

export function extractServerMessage(data) {
  return firstString(data?.message, data?.error) ?? null;
}
