import React, { useState, useEffect } from 'react';
import { getRoads } from '../services/trafficService';
import PageHeader from '../components/layout/PageHeader';
import Loader from '../components/layout/Loader';
import { 
  Search, SlidersHorizontal, ArrowUpDown, ChevronLeft, ChevronRight, RefreshCw, Eye
} from 'lucide-react';
import toast from 'react-hot-toast';

const RoadManagement = () => {
  const [roads, setRoads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('All');
  const [filterCongestion, setFilterCongestion] = useState('All');
  const [sortField, setSortField] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc'); // asc or desc
  const [page, setPage] = useState(1);
  const itemsPerPage = 5;

  const loadRoads = async () => {
    try {
      setLoading(true);
      const data = await getRoads();
      setRoads(data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to retrieve Chennai roads inventory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoads();
  }, []);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  // Filter and sort logic
  const filteredRoads = roads
    .filter((road) => {
      const matchSearch = road.name.toLowerCase().includes(search.toLowerCase());
      const matchType = filterType === 'All' || road.road_type === filterType;
      const matchCongestion = filterCongestion === 'All' || road.traffic_data?.congestion_level === filterCongestion;
      return matchSearch && matchType && matchCongestion;
    })
    .sort((a, b) => {
      let valA, valB;
      if (sortField === 'name') {
        valA = a.name.toLowerCase();
        valB = b.name.toLowerCase();
      } else if (sortField === 'vehicle_count') {
        valA = a.traffic_data?.vehicle_count || 0;
        valB = b.traffic_data?.vehicle_count || 0;
      } else if (sortField === 'average_speed') {
        valA = a.traffic_data?.average_speed || 0;
        valB = b.traffic_data?.average_speed || 0;
      } else if (sortField === 'congestion_level') {
        valA = a.traffic_data?.congestion_level || 'green';
        valB = b.traffic_data?.congestion_level || 'green';
      } else {
        valA = a[sortField];
        valB = b[sortField];
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

  // Pagination
  const totalPages = Math.ceil(filteredRoads.length / itemsPerPage) || 1;
  const paginatedRoads = filteredRoads.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  if (loading && roads.length === 0) return <Loader />;

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Chennai Road Inventory" 
        subtitle="Manage and monitor details of arterial lanes, speeds, sensor health, and coordinates."
        actions={
          <button 
            onClick={loadRoads}
            className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold px-4 py-2 rounded-xl text-sm transition-all flex items-center space-x-2 border border-border cursor-pointer"
          >
            <RefreshCw size={16} />
            <span>Sync Live</span>
          </button>
        }
      />

      {/* Search, Filter, Sort Header widgets */}
      <div className="bg-card rounded-2xl border border-border shadow-soft p-5 flex flex-col md:flex-row gap-4 items-stretch md:items-center">
        
        {/* Search */}
        <div className="flex-1 flex items-center border border-border rounded-xl px-3 py-2 bg-gray-50/50">
          <Search size={16} className="text-gray-400 mr-2" />
          <input
            type="text"
            placeholder="Search Chennai roads by name..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="bg-transparent border-none text-sm outline-none w-full text-text placeholder-gray-400"
          />
        </div>

        {/* Road Type Filter */}
        <div className="flex items-center space-x-2 border border-border rounded-xl px-3 py-2 bg-gray-50/50">
          <SlidersHorizontal size={16} className="text-gray-400" />
          <select
            value={filterType}
            onChange={(e) => {
              setFilterType(e.target.value);
              setPage(1);
            }}
            className="bg-transparent border-none text-sm outline-none text-text pr-4 cursor-pointer"
          >
            <option value="All">All Types</option>
            <option value="Highway">Highway</option>
            <option value="Arterial">Arterial</option>
            <option value="Local">Local</option>
          </select>
        </div>

        {/* Congestion level Filter */}
        <div className="flex items-center space-x-2 border border-border rounded-xl px-3 py-2 bg-gray-50/50">
          <select
            value={filterCongestion}
            onChange={(e) => {
              setFilterCongestion(e.target.value);
              setPage(1);
            }}
            className="bg-transparent border-none text-sm outline-none text-text pr-4 cursor-pointer"
          >
            <option value="All">All Congestion</option>
            <option value="green">Green (Smooth)</option>
            <option value="yellow">Yellow (Moderate)</option>
            <option value="orange">Orange (Heavy)</option>
            <option value="red">Red (Severe)</option>
          </select>
        </div>

      </div>

      {/* Roads Table */}
      <div className="bg-card rounded-2xl border border-border shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-500 font-semibold border-b border-border">
                <th className="py-4 px-6 cursor-pointer hover:bg-gray-100" onClick={() => handleSort('name')}>
                  <span className="flex items-center space-x-1.5">
                    <span>Road Name</span>
                    <ArrowUpDown size={14} className="text-gray-400" />
                  </span>
                </th>
                <th className="py-4 px-6">Road Type</th>
                <th className="py-4 px-6">Latitude</th>
                <th className="py-4 px-6">Longitude</th>
                <th className="py-4 px-6 cursor-pointer hover:bg-gray-100" onClick={() => handleSort('vehicle_count')}>
                  <span className="flex items-center space-x-1.5">
                    <span>Vehicle Count</span>
                    <ArrowUpDown size={14} className="text-gray-400" />
                  </span>
                </th>
                <th className="py-4 px-6 cursor-pointer hover:bg-gray-100" onClick={() => handleSort('average_speed')}>
                  <span className="flex items-center space-x-1.5">
                    <span>Avg Speed</span>
                    <ArrowUpDown size={14} className="text-gray-400" />
                  </span>
                </th>
                <th className="py-4 px-6 cursor-pointer hover:bg-gray-100" onClick={() => handleSort('congestion_level')}>
                  <span className="flex items-center space-x-1.5">
                    <span>Congestion Status</span>
                    <ArrowUpDown size={14} className="text-gray-400" />
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginatedRoads.map((road) => (
                <tr key={road.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="py-4 px-6 font-bold text-text">{road.name}</td>
                  <td className="py-4 px-6 text-gray-500">{road.road_type}</td>
                  <td className="py-4 px-6 text-gray-600 font-mono text-xs">{road.latitude}</td>
                  <td className="py-4 px-6 text-gray-600 font-mono text-xs">{road.longitude}</td>
                  <td className="py-4 px-6 font-semibold text-text">{road.traffic_data?.vehicle_count || 0}</td>
                  <td className="py-4 px-6 text-gray-600 font-semibold">{road.traffic_data?.average_speed || 40} km/h</td>
                  <td className="py-4 px-6">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                      road.traffic_data?.congestion_level === 'red' ? 'bg-danger-100 text-danger-700' :
                      road.traffic_data?.congestion_level === 'orange' ? 'bg-warning-100 text-warning-700' :
                      road.traffic_data?.congestion_level === 'yellow' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-success-100 text-success-700'
                    }`}>
                      {road.traffic_data?.congestion_level || 'green'}
                    </span>
                  </td>
                </tr>
              ))}
              {paginatedRoads.length === 0 && (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-gray-400 font-medium">
                    No matching Chennai roads found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="bg-gray-50 border-t border-border px-6 py-4 flex items-center justify-between">
            <span className="text-xs text-gray-500">
              Showing page <strong>{page}</strong> of <strong>{totalPages}</strong> ({filteredRoads.length} total roads)
            </span>
            <div className="flex items-center space-x-2">
              <button
                disabled={page === 1}
                onClick={() => setPage(p => Math.max(p - 1, 1))}
                className="p-2 border border-border rounded-xl bg-white hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                disabled={page === totalPages}
                onClick={() => setPage(p => Math.min(p + 1, totalPages))}
                className="p-2 border border-border rounded-xl bg-white hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default RoadManagement;
