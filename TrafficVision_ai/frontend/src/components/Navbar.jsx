import React from "react";
import { Bell, LogOut, Menu } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import Avatar from "./ui/Avatar";
import Badge from "./ui/Badge";

const Navbar = ({ onMenuToggle }) => {
  const { user, logout } = useAuth();

  return (
    <nav className="bg-sidebar border-b border-border px-6 py-4 flex items-center justify-between sticky top-0 z-50 shadow-soft">
      {/* Brand & Toggle */}
      <div className="flex items-center space-x-3">
        {/* Mobile menu trigger toggle */}
        <button
          onClick={onMenuToggle}
          className="p-2 text-gray-500 hover:text-primary hover:bg-gray-100 rounded-lg md:hidden transition-colors"
          aria-label="Toggle Navigation Sidebar Menu"
        >
          <Menu size={22} />
        </button>

        <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-primary to-primary-600 flex items-center justify-center shadow-soft">
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
        </div>
        <div>
          <span className="text-xl font-bold tracking-wide text-text hidden sm:inline-block">
            TrafficVision AI
          </span>
        </div>
      </div>

      {/* User Actions */}
      <div className="flex items-center space-x-4">
        {/* Notifications */}
        <button className="p-2 text-gray-500 hover:text-primary hover:bg-gray-100 rounded-lg transition-colors relative">
          <Bell size={20} />
          <span className="absolute top-1 right-1 w-2 h-2 bg-danger rounded-full"></span>
        </button>

        {/* User Badge Details */}
        <div className="flex items-center space-x-3 border-r border-border pr-4">
          <div className="text-right hidden md:block">
            <p className="text-sm font-medium text-text">{user?.full_name || 'Guest'}</p>
            <p className="text-xs text-gray-500">{user?.email || ''}</p>
          </div>
          <Avatar
            src={user?.profile_image}
            alt={user?.full_name || 'User'}
            size="md"
            fallback={user?.full_name?.[0] || 'U'}
          />
          <Badge variant={user?.role === 'ADMIN' ? 'danger' : 'primary'} size="sm">
            {user?.role || 'OPERATOR'}
          </Badge>
        </div>

        {/* Logout */}
        <button
          onClick={logout}
          className="flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-medium bg-gray-100 hover:bg-danger hover:text-white text-gray-700 transition-all cursor-pointer"
          title="Logout"
        >
          <LogOut size={18} />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
