import React from "react";
import { Link, useLocation } from "react-router-dom";
import { User, Users, Settings, Activity, X, Map, Navigation, BarChart2, FileText, House, BellRing, Sparkles } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { MENU_ITEMS } from "../utils/constants";

const Sidebar = ({ isOpen, onClose, isNavPage = false }) => {
  const location = useLocation();
  const { user } = useAuth();
  const menuItems = MENU_ITEMS[user?.role] || MENU_ITEMS['OPERATOR'];

  const iconMap = {
    House,
    User,
    Users,
    Settings,
    Activity,
    Map,
    Navigation,
    BarChart2,
    FileText,
    BellRing,
    Sparkles,
  };

  const navContent = (
    <div className="flex flex-col h-full space-y-6">
      <div className="flex items-center justify-between md:hidden pb-4 border-b border-border">
        <span className="text-lg font-bold text-text">Navigation</span>
        <button onClick={onClose} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg">
          <X size={20} />
        </button>
      </div>

      <div className="space-y-1">
        <span className="text-xs uppercase font-bold text-gray-400 px-3 tracking-wider">
          Main Navigation
        </span>
        <ul className="space-y-1 mt-2">
          {menuItems.map((item) => {
            const Icon = iconMap[item.icon];
            const isActive = location.pathname === item.path;
            return (
              <li key={item.id}>
                <Link
                  to={item.path}
                  onClick={onClose}
                  className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? "bg-primary text-white shadow-soft"
                      : "text-gray-600 hover:bg-gray-100 hover:text-text"
                  }`}
                >
                  {Icon && <Icon size={18} />}
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Info System Status Box */}
      <div className="mt-auto p-4 rounded-xl bg-gray-50 border border-border flex flex-col space-y-2">
        <div className="flex items-center space-x-2">
          <Activity size={16} className="text-success" />
          <span className="text-xs font-semibold text-text">System Status</span>
        </div>
        <p className="text-xs text-gray-500 leading-relaxed">
          All systems operational. Traffic monitoring active.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (static - hidden on /navigation page for full map focus) */}
      {!isNavPage && (
        <aside className="w-64 bg-sidebar border-r border-border min-h-[calc(100vh-73px)] hidden md:flex flex-col p-4 space-y-6 shrink-0">
          {navContent}
        </aside>
      )}

      {/* Drawer Overlay (slides in when isOpen is true on any screen size) */}
      {isOpen && (
        <div className="fixed inset-0 z-50">
          <div className="fixed inset-0 bg-black/45 backdrop-blur-sm" onClick={onClose} />
          <aside className="fixed top-0 bottom-0 left-0 w-64 bg-sidebar border-r border-border p-4 shadow-xl z-50 flex flex-col animate-slide-in">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};

export default Sidebar;
