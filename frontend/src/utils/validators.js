import { PATTERNS, ERROR_MESSAGES } from './constants';

// Email Validation
export const validateEmail = (email) => {
  if (!email) return ERROR_MESSAGES.REQUIRED_FIELD;
  if (!PATTERNS.EMAIL.test(email)) return ERROR_MESSAGES.INVALID_EMAIL;
  return null;
};

// Password Validation
export const validatePassword = (password) => {
  if (!password) return ERROR_MESSAGES.REQUIRED_FIELD;
  if (!PATTERNS.PASSWORD.test(password)) return ERROR_MESSAGES.INVALID_PASSWORD;
  return null;
};

// Required Field Validation
export const validateRequired = (value) => {
  if (!value || value.trim() === '') return ERROR_MESSAGES.REQUIRED_FIELD;
  return null;
};

// Phone Validation
export const validatePhone = (phone) => {
  if (!phone) return ERROR_MESSAGES.REQUIRED_FIELD;
  if (!PATTERNS.PHONE.test(phone)) return 'Please enter a valid phone number';
  return null;
};

// Confirm Password Validation
export const validateConfirmPassword = (password, confirmPassword) => {
  if (!confirmPassword) return ERROR_MESSAGES.REQUIRED_FIELD;
  if (password !== confirmPassword) return 'Passwords do not match';
  return null;
};

// Name Validation
export const validateName = (name) => {
  if (!name) return ERROR_MESSAGES.REQUIRED_FIELD;
  if (name.trim().length < 2) return 'Name must be at least 2 characters';
  if (name.trim().length > 50) return 'Name must be less than 50 characters';
  return null;
};

// URL Validation
export const validateUrl = (url) => {
  if (!url) return ERROR_MESSAGES.REQUIRED_FIELD;
  try {
    new URL(url);
    return null;
  } catch {
    return 'Please enter a valid URL';
  }
};

// Number Range Validation
export const validateNumberRange = (value, min, max) => {
  if (value === '' || value === null || value === undefined) {
    return ERROR_MESSAGES.REQUIRED_FIELD;
  }
  const num = Number(value);
  if (isNaN(num)) return 'Please enter a valid number';
  if (num < min) return `Value must be at least ${min}`;
  if (num > max) return `Value must be at most ${max}`;
  return null;
};

// File Validation
export const validateFile = (file, allowedTypes, maxSizeMB = 5) => {
  if (!file) return ERROR_MESSAGES.REQUIRED_FIELD;
  
  if (!allowedTypes.includes(file.type)) {
    return 'Invalid file type';
  }
  
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxSizeBytes) {
    return `File size must be less than ${maxSizeMB}MB`;
  }
  
  return null;
};

// Form Validation Helper
export const validateForm = (data, schema) => {
  const errors = {};
  let isValid = true;

  Object.keys(schema).forEach((field) => {
    const value = data[field];
    const validators = schema[field];
    
    for (const validator of validators) {
      const error = validator(value, data);
      if (error) {
        errors[field] = error;
        isValid = false;
        break;
      }
    }
  });

  return { isValid, errors };
};
