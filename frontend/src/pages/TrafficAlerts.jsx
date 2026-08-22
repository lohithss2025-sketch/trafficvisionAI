import React, { useState, useEffect } from 'react';
import { getAlerts, markNotificationRead } from '../services/trafficService';
import PageHeader from '../components/layout/PageHeader';
import Loader from '../components/layout/Loader';
import { 
  Bell, AlertTriangle, AlertCircle, Info, CheckCircle2, 
  Trash2, BellRing, Volume2, ShieldAlert
} from 'lucide-react';
import toast from 'react-hot-toast';

const TrafficAlerts = () => {
  const [loading, setLoading] = useState(true);
  const [alertsData, setAlertsData] = useState({ alerts: [], notifications: [], unread_count: 0 });
  const [filter, setFilter] = useState('ALL'); // ALL, CRITICAL, WARNING, INFORMATION

  const fetchAlerts = async () => {
    try {
      const data = await getAlerts();
      setAlertsData(data || { alerts: [], notifications: [], unread_count: 0 });
    } catch (err) {
      console.error(err);
      toast.error('Failed to retrieve traffic alerts feed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await markNotificationRead();
      toast.success('All notifications marked as read.');
      fetchAlerts();
    } catch (err) {
      toast.error('Failed to update notifications status.');
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      toast.success('Notification marked as read.');
      fetchAlerts();
    } catch (err) {
      toast.error('Failed to update notification.');
    }
  };

  const getPriorityStyle = (category) => {
    const cat = category?.toUpperCase();
    if (cat === 'CRITICAL') return 'bg-red-50 border-red-200 text-red-700';
    if (cat === 'WARNING') return 'bg-amber-50 border-amber-200 text-amber-700';
    return 'bg-blue-50 border-blue-200 text-blue-700';
  };

  const getPriorityIcon = (category) => {
    const cat = category?.toUpperCase();
    if (cat === 'CRITICAL') return <ShieldAlert size={18} className="text-red-650" />;
    if (cat === 'WARNING') return <AlertTriangle size={18} className="text-amber-550" />;
    return <Info size={18} className="text-blue-550" />;
  };

  const filteredNotifications = alertsData.notifications.filter(item => {
    if (filter === 'ALL') return true;
    return item.category?.toUpperCase() === filter;
  });

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Traffic Alerts & Control Room Notifications" 
        subtitle="Manage live road incident triggers, navigation warnings, and automated system alerts."
        actions={
          <div className="flex space-x-2">
            <button 
              onClick={handleMarkAllRead}
              className="flex items-center space-x-1.5 bg-primary hover:bg-primary-600 text-white font-semibold py-2 px-4 rounded-xl text-xs transition-all shadow-soft cursor-pointer"
            >
              <CheckCircle2 size={14} />
              <span>Mark All Read</span>
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* Left Side: Active Alerts Feed (Live Traffic Issues) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-card rounded-2xl border border-border p-6 shadow-soft space-y-4">
            <h3 className="text-sm font-bold text-text mb-2 flex items-center space-x-2">
              <BellRing className="text-primary" size={18} />
              <span>Real-Time Alert Feed ({alertsData.alerts.length})</span>
            </h3>

            {loading ? (
              <Loader />
            ) : alertsData.alerts.length === 0 ? (
              <p className="text-xs text-gray-500 py-6 text-center">No active traffic flow alerts at present. Everything is moving smoothly!</p>
            ) : (
              <div className="divide-y divide-border">
                {alertsData.alerts.map((alert) => (
                  <div key={alert.id} className="py-4 flex justify-between items-start text-xs">
                    <div className="space-y-1 pr-4">
                      <div className="flex items-center space-x-2">
                        <span className="font-extrabold capitalize text-[10px] bg-red-100 text-red-800 px-2 py-0.5 rounded">
                          {alert.alert_type}
                        </span>
                        <span className="text-[10px] text-gray-400">
                          {new Date(alert.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="font-bold text-gray-800 leading-tight mt-1">{alert.message}</p>
                      {alert.delay_seconds > 0 && (
                        <p className="text-[10px] text-danger font-semibold">Estimated delay: +{Math.round(alert.delay_seconds / 60)} minutes</p>
                      )}
                    </div>
                    <div className="text-right">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        alert.severity?.toUpperCase() === 'CRITICAL' ? 'bg-red-500 text-white' : 
                        alert.severity?.toUpperCase() === 'HIGH' ? 'bg-orange-500 text-white' : 'bg-yellow-550 text-text'
                      }`}>
                        {alert.severity}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Notification Panel (In-App notifications log) */}
        <div className="lg:col-span-4 bg-card rounded-2xl border border-border p-6 shadow-soft flex flex-col space-y-4">
          <div className="flex justify-between items-center border-b border-border pb-3">
            <h3 className="text-sm font-bold text-text flex items-center">
              <Bell size={16} className="text-primary mr-1.5" />
              <span>System Notifications</span>
            </h3>
            {alertsData.unread_count > 0 && (
              <span className="text-[10px] bg-primary text-white font-extrabold px-2 py-0.5 rounded-full">
                {alertsData.unread_count} New
              </span>
            )}
          </div>

          {/* Filters Bar */}
          <div className="grid grid-cols-4 gap-1 text-[10px] font-bold text-center text-gray-500 bg-gray-50 p-1 rounded-xl">
            {['ALL', 'CRITICAL', 'WARNING', 'INFORMATION'].map((t) => (
              <button
                key={t}
                onClick={() => setFilter(t)}
                className={`py-1.5 rounded-lg transition-all cursor-pointer ${
                  filter === t 
                    ? 'bg-white text-text shadow-sm' 
                    : 'hover:text-text'
                }`}
              >
                {t === 'INFORMATION' ? 'INFO' : t}
              </button>
            ))}
          </div>

          {/* Notifications Log List */}
          <div className="flex-1 space-y-3 overflow-y-auto max-h-[400px]">
            {filteredNotifications.length === 0 ? (
              <p className="text-xs text-gray-500 py-6 text-center">No notifications found.</p>
            ) : (
              filteredNotifications.map((notif) => (
                <div 
                  key={notif.id} 
                  className={`p-3 rounded-xl border flex items-start justify-between space-x-2.5 transition-all ${getPriorityStyle(notif.category)} ${notif.is_read ? 'opacity-65' : ''}`}
                >
                  <div className="flex items-start space-x-2 overflow-hidden">
                    <div className="mt-0.5 flex-shrink-0">
                      {getPriorityIcon(notif.category)}
                    </div>
                    <div className="overflow-hidden">
                      <p className="font-extrabold text-[11px] leading-tight truncate">{notif.title}</p>
                      <p className="text-[10px] mt-0.5 opacity-90 leading-tight">{notif.message}</p>
                      <span className="text-[8px] opacity-60 mt-1 block">{new Date(notif.timestamp).toLocaleString()}</span>
                    </div>
                  </div>
                  {!notif.is_read && (
                    <button 
                      onClick={() => handleMarkRead(notif.id)}
                      className="text-gray-400 hover:text-text p-1 cursor-pointer bg-white/60 hover:bg-white rounded-lg transition-all"
                      title="Mark as read"
                    >
                      <CheckCircle2 size={12} />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default TrafficAlerts;
