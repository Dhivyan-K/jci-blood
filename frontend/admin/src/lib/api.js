const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');
const ADMIN_TOKEN_KEY = 'jci-admin-session';

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export function getAdminToken() {
  return localStorage.getItem(ADMIN_TOKEN_KEY);
}

export function setAdminToken(token) {
  localStorage.setItem(ADMIN_TOKEN_KEY, token);
}

export function clearAdminToken() {
  localStorage.removeItem(ADMIN_TOKEN_KEY);
}

export async function api(path, options = {}) {
  const token = options.token === false ? null : getAdminToken();
  const headers = new Headers(options.headers || {});
  headers.set('Accept', 'application/json');
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok) throw new ApiError(payload?.message || `Request failed (${response.status})`, response.status, payload);
  return payload?.data ?? payload;
}

export async function adminLogin(username, password) {
  return api('/admin/auth/login', { method: 'POST', token: false, body: { username, password } });
}

export const adminApi = {
  dashboard: () => api('/admin/dashboard'),
  users: (params = {}) => api(`/admin/users?${new URLSearchParams(params)}`),
  user: (id) => api(`/admin/users/${id}`),
  updateUser: (id, body) => api(`/admin/users/${id}`, { method: 'PATCH', body }),
  setUserStatus: (id, status, reason) => api(`/admin/users/${id}/status`, { method: 'PATCH', body: { status, ...(reason ? { reason } : {}) } }),
  deleteUser: (id, body = {}) => api(`/admin/users/${id}`, { method: 'DELETE', body }),
  donors: (params = {}) => api(`/admin/donors?${new URLSearchParams(params)}`),
  donor: (id) => api(`/admin/donors/${id}`),
  donorRanking: (params = {}) => api(`/admin/donors/ranking?${new URLSearchParams(params)}`),
  updateDonor: (id, body) => api(`/admin/donors/${id}`, { method: 'PATCH', body }),
  correctDonorLastDonation: (id, body) => api(`/admin/donors/${id}/last-donation-correction`, { method: 'PATCH', body }),
  setDonorAvailability: (id, availabilityStatus) => api(`/admin/donors/${id}/availability`, { method: 'PATCH', body: { availabilityStatus } }),
  setDonorStatus: (id, status, reason) => api(`/admin/donors/${id}/status`, { method: 'PATCH', body: { status, ...(reason ? { reason } : {}) } }),
  deleteDonor: (id, body = {}) => api(`/admin/donors/${id}`, { method: 'DELETE', body }),
  requests: (params = {}) => api(`/admin/requests?${new URLSearchParams(params)}`),
  exportRequests: (params = {}) => api(`/admin/requests/export-data?${new URLSearchParams(params)}`),
  request: (id) => api(`/admin/requests/${id}`),
  updateRequest: (id, body) => api(`/admin/requests/${id}`, { method: 'PATCH', body }),
  reviewRequest: (id, decision, reason) => api(`/admin/requests/${id}/review`, { method: 'PATCH', body: { decision, reason } }),
  cancelRequest: (id, reason) => api(`/admin/requests/${id}/cancel`, { method: 'PATCH', body: { reason } }),
  archiveRequest: (id, reason) => api(`/admin/requests/${id}/archive`, { method: 'PATCH', body: { reason } }),
  deleteRequest: (id, body = {}) => api(`/admin/requests/${id}`, { method: 'DELETE', body }),
  cancelAssignment: (id, reason) => api(`/admin/assignments/${id}/cancel`, { method: 'PATCH', body: { reason } }),
  matchingDonors: (id) => api(`/admin/requests/${id}/matching-donors`),
  assignDonors: (id, donorIds) => api(`/admin/requests/${id}/assignments`, { method: 'POST', body: { donorIds } }),
  notifications: (params = {}) => api(`/notifications?${new URLSearchParams(params)}`),
  markNotificationRead: (id) => api(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () => api('/notifications/read-all', { method: 'PATCH' }),
  corrections: (status = 'Pending') => api(`/admin/corrections?status=${encodeURIComponent(status)}`),
  reviewCorrection: (id, decision, reason) => api(`/admin/corrections/${id}/review`, { method: 'PATCH', body: { decision, reason } }),
  activity: () => api('/admin/activity'),
  settings: () => api('/admin/settings'),
  updateSettings: (body) => api('/admin/settings', { method: 'PATCH', body }),
  changePassword: (body) => api('/admin/settings/password', { method: 'PATCH', body }),
};
