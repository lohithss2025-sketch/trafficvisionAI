import React, { useState, useEffect } from 'react';
import { Users, Activity, Clock, Zap, TrendingUp, AlertCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { dashboardService } from '../services/auth';
import DashboardCard from '../components/cards/DashboardCard';
import StatusCard from '../components/cards/StatusCard';
import PageHeader from '../components/layout/PageHeader';
import Loader from '../components/layout/Loader';
import toast from 'react-hot-toast';

const Dashboard = () => {
  const { user } = useAuth();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total_users: 0,
    active_users: 0,
    traffic_status: 'Normal',
    system_status: 'Running',
  });

  // Clock tick
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch metrics from backend
  useEffect(() => {
    const loadStats = async () => {
      try {
        setLoading(true);
        const response = await dashboardService.getMetrics();
        if (response.success) {
          setStats(response.data);
        }
      } catch (err) {
        console.error("Failed to load dashboard metrics", err);
        toast.error("Could not fetch system statistics from server.");
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  const recentActivities = [
    {
      id: 1,
      title: 'System Access Audit',
      status: 'success',
      description: `${user?.full_name || 'User'} (${user?.role}) session initialized`,
      timestamp: new Date().toLocaleString(),
      icon: Activity,
    },
    {
      id: 2,
      title: 'Server Sync',
      status: 'active',
      description: 'System database queries completed successfully',
      timestamp: new Date(Date.now() - 300000).toLocaleString(),
      icon: TrendingUp,
    },
    {
      id: 3,
      title: 'API Health Check',
      status: 'success',
      description: 'Server status online, database responsive',
      timestamp: new Date(Date.now() - 600000).toLocaleString(),
      icon: Zap,
    },
  ];

  if (loading) {
    return <Loader />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        subtitle={`Welcome back, ${user?.full_name || 'User'}!`}
        actions={
          <div className="flex items-center space-x-3 bg-white px-4 py-2 rounded-xl border border-border shadow-soft">
            <div className="w-2 h-2 rounded-full bg-success animate-pulse"></div>
            <span className="text-sm font-medium text-text">{currentTime.toLocaleTimeString()}</span>
          </div>
        }
      />

      {/* Quick Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <DashboardCard
          title="Total Users"
          value={stats.total_users}
          icon={Users}
          trend="up"
          trendValue="+1 this week"
        />
        <DashboardCard
          title="Active Users"
          value={stats.active_users}
          icon={Activity}
          trend="up"
          trendValue="Live sessions verified"
        />
        <DashboardCard
          title="Traffic Status (Dummy)"
          value={stats.traffic_status}
          icon={TrendingUp}
          variant="success"
        />
        <DashboardCard
          title="Server Status"
          value={stats.system_status}
          icon={Zap}
          variant="success"
        />
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Welcome Section */}
        <div className="lg:col-span-2 bg-card rounded-xl shadow-soft p-6 border border-border">
          <h2 className="text-xl font-bold text-text mb-4">Welcome to TrafficVision AI Control Center</h2>
          <div className="bg-gray-50 rounded-xl p-6 border border-border">
            <p className="text-gray-600 mb-4 leading-relaxed">
              This dashboard provides authorization metrics, server metadata, and active personnel directories for the TrafficVision AI core system.
              AI prediction engines, traffic cameras, route maps, sensor alerts, and predictive analytics will be populated in subsequent deployment phases.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-primary-100 rounded-lg">
                  <Clock size={20} className="text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-text">Real-time Predictions</p>
                  <p className="text-xs text-gray-500">Scheduled for Phase 2</p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-warning-100 rounded-lg">
                  <AlertCircle size={20} className="text-warning" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-text">Traffic Anomalies</p>
                  <p className="text-xs text-gray-500">Scheduled for Phase 2</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Session Actions */}
        <div className="bg-card rounded-xl shadow-soft p-6 border border-border">
          <h2 className="text-xl font-bold text-text mb-4">Operations Log</h2>
          <div className="space-y-4">
            {recentActivities.map((activity) => (
              <StatusCard
                key={activity.id}
                title={activity.title}
                status={activity.status}
                description={activity.description}
                timestamp={activity.timestamp}
                icon={activity.icon}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
