import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { User, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import Input from '../ui/Input';
import Button from '../ui/Button';
import { useAuth } from '../../hooks/useAuth';
import { profileService } from '../../services/auth';
import { PATTERNS } from '../../utils/constants';
import toast from 'react-hot-toast';

// Zod schema for profile update
const profileSchema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters').max(50, 'Name must be less than 50 characters'),
  email: z.string().min(1, 'Email is required').email('Invalid email address'),
  phone: z.string().regex(PATTERNS.PHONE, 'Enter a valid phone number').optional().or(z.literal('')),
});

// Zod schema for password change
const passwordSchema = z.object({
  oldPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

const ProfileForm = ({ user }) => {
  const { updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Profile form
  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors, isSubmitting: isProfileSubmitting },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: user?.full_name || '',
      email: user?.email || '',
      phone: user?.phone || '',
    },
  });

  // Password form
  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPasswordForm,
    formState: { errors: passwordErrors, isSubmitting: isPasswordSubmitting },
  } = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      oldPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const onProfileUpdate = async (data) => {
    try {
      await profileService.updateProfile(data.fullName, data.email, data.phone);
      updateUser({ ...user, full_name: data.fullName, email: data.email, phone: data.phone });
      toast.success('Profile updated successfully');
    } catch (error) {
      toast.error('Failed to update profile');
    }
  };

  const onPasswordChange = async (data) => {
    try {
      await profileService.changePassword(data.oldPassword, data.newPassword);
      toast.success('Password changed successfully');
      resetPasswordForm();
    } catch (error) {
      toast.error('Failed to change password');
    }
  };

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex space-x-4 border-b border-border">
        <button
          onClick={() => setActiveTab('profile')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'profile'
              ? 'text-primary border-b-2 border-primary'
              : 'text-gray-500 hover:text-text'
          }`}
        >
          Update Profile
        </button>
        <button
          onClick={() => setActiveTab('password')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'password'
              ? 'text-primary border-b-2 border-primary'
              : 'text-gray-500 hover:text-text'
          }`}
        >
          Change Password
        </button>
      </div>

      {/* Profile Update Form */}
      {activeTab === 'profile' && (
        <form onSubmit={handleProfileSubmit(onProfileUpdate)} className="space-y-5">
          <Input
            label="Full Name"
            type="text"
            placeholder="Enter your full name"
            icon={User}
            error={profileErrors.fullName?.message}
            {...registerProfile('fullName')}
          />

          <Input
            label="Email Address"
            type="email"
            placeholder="Enter your email"
            icon={Mail}
            error={profileErrors.email?.message}
            {...registerProfile('email')}
          />

          <Input
            label="Phone Number"
            type="text"
            placeholder="Enter your phone number"
            icon={User}
            error={profileErrors.phone?.message}
            {...registerProfile('phone')}
          />

          <Button
            type="submit"
            loading={isProfileSubmitting}
            className="w-full"
          >
            Update Profile
          </Button>
        </form>
      )}

      {/* Password Change Form */}
      {activeTab === 'password' && (
        <form onSubmit={handlePasswordSubmit(onPasswordChange)} className="space-y-5">
          <div className="relative">
            <Input
              label="Current Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter current password"
              icon={Lock}
              error={passwordErrors.oldPassword?.message}
              {...registerPassword('oldPassword')}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-9 text-gray-400 hover:text-gray-600"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <div className="relative">
            <Input
              label="New Password"
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder="Enter new password"
              icon={Lock}
              error={passwordErrors.newPassword?.message}
              {...registerPassword('newPassword')}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-3 top-9 text-gray-400 hover:text-gray-600"
            >
              {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <Input
            label="Confirm New Password"
            type="password"
            placeholder="Confirm new password"
            icon={Lock}
            error={passwordErrors.confirmPassword?.message}
            {...registerPassword('confirmPassword')}
          />

          <Button
            type="submit"
            loading={isPasswordSubmitting}
            className="w-full"
            variant="warning"
          >
            Change Password
          </Button>
        </form>
      )}
    </div>
  );
};

export default ProfileForm;
