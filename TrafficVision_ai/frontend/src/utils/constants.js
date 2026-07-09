// Application Constants
export const APP_NAME = 'TrafficVision AI';
export const APP_DESCRIPTION = 'Smart Traffic Prediction & Congestion Management System';

// API Constants
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';
export const API_TIMEOUT = 30000;

// Storage Keys
export const STORAGE_KEYS = {
  TOKEN: 'trafficvision_token',
  REFRESH_TOKEN: 'trafficvision_refresh_token',
  USER: 'trafficvision_user',
  THEME: 'trafficvision_theme',
};

// User Roles
export const ROLES = {
  ADMIN: 'ADMIN',
  OPERATOR: 'OPERATOR',
};

// Status Constants
export const STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  PENDING: 'pending',
  ERROR: 'error',
  SUCCESS: 'success',
};

// Traffic Status
export const TRAFFIC_STATUS = {
  NORMAL: 'normal',
  CONGESTED: 'congested',
  HEAVY: 'heavy',
  CRITICAL: 'critical',
};

// Pagination
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_PAGE_SIZE: 10,
  MAX_PAGE_SIZE: 100,
};

// Dashboard Refresh Interval (in milliseconds)
export const REFRESH_INTERVALS = {
  FAST: 5000,
  NORMAL: 15000,
  SLOW: 30000,
};

// Menu Items by Role
export const MENU_ITEMS = {
  ADMIN: [
    { id: 'dashboard', label: 'Dashboard', icon: 'LayoutDashboard', path: '/dashboard' },
    { id: 'users', label: 'Users', icon: 'Users', path: '/users' },
    { id: 'profile', label: 'Profile', icon: 'User', path: '/profile' },
  ],
  OPERATOR: [
    { id: 'dashboard', label: 'Dashboard', icon: 'LayoutDashboard', path: '/dashboard' },
    { id: 'profile', label: 'Profile', icon: 'User', path: '/profile' },
  ],
};

// Toast Messages
export const TOAST_MESSAGES = {
  LOGIN_SUCCESS: 'Login successful! Redirecting to dashboard...',
  LOGOUT_SUCCESS: 'Logged out successfully',
  PROFILE_UPDATED: 'Profile updated successfully',
  PASSWORD_CHANGED: 'Password changed successfully',
  ERROR_OCCURRED: 'An error occurred. Please try again.',
  UNAUTHORIZED: 'You are not authorized to perform this action',
};

// Validation Patterns
export const PATTERNS = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PASSWORD: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/,
  PHONE: /^[\d\s\-+()]{10,}$/,
};

// Error Messages
export const ERROR_MESSAGES = {
  INVALID_EMAIL: 'Please enter a valid email address',
  INVALID_PASSWORD: 'Password must be at least 8 characters with uppercase, lowercase, and number',
  REQUIRED_FIELD: 'This field is required',
  NETWORK_ERROR: 'Network error. Please check your connection',
  SERVER_ERROR: 'Server error. Please try again later',
};
