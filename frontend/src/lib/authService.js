import axios from 'axios';
import { http, API_BASE_URL } from './http.js';
import {
  ENDPOINTS,
  ContractError,
  classifyStatus,
  extractServerMessage,
  loginRequest,
  parseLoginResponse,
  registerRequest,
} from './apiContract.js';

// Every failure leaves this module as an AuthError with a `kind` the UI can act on:
// config | network | duplicate | credentials | invalid | server | contract | unknown
export class AuthError extends Error {
  constructor(kind, message, status = 0) {
    super(message);
    this.name = 'AuthError';
    this.kind = kind;
    this.status = status;
  }
}

function assertConfigured(action) {
  const path = ENDPOINTS[action];
  if (!API_BASE_URL || !path) {
    throw new AuthError(
      'config',
      'The backend connection is not configured yet. Set VITE_API_BASE_URL and the auth paths in .env (see README).',
    );
  }
  return path;
}

function toAuthError(error, action) {
  if (error instanceof AuthError || error instanceof ContractError) {
    return error instanceof ContractError ? new AuthError('contract', error.message) : error;
  }

  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return new AuthError(
        'network',
        'We can’t reach the server right now. Check your connection and try again.',
      );
    }

    const { status, data } = error.response;
    const kind = classifyStatus(status);
    const serverMessage = extractServerMessage(data);

    switch (kind) {
      case 'duplicate':
        return new AuthError(kind, 'That username is already taken.', status);
      case 'credentials':
        return new AuthError(kind, 'Incorrect username or password.', status);
      case 'invalid':
        return new AuthError(
          kind,
          serverMessage ||
            (action === 'login'
              ? 'Incorrect username or password.'
              : 'Please check your details and try again.'),
          status,
        );
      case 'server':
        return new AuthError(kind, 'The server hit a problem. Please try again shortly.', status);
      default:
        return new AuthError(
          'unknown',
          serverMessage || 'Something went wrong. Please try again.',
          status,
        );
    }
  }

  return new AuthError('unknown', 'Something went wrong. Please try again.');
}

export async function registerUser(values) {
  const path = assertConfigured('register');
  try {
    await http.post(path, registerRequest(values));
  } catch (error) {
    throw toAuthError(error, 'register');
  }
}

export async function loginUser(values) {
  const path = assertConfigured('login');
  try {
    const response = await http.post(path, loginRequest(values));
    return parseLoginResponse(response.data, values.username.trim());
  } catch (error) {
    throw toAuthError(error, 'login');
  }
}
