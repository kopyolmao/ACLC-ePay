import Constants from 'expo-constants';

// Physical phone on Expo Go uses the dev machine's LAN IP automatically.
// Set OVERRIDE if the API lives elsewhere (e.g. 'http://192.168.1.10:5000/api').
const OVERRIDE = '';
const host = Constants.expoConfig?.hostUri?.split(':')[0] || 'localhost';

export const API_BASE_URL = OVERRIDE || `http://${host}:5000/api`;

let token = null;
export function setToken(value) {
  token = value;
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new Error(data?.message || `Request failed (${response.status})`);
  }
  return data;
}

export const authService = {
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
};

export const feeService = {
  getMyBalance: () => request('/fees/my-balance'),
};

export const paymentService = {
  getHistory: () => request('/payments/history'),
  initiatePayment: (payload) =>
    request('/payments/initiate', { method: 'POST', body: JSON.stringify(payload) }),
};
