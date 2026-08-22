import React, { useState, useEffect, useRef } from "react";
import { Bell, LogOut, Menu, Check, AlertTriangle, Info, ShieldAlert } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import Avatar from "./ui/Avatar";
import Badge from "./ui/Badge";
import { getAlerts, markNotificationRead } from "../services/trafficService";
import toast from "react-hot-toast";

const Navbar = ({ onMenuToggle }) => {
  const { user, logout } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const playAlertSound = () => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(880, audioCtx.currentTime);
      gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.15);
    } catch (e) {
      console.warn("Audio Context beep was blocked or failed", e);
    }
  };

  const fetchNotifs = async (isFirst = false) => {
    try {
      const data = await getAlerts();
      if (!isFirst && data.unread_count > unreadCount) {
        playAlertSound();
        const latest = data.notifications?.[0];
        if (latest) {
          toast(latest.message, {
            icon: latest.category === "critical" ? "🚨" : latest.category === "warning" ? "⚠️" : "ℹ️",
            style: {
              borderRadius: "12px",
              background: "#1e293b",
              color: "#fff",
              fontSize: "12px"
            }
          });
        }
      }
      setNotifications(data.notifications || []);
      setUnreadCount(data.unread_count || 0);
    } catch (err) {
      console.error("Error loading alerts:", err);
    }
  };

  useEffect(() => {
    fetchNotifs(true);
    const interval = setInterval(() => fetchNotifs(false), 10000);

    const clickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", clickOutside);

    return () => {
      clearInterval(interval);
      document.removeEventListener("mousedown", clickOutside);
    };
  }, [unreadCount]);

  const handleMarkRead = async () => {
    try {
      await markNotificationRead();
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      toast.success("All notifications marked as read");
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <nav className="bg-sidebar border-b border-border px-6 py-4 flex items-center justify-between sticky top-0 z-50 shadow-soft">
      {/* Brand & Toggle */}
      <div className="flex items-center space-x-3">
        {/* Mobile menu trigger toggle */}
        <button
          onClick={onMenuToggle}
          className="p-2 text-gray-500 hover:text-primary hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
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
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="p-2 text-gray-500 hover:text-primary hover:bg-gray-100 rounded-lg transition-colors relative cursor-pointer"
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-danger text-[9px] font-bold text-white rounded-full flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white border border-border shadow-lg rounded-2xl overflow-hidden z-50 animate-fade-in divide-y divide-gray-100">
              <div className="px-4 py-3 flex items-center justify-between bg-gray-50/50">
                <span className="text-xs font-bold text-gray-800">Notifications ({unreadCount} unread)</span>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkRead}
                    className="text-[10px] text-primary hover:text-primary-600 font-bold flex items-center space-x-1 cursor-pointer"
                  >
                    <Check size={12} />
                    <span>Mark all read</span>
                  </button>
                )}
              </div>

              <div className="max-h-64 overflow-y-auto divide-y divide-gray-100">
                {notifications.length === 0 ? (
                  <div className="p-4 text-center text-xs text-gray-400 italic">No notifications yet</div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-3 text-xs transition-colors hover:bg-gray-50 flex items-start space-x-2.5 ${
                        !n.is_read ? "bg-primary-50/20" : ""
                      }`}
                    >
                      <div className="mt-0.5">
                        {n.category === "critical" ? (
                          <ShieldAlert size={14} className="text-danger" />
                        ) : n.category === "warning" ? (
                          <AlertTriangle size={14} className="text-warning" />
                        ) : (
                          <Info size={14} className="text-primary" />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="font-semibold text-text flex items-center justify-between">
                          <span>{n.title}</span>
                          <span className="text-[9px] text-gray-400 font-normal">
                            {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-gray-500 mt-0.5 leading-relaxed">{n.message}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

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
