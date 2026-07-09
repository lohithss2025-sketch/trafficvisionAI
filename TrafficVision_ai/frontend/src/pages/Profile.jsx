import React from 'react';
import { User, Mail, Shield, Calendar, Phone, LogOut } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import PageHeader from '../components/layout/PageHeader';
import Avatar from '../components/ui/Avatar';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import ProfileForm from '../components/forms/ProfileForm';

const Profile = () => {
  const { user, logout } = useAuth();

  if (!user) {
    return null;
  }

  // Format dates
  const createdDate = user.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A';
  const lastLogin = user.last_login ? new Date(user.last_login).toLocaleString() : 'First session';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile Settings"
        subtitle="Manage your personal information, contact numbers, and security credentials."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card Summary */}
        <div className="bg-card rounded-xl shadow-soft p-6 border border-border flex flex-col justify-between">
          <div className="space-y-6">
            <div className="flex flex-col items-center text-center">
              <Avatar
                src={user.profile_image}
                alt={user.full_name}
                size="xl"
                fallback={user.full_name?.[0] || 'U'}
                className="mb-4 shadow-soft border-2 border-primary/20"
              />
              <h2 className="text-xl font-bold text-text">{user.full_name}</h2>
              <p className="text-gray-500 text-sm mb-4">{user.email}</p>
              <Badge variant={user.role === 'ADMIN' ? 'danger' : 'primary'} size="md">
                {user.role}
              </Badge>
            </div>

            <div className="pt-6 border-t border-border space-y-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-gray-50 rounded-lg border border-border text-gray-500">
                  <User size={18} />
                </div>
                <div>
                  <p className="text-xs text-gray-400">Full Name</p>
                  <p className="text-sm font-semibold text-text">{user.full_name}</p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-gray-50 rounded-lg border border-border text-gray-500">
                  <Mail size={18} />
                </div>
                <div>
                  <p className="text-xs text-gray-400">Email Address</p>
                  <p className="text-sm font-semibold text-text break-all">{user.email}</p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-gray-50 rounded-lg border border-border text-gray-500">
                  <Phone size={18} />
                </div>
                <div>
                  <p className="text-xs text-gray-400">Phone Number</p>
                  <p className="text-sm font-semibold text-text">{user.phone || 'Not provided'}</p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-gray-50 rounded-lg border border-border text-gray-500">
                  <Shield size={18} />
                </div>
                <div>
                  <p className="text-xs text-gray-400">Account Authorization</p>
                  <p className="text-sm font-semibold text-text">{user.role}</p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-gray-50 rounded-lg border border-border text-gray-500">
                  <Calendar size={18} />
                </div>
                <div>
                  <p className="text-xs text-gray-400">Registration Date</p>
                  <p className="text-sm font-semibold text-text">{createdDate}</p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-gray-50 rounded-lg border border-border text-gray-500">
                  <Calendar size={18} />
                </div>
                <div>
                  <p className="text-xs text-gray-400">Last Authentication</p>
                  <p className="text-sm font-semibold text-text">{lastLogin}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-border">
            <Button
              onClick={logout}
              variant="danger"
              className="w-full flex items-center justify-center gap-2"
            >
              <LogOut size={18} />
              Logout from Session
            </Button>
          </div>
        </div>

        {/* Profile Editing Form Tabs */}
        <div className="lg:col-span-2 bg-card rounded-xl shadow-soft p-6 border border-border">
          <ProfileForm user={user} />
        </div>
      </div>
    </div>
  );
};

export default Profile;
