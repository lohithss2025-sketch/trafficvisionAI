import api from "./api";
import { STORAGE_KEYS } from "../utils/constants";

// Helper to persist auth state
const getSavedStorage = () => {
  if (localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN)) {
    return localStorage;
  }
  return sessionStorage;
};

const saveSession = (sessionData, persistent = null) => {
  if (!sessionData) return;
  const storage = persistent === null ? getSavedStorage() : persistent ? localStorage : sessionStorage;

  storage.setItem(STORAGE_KEYS.TOKEN, sessionData.access_token);
  storage.setItem(STORAGE_KEYS.REFRESH_TOKEN, sessionData.refresh_token);
  storage.setItem(STORAGE_KEYS.USER, JSON.stringify({
    id: sessionData.user.id,
    email: sessionData.user.email,
    role: sessionData.user.role,
    full_name: sessionData.user.full_name,
    phone: sessionData.user.phone || null,
    profile_image: sessionData.user.profile_image || null,
    is_active: sessionData.user.is_active,
    last_login: sessionData.user.last_login || null,
  }));

  const otherStorage = storage === localStorage ? sessionStorage : localStorage;
  otherStorage.removeItem(STORAGE_KEYS.TOKEN);
  otherStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
  otherStorage.removeItem(STORAGE_KEYS.USER);
};

// Authentication Service
export const authService = {
  // Login user
  login: async (email, password, rememberMe = true) => {
    const response = await api.post("/auth/login", { email, password });
    if (response.data.success && response.data.data.access_token) {
      saveSession(response.data.data, rememberMe);
    }
    return response.data.data;
  },

  // Register new user
  register: async (fullName, email, phone, password, role = "OPERATOR") => {
    const response = await api.post("/auth/register", {
      full_name: fullName,
      email,
      phone,
      password,
      role,
    });
    return response.data;
  },

  // Refresh access token using refresh token
  refreshToken: async () => {
    const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN) || sessionStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
    if (!refreshToken) {
      throw new Error("Refresh token not available");
    }
    const persistent = Boolean(localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN));
    const response = await api.post("/auth/refresh", {
      refresh_token: refreshToken,
    });
    if (response.data.success && response.data.data.access_token) {
      saveSession(response.data.data, persistent);
    }
    return response.data.data;
  },

  // Logout user
  logout: async () => {
    const token = authService.getToken();
    try {
      if (token) {
        await api.post('/auth/logout');
      }
    } catch (_) {
      // ignore logout errors, just clear client state
    }

    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    sessionStorage.removeItem(STORAGE_KEYS.TOKEN);
    sessionStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    sessionStorage.removeItem(STORAGE_KEYS.USER);
    window.location.href = "/login";
  },

  // Get current user from localStorage
  getCurrentUser: () => {
    try {
      const userStr = localStorage.getItem(STORAGE_KEYS.USER) || sessionStorage.getItem(STORAGE_KEYS.USER);
      return userStr ? JSON.parse(userStr) : null;
    } catch {
      return null;
    }
  },

  // Get token from storage
  getToken: () => {
    return localStorage.getItem(STORAGE_KEYS.TOKEN) || sessionStorage.getItem(STORAGE_KEYS.TOKEN);
  },

  // Get refresh token from storage
  getRefreshToken: () => {
    return localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN) || sessionStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
  },
};

// Profile Service
export const profileService = {
  // Get user profile
  getProfile: async () => {
    const response = await api.get("/profile");
    return response.data;
  },

  // Update user profile
  updateProfile: async (fullName, email, phone) => {
    const response = await api.put("/profile", { full_name: fullName, email, phone });
    
    const currentUser = authService.getCurrentUser();
    if (currentUser) {
      currentUser.full_name = fullName;
      currentUser.email = email;
      currentUser.phone = phone;
      const storage = localStorage.getItem(STORAGE_KEYS.USER) ? localStorage : sessionStorage;
      storage.setItem(STORAGE_KEYS.USER, JSON.stringify(currentUser));
    }
    
    return response.data;
  },

  // Change password
  changePassword: async (oldPassword, newPassword) => {
    const response = await api.put("/profile/change-password", {
      old_password: oldPassword,
      new_password: newPassword,
    });
    return response.data;
  },
};

// Password reset service
export const passwordService = {
  requestReset: async (email) => {
    const response = await api.post("/auth/forgot-password", { email });
    return response.data;
  },

  resetPassword: async (email, token, newPassword, confirmPassword) => {
    const response = await api.post("/auth/reset-password", {
      email,
      token,
      new_password: newPassword,
      confirm_password: confirmPassword,
    });
    return response.data;
  },
};

// User Management Service (Admin only)
export const userService = {
  // Register new users from admin user management
  register: async (fullName, email, phone, password, role = "OPERATOR") => {
    const response = await api.post("/auth/register", {
      full_name: fullName,
      email,
      phone,
      password,
      role,
    });
    return response.data;
  },

  // List all users
  listUsers: async () => {
    const response = await api.get("/auth/users");
    return response.data;
  },

  // Change user role
  changeUserRole: async (userId, role) => {
    const response = await api.put(`/auth/users/${userId}/role?role=${role}`);
    return response.data;
  },

  // Toggle user active status
  toggleUserActive: async (userId) => {
    const response = await api.put(`/auth/users/${userId}/toggle-active`);
    return response.data;
  },
};

// Dashboard Service
export const dashboardService = {
  // Get dashboard metrics
  getMetrics: async () => {
    const response = await api.get("/dashboard");
    return response.data;
  },
};
