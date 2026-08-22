import React, { useState, useEffect } from 'react';
import { 
  Users, Activity, Clock, Zap, TrendingUp, AlertCircle, 
  Map, ShieldAlert, ArrowUpRight, CloudSun, Eye, Navigation 
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { getDashboardMetrics } from '../services/trafficService';
import DashboardCard from '../components/cards/DashboardCard';
import StatusCard from '../components/cards/StatusCard';
import PageHeader from '../components/layout/PageHeader';
import Loader from '../components/layout/Loader';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const { user } = useAuth();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total_users: 0,
    active_users: 0,
    active_operators: 0,
    total_roads: 0,
    congested_roads_count: 0,
    vehicles_today: 0,
    average_speed: 0.0,
    active_alerts_count: 0,
    weather: null,
    top_congested_roads: [],
    system_status: 'Running'
  });

  // Clock tick
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch metrics from backend
  const loadStats = async () => {
    try {
      const response = await getDashboardMetrics();
      if (response.success) {
        setStats(response.data);
      }
    } catch (err) {
      console.error("Failed to load dashboard metrics", err);
      toast.error("Could not fetch Chennai traffic metrics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
    // Auto refresh every 15s
    const interval = setInterval(loadStats, 15000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return <Loader />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Chennai Smart Traffic Control"
        subtitle={`Live Operations - Logged in as: ${user?.full_name || 'Operator'}`}
        actions={
          <div className="flex items-center space-x-3 bg-white px-4 py-2 rounded-xl border border-border shadow-soft">
            <div className="w-2 h-2 rounded-full bg-success animate-pulse"></div>
            <span className="text-sm font-medium text-text">{currentTime.toLocaleTimeString()}</span>
          </div>
        }
      />

      {/* Traffic Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
        <DashboardCard
          title="Total Roads"
          value={stats.total_roads}
          icon={Map}
          trendValue="Chennai Grid"
        />
        <DashboardCard
          title="Vehicles Today"
          value={stats.vehicles_today}
          icon={Users}
          trendValue="Active count"
          variant="primary"
        />
        <DashboardCard
          title="Avg Speed"
          value={`${stats.average_speed} km/h`}
          icon={Activity}
          trendValue="Network avg"
          variant="success"
        />
        <DashboardCard
          title="Congested Roads"
          value={stats.congested_roads_count}
          icon={TrendingUp}
          trendValue="Red/Orange alert"
          variant={stats.congested_roads_count > 0 ? "danger" : "success"}
        />
        <DashboardCard
          title="Traffic Alerts"
          value={stats.active_alerts_count}
          icon={ShieldAlert}
          trendValue="Live incidents"
          variant={stats.active_alerts_count > 0 ? "warning" : "success"}
        />
        <DashboardCard
          title="Active Operators"
          value={stats.active_operators}
          icon={Zap}
          trendValue="Monitoring live"
        />
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Map Promotion & Top Congested Roads */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Promotion / Map Link Widget */}
          <div className="bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-xl shadow-soft p-6 border border-primary-500 relative overflow-hidden">
            <div className="relative z-10">
              <h2 className="text-2xl font-bold mb-2">Interactive Traffic Monitor Map</h2>
              <p className="text-primary-100 max-w-lg mb-4 text-sm leading-relaxed">
                Analyze live Chennai road congestion segments on OpenStreetMap, monitor signals, see landmarks and build basic route directions.
              </p>
              <div className="flex space-x-3">
                <Link 
                  to="/live-map" 
                  className="bg-white text-primary-700 hover:bg-gray-100 font-semibold px-4 py-2.5 rounded-xl text-sm transition-all inline-flex items-center space-x-2"
                >
                  <Map size={16} />
                  <span>Launch Live Map</span>
                </Link>
                <Link 
                  to="/navigation" 
                  className="bg-primary-500/30 text-white hover:bg-primary-500/50 font-semibold px-4 py-2.5 rounded-xl text-sm border border-white/20 transition-all inline-flex items-center space-x-2"
                >
                  <Navigation size={16} />
                  <span>Route Navigation</span>
                </Link>
              </div>
            </div>
            {/* Ambient Background decoration */}
            <div className="absolute right-0 bottom-0 top-0 w-1/3 opacity-15 pointer-events-none">
              <svg className="w-full h-full text-white" viewBox="0 0 100 100" fill="currentColor">
                <path d="M0,50 Q25,20 50,50 T100,50 L100,100 L0,100 Z" />
              </svg>
            </div>
          </div>

          {/* Top Congested Roads Table */}
          <div className="bg-card rounded-xl shadow-soft p-6 border border-border">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-text">Top Congested Chennai Corridors</h3>
              <Link to="/road-management" className="text-sm font-semibold text-primary hover:underline">
                View All Roads
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-gray-400 font-medium">
                    <th className="py-3 px-4">Road Name</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Vehicles</th>
                    <th className="py-3 px-4">Avg Speed</th>
                    <th className="py-3 px-4">Congestion</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.top_congested_roads.map((road) => (
                    <tr key={road.id} className="border-b border-border hover:bg-gray-50/50 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-text">{road.name}</td>
                      <td className="py-3.5 px-4 text-gray-500">{road.road_type}</td>
                      <td className="py-3.5 px-4 font-medium">{road.vehicle_count}</td>
                      <td className="py-3.5 px-4 text-gray-600">{road.average_speed} km/h</td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold uppercase ${
                          road.congestion === 'red' ? 'bg-danger-100 text-danger-700' :
                          road.congestion === 'orange' ? 'bg-warning-100 text-warning-700' :
                          road.congestion === 'yellow' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-success-100 text-success-700'
                        }`}>
                          {road.congestion}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {stats.top_congested_roads.length === 0 && (
                    <tr>
                      <td colSpan="5" className="py-8 text-center text-gray-400">
                        All road traffic conditions are currently normal.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* Right Side: Weather Widget & Operations Logs */}
        <div className="space-y-6">
          
          {/* Weather Widget */}
          {stats.weather && (
            <div className="bg-card rounded-xl shadow-soft p-6 border border-border">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-text flex items-center space-x-2">
                  <CloudSun className="text-warning" size={20} />
                  <span>Chennai Weather</span>
                </h3>
                <span className="text-xs text-gray-400">Live</span>
              </div>
              <div className="flex items-center justify-between bg-gray-50 p-4 rounded-xl border border-border">
                <div>
                  <p className="text-3xl font-extrabold text-text">{stats.weather.temperature}°C</p>
                  <p className="text-sm font-semibold text-gray-600">{stats.weather.condition}</p>
                </div>
                <div className="text-right text-xs text-gray-500 space-y-1">
                  <p>Humidity: <strong className="text-text">{stats.weather.humidity}%</strong></p>
                  <p>Wind: <strong className="text-text">{stats.weather.wind_speed} km/h</strong></p>
                  <p>Rain Chance: <strong className="text-text">{stats.weather.rain_chance}%</strong></p>
                  <p>Visibility: <strong className="text-text">{stats.weather.visibility} km</strong></p>
                </div>
              </div>
            </div>
          )}

          {/* Operations Logs / Active Alerts */}
          <div className="bg-card rounded-xl shadow-soft p-6 border border-border">
            <h3 className="text-lg font-bold text-text mb-4">Live Traffic Alerts</h3>
            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
              <div className="p-3 bg-danger-50 border border-danger-100 rounded-xl flex items-start space-x-3">
                <AlertCircle className="text-danger mt-0.5" size={18} />
                <div>
                  <p className="text-xs font-bold text-danger-800">GST Road Closure</p>
                  <p className="text-xs text-danger-700 leading-relaxed">Flyover maintenance near Guindy. Left lane closed.</p>
                </div>
              </div>
              <div className="p-3 bg-warning-50 border border-warning-100 rounded-xl flex items-start space-x-3">
                <AlertCircle className="text-warning mt-0.5" size={18} />
                <div>
                  <p className="text-xs font-bold text-warning-800">OMR Accident</p>
                  <p className="text-xs text-warning-700 leading-relaxed">Minor collision near Tidel Park. Slow moving traffic tail.</p>
                </div>
              </div>
              <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl flex items-start space-x-3">
                <AlertCircle className="text-blue-500 mt-0.5" size={18} />
                <div>
                  <p className="text-xs font-bold text-blue-800">Anna Salai Maintenance</p>
                  <p className="text-xs text-blue-700 leading-relaxed">Resurfacing work near Gemini Flyover. Expect delay.</p>
                </div>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};

export default Dashboard;
