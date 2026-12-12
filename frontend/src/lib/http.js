import axios from 'axios';
import { authHeaders } from './apiContract.js';
import { readSession } from './storage.js';

const env = import.meta.env;

export const API_BASE_URL = (env.VITE_API_BASE_URL || '/api').trim();

export const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  withCredentials: env.VITE_API_WITH_CREDENTIALS === 'true',
  headers: { 'Content-Type': 'application/json' },
});

// Attach the stored token (if the backend issued one) to outgoing requests.
http.interceptors.request.use((config) => {
  const token = readSession()?.token;
  Object.assign(config.headers, authHeaders(token));
  return config;
});
