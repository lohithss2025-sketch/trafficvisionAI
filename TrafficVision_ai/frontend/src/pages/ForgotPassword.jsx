import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import { passwordService } from '../services/auth';
import toast from 'react-hot-toast';

const emailSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Please enter a valid email address'),
});

const resetSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Please enter a valid email address'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters').regex(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/,
    'Password must contain uppercase, lowercase, and a number'
  ),
  confirmPassword: z.string().min(1, 'Confirm Password is required'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords do not match",
  path: ['confirmPassword'],
});

const ForgotPassword = () => {
  const [mode, setMode] = useState('request');
  const [resetToken, setResetToken] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register: registerEmail,
    handleSubmit: handleEmailSubmit,
    formState: { errors: emailErrors, isSubmitting: isEmailSubmitting },
  } = useForm({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: '' },
  });

  const {
    register: registerReset,
    handleSubmit: handleResetSubmit,
    setValue: setResetValue,
    reset: resetForm,
    formState: { errors: resetErrors, isSubmitting: isResetSubmitting },
  } = useForm({
    resolver: zodResolver(resetSchema),
    defaultValues: { email: '', newPassword: '', confirmPassword: '' },
  });

  const onRequestReset = async (data) => {
    try {
      const response = await passwordService.requestReset(data.email);
      toast.success('Reset token generated. Check the UI field below.');
      setResetToken(response.data?.reset_token || '');
      setResetValue('email', data.email);
      setMode('reset');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Unable to initiate password reset.');
    }
  };

  const onResetPassword = async (data) => {
    if (!resetToken) {
      toast.error('Reset token is required.');
      return;
    }

    try {
      await passwordService.resetPassword(data.email, resetToken, data.newPassword, data.confirmPassword);
      toast.success('Password reset successful. Please log in.');
      resetForm();
      setMode('request');
      setResetToken('');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Unable to reset password.');
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-lg rounded-[2rem] bg-white p-10 shadow-soft">
        <div className="mb-8 text-center">
          <p className="text-sm font-semibold text-primary uppercase tracking-[0.35em]">Forgot Password</p>
          <h1 className="mt-4 text-3xl font-bold text-text">Reset account access</h1>
          <p className="mt-2 text-sm text-gray-500">Enter your email to receive a reset token, then update your password.</p>
        </div>

        {mode === 'request' ? (
          <form onSubmit={handleEmailSubmit(onRequestReset)} className="space-y-5">
            <Input label="Email" type="email" icon={Mail} placeholder="Enter your email" error={emailErrors.email?.message} {...registerEmail('email')} />
            <Button type="submit" loading={isEmailSubmitting} className="w-full">Send Reset Link</Button>
          </form>
        ) : (
          <form onSubmit={handleResetSubmit(onResetPassword)} className="space-y-5">
            <Input label="Email" type="email" icon={Mail} placeholder="Enter your email" error={resetErrors.email?.message} {...registerReset('email')} disabled />
            <div className="bg-gray-100 rounded-3xl p-4 text-sm text-gray-700">
              <p className="font-medium">Reset Token</p>
              <p className="mt-2 text-xs text-gray-600 break-all">{resetToken}</p>
            </div>
            <div className="relative">
              <Input label="New Password" type={showPassword ? 'text' : 'password'} icon={Lock} placeholder="Enter new password" {...registerReset('newPassword')} error={resetErrors.newPassword?.message} />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-9 text-gray-400 hover:text-gray-600">
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <div className="relative">
              <Input label="Confirm Password" type={showConfirmPassword ? 'text' : 'password'} icon={Lock} placeholder="Confirm new password" {...registerReset('confirmPassword')} error={resetErrors.confirmPassword?.message} />
              <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-3 top-9 text-gray-400 hover:text-gray-600">
                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <Button type="submit" loading={isResetSubmitting} className="w-full">Reset Password</Button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ForgotPassword;
