import React, { useState, useEffect } from 'react';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, BarChart, Bar, PieChart, Pie, Cell
} from 'recharts';
import { 
  getAnalyticsSummary, getAnalyticsTrends, getAnalyticsRoads, getAnalyticsHotspots 
} from '../services/trafficService';
import PageHeader from '../components/layout/PageHeader';
import Loader from '../components/layout/Loader';
import { 
  Activity, Clock, TrendingUp, Landmark, AlertTriangle, Zap, ArrowUpDown 
} from 'lucide-react';
import toast from 'react-hot-toast';

const COLORS = ['#22c55e', '#eab308', '#f97316', '#ef4444', '#7f1d1d'];

const Analytics = () => {
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState(null);
  const [roads, setRoads] = useState([]);
  const [hotspots, setHotspots] = useState(null);
  
  // Sorting state for road performance table
  const [sortField, setSortField] = useState('score');
  const [sortAsc, setSortAsc] = useState(false);

  const fetchAnalytics = async () => {
    try {
      const [sumData, trendData, roadData, spotData] = await Promise.all([
        getAnalyticsSummary(),
        getAnalyticsTrends(),
        getAnalyticsRoads(),
        getAnalyticsHotspots()
      ]);
      setSummary(sumData);
      setTrends(trendData);
      setRoads(roadData || []);
      setHotspots(spotData);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load real-time AI analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const sortedRoads = [...roads].sort((a, b) => {
    let valA = a[sortField];
    let valB = b[sortField];
    if (typeof valA === 'string') {
      return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }
    return sortAsc ? valA - valB : valB - valA;
  });

  if (loading) return <Loader />;

  // Prepare Congestion Distribution Pie Chart Data
  const distData = trends ? [
    { name: 'Green (Smooth)', value: trends.distribution.green },
    { name: 'Yellow (Moderate)', value: trends.distribution.yellow },
    { name: 'Orange (Slowdown)', value: trends.distribution.orange },
    { name: 'Red (Congested)', value: trends.distribution.red },
    { name: 'Maroon (Gridlock)', value: trends.distribution.maroon },
  ] : [];

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Smart City Traffic AI Analytics" 
        subtitle="Monitored road summaries, hourly/daily volume trends, calculated peak-hour indicators, and sortable corridor performance scores."
      />

      {/* Analytics Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-card rounded-2xl border border-border p-4 shadow-soft">
            <span className="text-[10px] text-gray-400 font-bold uppercase block">Network Average Speed</span>
            <strong className="text-xl text-text mt-1 block">{summary.average_speed} km/h</strong>
          </div>
          <div className="bg-card rounded-2xl border border-border p-4 shadow-soft">
            <span className="text-[10px] text-gray-400 font-bold uppercase block">Average Network Delay</span>
            <strong className="text-xl text-danger mt-1 block">{summary.average_delay} seconds</strong>
          </div>
          <div className="bg-card rounded-2xl border border-border p-4 shadow-soft">
            <span className="text-[10px] text-gray-400 font-bold uppercase block">Road Utilization Ratio</span>
            <strong className="text-xl text-primary mt-1 block">{summary.road_utilization}%</strong>
          </div>
          <div className="bg-card rounded-2xl border border-border p-4 shadow-soft">
            <span className="text-[10px] text-gray-400 font-bold uppercase block">Active / Congested Roads</span>
            <strong className="text-xl text-success mt-1 block">{summary.total_roads - summary.congested_roads} / {summary.congested_roads}</strong>
          </div>
        </div>
      )}

      {/* Recharts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Chart 1: Hourly Traffic */}
        <div className="bg-card rounded-2xl border border-border shadow-soft p-6">
          <h3 className="text-sm font-bold text-text mb-4 flex items-center space-x-2">
            <Clock className="text-primary" size={18} />
            <span>Hourly Traffic Speed & Volume Distributions</span>
          </h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trends?.hourly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="hour" stroke="#94a3b8" fontSize={9} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="vehicle_count" fill="#3b82f6" name="Volume (Vehicles)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="average_speed" fill="#10b981" name="Speed (km/h)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Daily Traffic */}
        <div className="bg-card rounded-2xl border border-border shadow-soft p-6">
          <h3 className="text-sm font-bold text-text mb-4 flex items-center space-x-2">
            <Activity className="text-primary" size={18} />
            <span>Daily Traffic: Weekly Road Utilization Index</span>
          </h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends?.daily}>
                <defs>
                  <linearGradient id="colorUtil" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={9} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="utilization" stroke="#8b5cf6" fillOpacity={1} fill="url(#colorUtil)" name="Utilization Index (%)" />
                <Area type="monotone" dataKey="average_speed" stroke="#10b981" fillOpacity={0} name="Speed (km/h)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Delay Trend */}
        <div className="bg-card rounded-2xl border border-border shadow-soft p-6">
          <h3 className="text-sm font-bold text-text mb-4 flex items-center space-x-2">
            <TrendingUp className="text-primary" size={18} />
            <span>Peak Hour Delay Trends</span>
          </h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends?.hourly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="hour" stroke="#94a3b8" fontSize={9} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="delay_seconds" stroke="#ef4444" fill="#ef4444" fillOpacity={0.1} name="Delay Seconds" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: Pie Congestion Density */}
        <div className="bg-card rounded-2xl border border-border shadow-soft p-6 flex flex-col justify-between">
          <h3 className="text-sm font-bold text-text mb-2 flex items-center space-x-2">
            <Landmark className="text-primary" size={18} />
            <span>Congestion Classification Index</span>
          </h3>
          <div className="flex-1 h-64 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={distData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {distData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend layout="horizontal" verticalAlign="bottom" align="center" wrapperStyle={{ fontSize: 10 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Road Rankings and performance tables */}
      <div className="bg-card rounded-2xl border border-border shadow-soft p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider mb-3 flex items-center">
            <AlertTriangle size={14} className="text-danger mr-1" /> Top Congested Areas
          </h4>
          <div className="divide-y divide-border">
            {hotspots?.top_congested_areas.map((area, i) => (
              <div key={i} className="py-2.5 flex justify-between items-center text-xs">
                <div>
                  <span className="font-bold text-text">{area.area}</span>
                  <p className="text-[10px] text-gray-400">Delay: {area.delay_minutes}m</p>
                </div>
                <div className="text-right">
                  <span className="font-bold text-danger">{area.incident_count} Incidents</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider mb-3 flex items-center">
            <Zap size={14} className="text-success mr-1 animate-pulse" /> Fastest Transit Corridors
          </h4>
          <div className="divide-y divide-border">
            {hotspots?.fastest_roads.map((rd, i) => (
              <div key={i} className="py-2.5 flex justify-between items-center text-xs">
                <div>
                  <span className="font-bold text-text">{rd.road_name}</span>
                  <p className="text-[10px] text-gray-400">Speed Ratio: {rd.speed_ratio}</p>
                </div>
                <div className="text-right">
                  <span className="font-bold text-success">{Math.round(rd.average_speed)} km/h</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Sortable Road Performance Table */}
      <div className="bg-card rounded-2xl border border-border shadow-soft p-6 overflow-x-auto">
        <h3 className="text-sm font-bold text-text mb-4">Road Performance Score Card</h3>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-border text-gray-550 font-bold uppercase tracking-wider text-[10px]">
              <th className="py-3 px-4 cursor-pointer" onClick={() => handleSort('name')}>
                <div className="flex items-center space-x-1">
                  <span>Road Name</span>
                  <ArrowUpDown size={10} />
                </div>
              </th>
              <th className="py-3 px-4 cursor-pointer" onClick={() => handleSort('current_speed')}>
                <div className="flex items-center space-x-1">
                  <span>Current Speed</span>
                  <ArrowUpDown size={10} />
                </div>
              </th>
              <th className="py-3 px-4 cursor-pointer" onClick={() => handleSort('free_flow_speed')}>
                <div className="flex items-center space-x-1">
                  <span>Free Flow Speed</span>
                  <ArrowUpDown size={10} />
                </div>
              </th>
              <th className="py-3 px-4 cursor-pointer" onClick={() => handleSort('speed_ratio')}>
                <div className="flex items-center space-x-1">
                  <span>Speed Ratio</span>
                  <ArrowUpDown size={10} />
                </div>
              </th>
              <th className="py-3 px-4 cursor-pointer" onClick={() => handleSort('level')}>
                <div className="flex items-center space-x-1">
                  <span>Traffic Status</span>
                  <ArrowUpDown size={10} />
                </div>
              </th>
              <th className="py-3 px-4 cursor-pointer" onClick={() => handleSort('delay_minutes')}>
                <div className="flex items-center space-x-1">
                  <span>Avg Delay</span>
                  <ArrowUpDown size={10} />
                </div>
              </th>
              <th className="py-3 px-4 cursor-pointer" onClick={() => handleSort('volume')}>
                <div className="flex items-center space-x-1">
                  <span>Volume</span>
                  <ArrowUpDown size={10} />
                </div>
              </th>
              <th className="py-3 px-4 cursor-pointer" onClick={() => handleSort('score')}>
                <div className="flex items-center space-x-1">
                  <span>Performance Score</span>
                  <ArrowUpDown size={10} />
                </div>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {sortedRoads.map((road) => (
              <tr key={road.id} className="hover:bg-gray-50/50">
                <td className="py-3 px-4 font-bold text-text">{road.name}</td>
                <td className="py-3 px-4 text-gray-650">{road.current_speed} km/h</td>
                <td className="py-3 px-4 text-gray-500">{road.free_flow_speed} km/h</td>
                <td className="py-3 px-4 font-semibold text-gray-600">{road.speed_ratio}</td>
                <td className="py-3 px-4">
                  <span className="font-extrabold uppercase text-[9px]" style={{
                    color: road.level === 'maroon' ? '#7f1d1d' :
                           road.level === 'red' ? '#ef4444' :
                           road.level === 'yellow' ? '#f97316' : '#22c55e'
                  }}>
                    {road.level === 'yellow' ? 'moderate' : road.level}
                  </span>
                </td>
                <td className="py-3 px-4 text-gray-600">{road.delay_minutes} min</td>
                <td className="py-3 px-4 text-gray-600 font-semibold">{road.volume}</td>
                <td className="py-3 px-4">
                  <span className={`font-extrabold text-xs px-2 py-0.5 rounded-full ${
                    road.score > 80 ? 'bg-green-100 text-green-800' :
                    road.score > 50 ? 'bg-orange-100 text-orange-800' : 'bg-red-100 text-red-800'
                  }`}>
                    {road.score}/100
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Analytics;
