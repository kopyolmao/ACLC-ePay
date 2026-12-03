import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const decodeToken = () => {
  const token = localStorage.getItem('token');
  if (!token) return null;
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = part + '='.repeat((4 - (part.length % 4)) % 4);
    const payload = JSON.parse(atob(padded));
    if (payload.exp && payload.exp * 1000 < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
};

export const authService = {
  register: async (data) => {
    const response = await api.post('/auth/register', data);
    return response.data;
  },
  
  login: async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('studentId', response.data.studentId);
      localStorage.setItem('studentNumber', response.data.studentNumber);
      localStorage.setItem('fullName', response.data.fullName);
      localStorage.setItem('role', response.data.role);
    }
    return response.data;
  },
  
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('studentId');
    localStorage.removeItem('studentNumber');
    localStorage.removeItem('fullName');
    localStorage.removeItem('role');
  },
  
  isAuthenticated: () => {
    const payload = decodeToken();
    if (!payload) {
      localStorage.removeItem('token');
      localStorage.removeItem('studentId');
      localStorage.removeItem('studentNumber');
      localStorage.removeItem('fullName');
      localStorage.removeItem('role');
      return false;
    }
    return true;
  },
  
  getCurrentUser: () => {
    const payload = decodeToken();
    return {
      studentId: payload?.nameid || localStorage.getItem('studentId'),
      studentNumber: localStorage.getItem('studentNumber'),
      fullName: localStorage.getItem('fullName'),
      role: payload?.role || localStorage.getItem('role')
    };
  },
  
  changePassword: async (oldPassword, newPassword) => {
    const response = await api.post('/auth/change-password', { 
      currentPassword: oldPassword, 
      newPassword: newPassword 
    });
    return response.data;
  }
};

export const paymentService = {
  getHistory: async () => {
    const response = await api.get('/payments/history');
    return response.data;
  },
  
  initiatePayment: async (paymentData) => {
    const response = await api.post('/payments/initiate', paymentData);
    return response.data;
  },
  
  getAllPayments: async () => {
    const response = await api.get('/payments/all');
    return response.data;
  },
  
  updatePaymentStatus: async (paymentId, status) => {
    const response = await api.put(`/payments/${paymentId}/status`, { status });
    return response.data;
  }
};

export const feeService = {
  getMyBalance: async () => {
    const response = await api.get('/fees/my-balance');
    return response.data;
  },
  
  getStudentFees: async (studentId) => {
    const response = await api.get(`/fees/student/${studentId}`);
    return response.data;
  },
  
  createFee: async (feeData) => {
    const response = await api.post('/fees/create', feeData);
    return response.data;
  },
  
  getAllFees: async () => {
    const response = await api.get('/fees/all');
    return response.data;
  }
};

export default api;
