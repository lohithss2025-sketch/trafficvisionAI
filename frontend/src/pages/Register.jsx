import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { User, Mail, Phone, Lock, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { authService } from '../services/auth';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import toast from 'react-hot-toast';
import { PATTERNS } from '../utils/constants';

const registerSchema = z.object({
  fullName: z.string().min(2, 'Full name is required').max(100),
  email: z.string().email('Invalid email address'),
  phone: z.string().regex(PATTERNS.PHONE, 'Enter a valid phone number'),
  password: z.string().min(8, 'Password must be at least 8 characters').regex(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/, 
    'Password must include upper, lower, and number'
  ),
  confirmPassword: z.string(),
  role: z.enum(['OPERATOR', 'AMBULANCE', 'FIRE_ENGINE', 'GOVERNMENT']).default('OPERATOR'),
  acceptTerms: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the terms and conditions' }),
  }),
}).refine((data) => data.password === data.confirmPassword, {
  path: ['confirmPassword'],
  message: 'Passwords must match',
});

const Register = () => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      role: 'OPERATOR',
      acceptTerms: false,
    },
  });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const onSubmit = async (data) => {
    try {
      await authService.register(data.fullName, data.email, data.phone, data.password, data.role);
      toast.success('Account created successfully. Please sign in.');
      navigate('/login');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create account.');
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center py-16 px-4">
      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-soft p-8 md:p-12">
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="space-y-6">
            <div>
              <p className="text-sm font-semibold text-primary uppercase tracking-[0.3em]">Create Account</p>
              <h1 className="mt-4 text-3xl font-bold text-text">Register for TrafficVision AI</h1>
              <p className="mt-3 text-sm text-gray-500">Set up your professional operator or admin account for secure access.</p>
            </div>

            <div className="space-y-4">
              <div className="rounded-3xl bg-primary/5 border border-primary/10 p-5">
                <p className="font-semibold text-text">Why register?</p>
                <p className="text-sm text-gray-500 mt-2">Operators can use the dashboard and profile tools. Admins can also manage users and roles.</p>
              </div>
              <div className="grid gap-3">
                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <ShieldCheck size={18} className="text-primary" />
                  Secure JWT access with role protection
                </div>
                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <ShieldCheck size={18} className="text-primary" />
                  Password rules that enforce strong credentials
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <Input label="Full Name" placeholder="Jane Smith" icon={User} error={errors.fullName?.message} {...register('fullName')} />
            <Input label="Email" placeholder="you@example.com" type="email" icon={Mail} error={errors.email?.message} {...register('email')} />
            <Input label="Phone Number" placeholder="+1 (555) 123-4567" icon={Phone} error={errors.phone?.message} {...register('phone')} />
            <div className="relative">
              <Input
                label="Password"
                placeholder="Create a password"
                type={showPassword ? 'text' : 'password'}
                icon={Lock}
                error={errors.password?.message}
                {...register('password')}
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-9 text-gray-400 hover:text-gray-600">
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <div className="relative">
              <Input
                label="Confirm Password"
                placeholder="Re-enter your password"
                type={showConfirmPassword ? 'text' : 'password'}
                icon={Lock}
                error={errors.confirmPassword?.message}
                {...register('confirmPassword')}
              />
              <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-3 top-9 text-gray-400 hover:text-gray-600">
                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Role</label>
              <select
                {...register('role')}
                className="w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm text-text focus:outline-none focus:border-primary cursor-pointer"
              >
                <option value="OPERATOR">Operator</option>
                <option value="AMBULANCE">Ambulance</option>
                <option value="FIRE_ENGINE">Fire Engine</option>
                <option value="GOVERNMENT">Government</option>
              </select>
              <p className="text-xs text-gray-500">Select your operational role. Admin accounts must be created by an administrator.</p>
            </div>
            <label className="flex items-center gap-2 text-sm text-gray-600">
              <input type="checkbox" {...register('acceptTerms')} className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary" />
              I agree to the terms of service and privacy policy.
            </label>
            {errors.acceptTerms && <p className="text-sm text-danger">{errors.acceptTerms.message}</p>}

            <Button type="submit" loading={isSubmitting} className="w-full">Create Account</Button>

            <p className="text-center text-sm text-gray-500">
              Already registered? <Link to="/login" className="text-primary font-medium">Sign in</Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Register;
