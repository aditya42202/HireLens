import { create } from 'zustand';
import { authService } from '../services/api';

const readLocalStorage = (key, fallback = null) => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};

const useAuthStore = create((set, get) => ({
  user: readLocalStorage('user'),
  token: localStorage.getItem('token') || null,
  refreshToken: localStorage.getItem('refreshToken') || null,
  isLoading: false,
  error: null,

  signup: async (data) => {
    set({ isLoading: true, error: null });
    try {
      await authService.signup(data);
      set({ isLoading: false });
      return { success: true, message: 'Account created successfully! Please login.' };
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Signup failed';
      set({ error: errorMessage, isLoading: false });
      return { success: false, error: errorMessage };
    }
  },

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authService.login({ email, password });
      const data = response.data.data || {};

      if (data.requiresVerification) {
        set({ isLoading: false });
        return { success: true, requiresVerification: true, email: data.email, message: response.data.message };
      }

      const { user, token, refreshToken } = data;

      localStorage.setItem('token', token);
      localStorage.setItem('refreshToken', refreshToken || '');
      localStorage.setItem('user', JSON.stringify(user));

      set({ user, token, refreshToken, isLoading: false });
      return { success: true, user, token };
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Login failed';
      set({ error: errorMessage, isLoading: false });
      return { success: false, error: errorMessage };
    }
  },

  verifyOtp: async (email, otp) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authService.verifyOtp({ email, otp });
      const { user, token, refreshToken } = response.data.data;

      localStorage.setItem('token', token);
      localStorage.setItem('refreshToken', refreshToken || '');
      localStorage.setItem('user', JSON.stringify(user));

      set({ user, token, refreshToken, isLoading: false });
      return { success: true, user, token, message: response.data.message };
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'OTP verification failed';
      set({ error: errorMessage, isLoading: false });
      return { success: false, error: errorMessage };
    }
  },

  logout: async () => {
    try {
      const token = get().token;
      if (token) {
        await authService.logout().catch(() => null);
      }
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
      set({ user: null, token: null, refreshToken: null, error: null });
    }
  },

  updateProfile: async (data) => {
    try {
      const response = await authService.updateProfile(data);
      const updatedUser = response.data?.data?.user || { ...(get().user || {}), ...data };
      const nextUser = { ...(get().user || {}), ...updatedUser };

      localStorage.setItem('user', JSON.stringify(nextUser));
      set({ user: nextUser });
      return { success: true, user: nextUser };
    } catch (error) {
      return { success: false, error: error.response?.data?.message || 'Failed to update profile' };
    }
  },

  hydrateUser: async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await authService.getCurrentUser();
      const user = response.data.data.user;
      localStorage.setItem('user', JSON.stringify(user));
      set({ user, token, isLoading: false, error: null });
    } catch (error) {
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
      set({ user: null, token: null, refreshToken: null, error: null });
    }
  },

  setUser: (user) => set({ user }),
  setError: (error) => set({ error }),
  clearError: () => set({ error: null }),
}));

export default useAuthStore;
