import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { 
  getRoads,
  getLiveTrafficFlow, 
  getTrafficIncidents, 
  getRecentSearches,
  getSavedLocations,
  saveLocation,
  deleteSavedLocation,
  getTomTomRoute,
  getDashboardMetrics,
  searchPlace,
  getTrafficLive,
  getPredictionByRoad,
  getGridTrafficSummary,
  getGeneralPredictions
} from '../services/trafficService';
import { authService } from '../services/auth';
import TrafficLegend from '../components/TrafficLegend';
import { 
  Search, Mic, Navigation, MapPin, ZoomIn, ZoomOut, AlertTriangle, 
  RefreshCw, Layers, Compass, Maximize2, Minimize2, Fuel, Clock, 
  TrendingUp, Activity, ShieldAlert, Star, Trash2, ArrowUpDown, ChevronRight,
  ChevronLeft, X, Info, Route, CloudSun, AlertCircle, Eye, SlidersHorizontal, Table, ChevronDown
} from 'lucide-react';
import toast from 'react-hot-toast';

// Leaflet default icon setup
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom Pins
const searchPinIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const sourceIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const destIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const userIcon = new L.DivIcon({
  html: '<div class="relative flex items-center justify-center"><div class="absolute w-4 h-4 bg-primary rounded-full border-2 border-white shadow-lg animate-pulse"></div><div class="absolute w-6 h-6 bg-primary/30 rounded-full animate-ping"></div></div>',
  className: 'custom-user-icon',
  iconSize: [24, 24],
  iconAnchor: [12, 12]
});

const getIncidentIcon = (type, severity) => {
  let color = '#f97316';
  if (severity === 'high' || severity === 'critical') color = '#ef4444';
  else if (severity === 'low') color = '#eab308';

  let symbol = '⚠️';
  if (type === 'Accident') symbol = '💥';
  else if (type === 'Closure') symbol = '🚫';
  else if (type === 'Construction') symbol = '🚧';
  else if (type === 'Heavy Traffic') symbol = '🚗';
  else if (type === 'Weather Hazard') symbol = '🌧️';

  return new L.DivIcon({
    html: `<div style="background-color: ${color}; width: 28px; height: 28px; border-radius: 50%; border: 2px solid white; display: flex; align-items: center; justify-content: center; font-size: 13px; box-shadow: 0 2px 6px rgba(0,0,0,0.3);">${symbol}</div>`,
    className: 'custom-incident-icon',
    iconSize: [28, 28],
    iconAnchor: [14, 14]
  });
};

// Map controller for flyTo and bounds
const MapController = ({ center, zoom, bounds }) => {
  const map = useMap();
  useEffect(() => {
    if (bounds) {
      map.fitBounds(bounds, { padding: [50, 50] });
    } else if (center) {
      map.flyTo(center, zoom, { animate: true, duration: 1.2 });
    }
  }, [center, zoom, bounds, map]);
  return null;
};

// Return color hex code based on congestion level
const getCongestionColor = (level, isPredicted = false) => {
  const lvl = level?.toLowerCase();
  if (isPredicted && (lvl === 'red' || lvl === 'orange' || lvl === 'severe' || lvl === 'heavy' || lvl === 'purple' || lvl === 'dark red')) {
     return '#a855f7'; // Purple represents predicted heavy congestion
  }
  switch (lvl) {
    case 'green':
    case 'free flow':
    case 'normal':
      return '#16a34a'; // Green (85%-100%)
    case 'yellow':
    case 'moderate':
      return '#eab308'; // Yellow (65%-85%)
    case 'orange':
    case 'heavy':
      return '#f97316'; // Orange (45%-65%)
    case 'red':
    case 'severe':
    case 'critical':
      return '#dc2626'; // Red (15%-45%)
    case 'maroon':
    case 'dark red':
    case 'standstill':
      return '#7f1d1d'; // Dark Red (<15%)
    case 'purple':
      return '#a855f7';
    default:
      return '#16a34a';
  }
};

const TrafficMonitoring = () => {
  const [loading, setLoading] = useState(true);
  const [authToken] = useState(authService.getToken());

  // Map state
  const defaultCenter = [13.0600, 80.2500]; // Chennai
  const [mapCenter, setMapCenter] = useState(defaultCenter);
  const [mapZoom, setMapZoom] = useState(13);
  const [mapBounds, setMapBounds] = useState(null);
  const [userLocation, setUserLocation] = useState(null);

  // Roads state
  const [roads, setRoads] = useState([]);
  const [selectedRoad, setSelectedRoad] = useState(null);
  const [tableSearch, setTableSearch] = useState('');
  const [showPredictionLayer, setShowPredictionLayer] = useState(false);
  const [roadPredictions, setRoadPredictions] = useState(null);
  const [predictions, setPredictions] = useState([]);
  const [trafficSummary, setTrafficSummary] = useState(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [recentSearches, setRecentSearches] = useState([]);
  const [savedLocs, setSavedLocs] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const suggestTimeout = useRef(null);

  // Navigation Panel state
  const [navOpen, setNavOpen] = useState(false);
  const [sourceInput, setSourceInput] = useState('');
  const [destInput, setDestInput] = useState('');
  const [sourceSuggestions, setSourceSuggestions] = useState([]);
  const [destSuggestions, setDestSuggestions] = useState([]);
  const [selectedSource, setSelectedSource] = useState(null);
  const [selectedDest, setSelectedDest] = useState(null);
  const [routeData, setRouteData] = useState(null);
  const [activeRouteIdx, setActiveRouteIdx] = useState(0);
  const [loadingRoute, setLoadingRoute] = useState(false);

  // Collapsible panels & Dashboard metrics
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [incidents, setIncidents] = useState([]);
  const [weather, setWeather] = useState(null);
  const [dashboardStats, setDashboardStats] = useState({
    average_speed: 38.5,
    total_roads: 142,
    congested_roads_count: 8,
    active_alerts_count: 5,
    top_congested_roads: []
  });

  const mapContainerRef = useRef(null);

  // Fetch all road polylines & live status from backend
  const loadRoadsData = async () => {
    try {
      const data = await getRoads();
      setRoads(data || []);
    } catch (err) {
      console.error('Failed to fetch roads:', err);
    }
  };

  const fetchIncidentsAndLive = async (coords) => {
    try {
      const [lat, lon] = coords;
      const incidentList = await getTrafficIncidents(lat, lon);
      setIncidents(incidentList || []);

      const liveMetadata = await getTrafficLive();
      if (liveMetadata?.weather) {
        setWeather(liveMetadata.weather);
      }
    } catch (err) {
      console.error('Failed to fetch incidents/live data:', err);
    }
  };

  const loadDashboardStats = async () => {
    try {
      const response = await getDashboardMetrics();
      if (response && response.success) {
        setDashboardStats(response.data);
      }
    } catch (err) {
      console.error('Failed to load metrics:', err);
    }
  };

  const loadSavedAndRecent = async () => {
    try {
      const history = await getRecentSearches();
      setRecentSearches(history || []);
      const saved = await getSavedLocations();
      setSavedLocs(saved || []);
    } catch (err) {
      console.error('Failed to load favorites/recent:', err);
    }
  };

  const loadPredictionsData = async () => {
    try {
      const data = await getGeneralPredictions();
      setPredictions(data || []);
    } catch (err) {
      console.error("Failed to load predictions:", err);
    }
  };

  const loadTrafficSummaryData = async () => {
    try {
      const data = await getGridTrafficSummary();
      setTrafficSummary(data);
    } catch (err) {
      console.error("Failed to fetch traffic summary:", err);
    }
  };

  // Initial load and 30-second auto-refresh
  useEffect(() => {
    loadRoadsData();
    loadDashboardStats();
    loadSavedAndRecent();
    loadPredictionsData();
    loadTrafficSummaryData();
    fetchIncidentsAndLive(mapCenter).then(() => setLoading(false));

    const interval = setInterval(() => {
      loadRoadsData();
      loadDashboardStats();
      loadPredictionsData();
      loadTrafficSummaryData();
      fetchIncidentsAndLive(mapCenter);
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  // Search input handler
  const handleSearchChange = (val) => {
    setSearchQuery(val);
    if (!val.trim()) {
      setSuggestions([]);
      return;
    }
    if (suggestTimeout.current) clearTimeout(suggestTimeout.current);
    suggestTimeout.current = setTimeout(async () => {
      try {
        const res = await searchPlace(val);
        setSuggestions(res || []);
      } catch (err) {
        console.error(err);
      }
    }, 350);
  };

  const handleSelectPlace = async (place) => {
    const lat = parseFloat(place.latitude);
    const lon = parseFloat(place.longitude);
    setSelectedPlace({
      name: place.name,
      address: place.address || place.name,
      lat,
      lon
    });
    setMapCenter([lat, lon]);
    setMapZoom(16);
    setSuggestions([]);
    setSearchQuery('');
    setShowHistory(false);
    toast.success(`Centered on ${place.name}`);
    loadSavedAndRecent();
  };

  // Navigation Panel Geocoding
  useEffect(() => {
    if (sourceInput.length < 2) {
      setSourceSuggestions([]);
      return;
    }
    const delay = setTimeout(async () => {
      const res = await searchPlace(sourceInput);
      setSourceSuggestions(res || []);
    }, 350);
    return () => clearTimeout(delay);
  }, [sourceInput]);

  useEffect(() => {
    if (destInput.length < 2) {
      setDestSuggestions([]);
      return;
    }
    const delay = setTimeout(async () => {
      const res = await searchPlace(destInput);
      setDestSuggestions(res || []);
    }, 350);
    return () => clearTimeout(delay);
  }, [destInput]);

  const handleCalculateRoute = async () => {
    if (!selectedSource || !selectedDest) {
      toast.error('Please select valid source and destination from dropdown suggestions.');
      return;
    }
    setLoadingRoute(true);
    setRouteData(null);
    try {
      const sourceCoord = `${selectedSource.latitude},${selectedSource.longitude}`;
      const destCoord = `${selectedDest.latitude},${selectedDest.longitude}`;
      
      const res = await getTomTomRoute(sourceCoord, destCoord, selectedSource.name, selectedDest.name);
      setRouteData(res);
      setActiveRouteIdx(0);
      toast.success('Route calculated!');
      
      if (res?.best_route?.coordinates) {
        setMapBounds(res.best_route.coordinates);
      }
      loadSavedAndRecent();
    } catch (err) {
      toast.error('Failed to compute route.');
    } finally {
      setLoadingRoute(false);
    }
  };

  const reverseDirections = () => {
    const tempSrc = selectedSource;
    const tempSrcInput = sourceInput;

    setSelectedSource(selectedDest);
    setSourceInput(destInput);

    setSelectedDest(tempSrc);
    setDestInput(tempSrcInput);
  };

  const clearDirections = () => {
    setSelectedSource(null);
    setSelectedDest(null);
    setSourceInput('');
    setDestInput('');
    setRouteData(null);
    setMapBounds(null);
  };

  // Handle Road Click
  const handleRoadClick = async (road) => {
    setSelectedRoad(road);
    setRoadPredictions(null);
    if (road.latitude && road.longitude) {
      setMapCenter([road.latitude, road.longitude]);
      setMapZoom(15);
    }
    try {
      const pred = await getPredictionByRoad(road.id);
      setRoadPredictions(pred);
    } catch (err) {
      console.error("Failed to load predictions:", err);
    }
  };

  // Locate Me
  const triggerLocateUser = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lon = pos.coords.longitude;
          setUserLocation([lat, lon]);
          setMapCenter([lat, lon]);
          setMapZoom(15);
          toast.success('Centered on current location');
        },
        () => {
          toast.error('Geolocation permission denied.');
        }
      );
    } else {
      toast.error('Browser geolocation not supported.');
    }
  };

  const activeRoute = routeData
    ? (activeRouteIdx === 0 ? routeData.best_route : routeData.alternative_routes[activeRouteIdx - 1])
    : null;

  // Filter roads for bottom table
  const filteredRoads = roads.filter(r => 
    r.name.toLowerCase().includes(tableSearch.toLowerCase()) || 
    r.road_type.toLowerCase().includes(tableSearch.toLowerCase())
  );

  return (
    <div className="flex flex-col space-y-6 text-text font-sans pb-10">
      
      {/* Control Center Header & Action Bar */}
      <div className="bg-card rounded-2xl p-5 border border-border shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-success animate-pulse"></div>
            <h1 className="text-xl font-bold text-text">TrafficVision AI • Smart City Control Center</h1>
          </div>
          <p className="text-xs text-gray-500 mt-1">Live monitored corridors, real-time TomTom flow updates & active traffic alert management.</p>
        </div>

        <div className="flex items-center space-x-3">
          <button 
            onClick={() => {
              setShowPredictionLayer(!showPredictionLayer);
              toast.success(showPredictionLayer ? 'Switched to Live Traffic Layer' : 'AI Traffic Prediction Layer Active');
            }}
            className={`flex items-center space-x-2 border text-xs font-semibold px-3.5 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer ${showPredictionLayer ? 'bg-purple-600 border-purple-600 text-white hover:bg-purple-700' : 'bg-white hover:bg-gray-50 border-border text-gray-700'}`}
          >
            <Layers size={14} />
            <span>{showPredictionLayer ? 'Prediction Layer Active' : 'Enable AI Prediction'}</span>
          </button>

          <button 
            onClick={() => {
              loadRoadsData();
              loadDashboardStats();
              loadPredictionsData();
              loadTrafficSummaryData();
              fetchIncidentsAndLive(mapCenter);
              toast.success('Refreshed live traffic feeds');
            }}
            className="flex items-center space-x-2 bg-white hover:bg-gray-50 border border-border text-xs font-semibold px-3.5 py-2.5 rounded-xl text-gray-700 transition-all shadow-sm cursor-pointer"
          >
            <RefreshCw size={14} className="text-primary" />
            <span>Sync Live Feed</span>
          </button>
          
          <button 
            onClick={triggerLocateUser}
            className="flex items-center space-x-2 bg-primary hover:bg-primary-600 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-all shadow-md cursor-pointer"
          >
            <Navigation size={14} className="rotate-45" />
            <span>Locate Me</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Map & Collapsible Right Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* Central Map Column */}
        <div className={`${rightPanelOpen ? 'lg:col-span-8' : 'lg:col-span-12'} transition-all duration-300 flex flex-col`}>
          <div 
            ref={mapContainerRef} 
            className="relative h-[650px] w-full rounded-2xl overflow-hidden border border-border shadow-soft bg-card"
          >
            
            {/* Top-Left Floating Google Maps Style Search & Directions Toolbar */}
            <div className="absolute top-4 left-4 z-[1000] w-full max-w-sm flex flex-col space-y-3 pointer-events-none">
              
              {/* Search Input Box */}
              <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-border p-2 pointer-events-auto flex items-center space-x-2">
                <Search size={18} className="text-gray-400 ml-2 flex-shrink-0" />
                <input 
                  type="text" 
                  placeholder="Search roads, landmarks, POIs..." 
                  value={searchQuery}
                  onFocus={() => setShowHistory(true)}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="flex-1 bg-transparent py-1.5 text-xs outline-none text-text placeholder-gray-400"
                />

                {searchQuery && (
                  <button onClick={() => { setSearchQuery(''); setSuggestions([]); }} className="p-1 text-gray-400 hover:text-text">
                    <X size={15} />
                  </button>
                )}

                <button onClick={() => toast('Voice Search placeholder active')} className="p-1.5 text-primary hover:bg-gray-100 rounded-full" title="Voice Search">
                  <Mic size={15} />
                </button>

                <span className="w-px h-5 bg-border mx-1"></span>

                <button 
                  onClick={() => setNavOpen(!navOpen)} 
                  className={`p-2 rounded-xl transition-all ${navOpen ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                  title="Route Planner"
                >
                  <Navigation size={15} className="rotate-45" />
                </button>
              </div>

              {/* Autocomplete suggestions */}
              {suggestions.length > 0 && (
                <div className="bg-white rounded-2xl shadow-xl border border-border divide-y divide-gray-100 max-h-56 overflow-y-auto pointer-events-auto">
                  {suggestions.map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSelectPlace(item)}
                      className="w-full text-left px-4 py-2.5 hover:bg-gray-50 text-xs transition-all flex items-center space-x-2.5 text-text"
                    >
                      <MapPin size={14} className="text-primary flex-shrink-0" />
                      <div className="overflow-hidden">
                        <p className="font-semibold truncate">{item.name}</p>
                        <p className="text-[10px] text-gray-400 truncate">{item.address}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Recent & Favorites Dropdown */}
              {showHistory && suggestions.length === 0 && (
                <div className="bg-white rounded-2xl shadow-xl border border-border divide-y divide-gray-100 max-h-64 overflow-y-auto pointer-events-auto text-xs">
                  <div className="px-3 py-1.5 bg-gray-50 flex justify-between items-center text-[10px] font-bold text-gray-400 uppercase">
                    <span>Recent Searches</span>
                    <button onClick={() => setShowHistory(false)} className="text-primary capitalize">Close</button>
                  </div>
                  {recentSearches.slice(0, 4).map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSelectPlace({ name: item.place_name || item.query, address: item.place_name, latitude: item.latitude, longitude: item.longitude })}
                      className="w-full text-left px-4 py-2 hover:bg-gray-50 text-gray-600 truncate block"
                    >
                      {item.query}
                    </button>
                  ))}
                </div>
              )}

              {/* Floating Navigation Form Overlay */}
              {navOpen && (
                <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-border p-4 pointer-events-auto flex flex-col space-y-3">
                  <div className="flex justify-between items-center border-b border-border pb-2">
                    <span className="font-bold text-xs text-text flex items-center"><Route size={14} className="mr-1.5 text-primary" /> City Navigation Planner</span>
                    <button onClick={() => setNavOpen(false)} className="text-gray-400 hover:text-text"><X size={14} /></button>
                  </div>

                  <div className="space-y-2 relative">
                    <button 
                      onClick={reverseDirections}
                      className="absolute right-2 top-1/2 -translate-y-1/2 bg-white border border-border p-1 rounded-lg text-gray-400 hover:text-primary z-10"
                      title="Swap Source and Destination"
                    >
                      <ArrowUpDown size={12} />
                    </button>

                    <div className="relative">
                      <input 
                        type="text" 
                        placeholder="Source location..." 
                        value={selectedSource ? selectedSource.name : sourceInput}
                        onChange={(e) => { setSelectedSource(null); setSourceInput(e.target.value); }}
                        className="w-full bg-gray-50 border border-border rounded-xl px-3 py-1.5 text-xs outline-none pr-7 text-text"
                      />
                      {sourceSuggestions.length > 0 && (
                        <div className="absolute top-full left-0 right-0 bg-white border border-border shadow-lg rounded-xl mt-1 max-h-32 overflow-y-auto divide-y divide-gray-100 z-50">
                          {sourceSuggestions.map((item, idx) => (
                            <button
                              key={idx}
                              onClick={() => { setSelectedSource(item); setSourceInput(item.name); setSourceSuggestions([]); }}
                              className="w-full text-left px-3 py-1.5 hover:bg-gray-50 text-xs truncate"
                            >
                              {item.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="relative">
                      <input 
                        type="text" 
                        placeholder="Destination location..." 
                        value={selectedDest ? selectedDest.name : destInput}
                        onChange={(e) => { setSelectedDest(null); setDestInput(e.target.value); }}
                        className="w-full bg-gray-50 border border-border rounded-xl px-3 py-1.5 text-xs outline-none pr-7 text-text"
                      />
                      {destSuggestions.length > 0 && (
                        <div className="absolute top-full left-0 right-0 bg-white border border-border shadow-lg rounded-xl mt-1 max-h-32 overflow-y-auto divide-y divide-gray-100 z-50">
                          {destSuggestions.map((item, idx) => (
                            <button
                              key={idx}
                              onClick={() => { setSelectedDest(item); setDestInput(item.name); setDestSuggestions([]); }}
                              className="w-full text-left px-3 py-1.5 hover:bg-gray-50 text-xs truncate"
                            >
                              {item.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex space-x-2">
                    <button 
                      onClick={handleCalculateRoute}
                      disabled={loadingRoute || !selectedSource || !selectedDest}
                      className="flex-1 bg-primary hover:bg-primary-600 disabled:bg-gray-200 text-white font-semibold py-2 rounded-xl text-xs flex items-center justify-center space-x-1 cursor-pointer"
                    >
                      <Navigation size={12} className="rotate-45" />
                      <span>{loadingRoute ? 'Computing...' : 'Calculate Route'}</span>
                    </button>
                    <button onClick={clearDirections} className="bg-gray-100 text-gray-600 px-3 py-2 rounded-xl text-xs hover:bg-gray-200">
                      Clear
                    </button>
                  </div>

                  {/* Alternative route paths list */}
                  {routeData && (
                    <div className="pt-2 border-t border-border space-y-1.5">
                      <span className="text-[10px] uppercase font-bold text-gray-400 block">Routes</span>
                      <button
                        onClick={() => { setActiveRouteIdx(0); if (routeData?.best_route?.coordinates) setMapBounds(routeData.best_route.coordinates); }}
                        className={`w-full text-left p-2 rounded-xl border text-xs flex justify-between ${activeRouteIdx === 0 ? 'border-primary bg-primary-50/20 text-primary-900 font-bold' : 'border-border bg-white text-gray-600'}`}
                      >
                        <span>Best Route</span>
                        <span>{routeData.best_route.distance_km} km ({routeData.best_route.duration_minutes}m)</span>
                      </button>
                      {routeData.alternative_routes.map((alt, idx) => (
                        <button
                          key={idx}
                          onClick={() => { setActiveRouteIdx(idx + 1); if (alt?.coordinates) setMapBounds(alt.coordinates); }}
                          className={`w-full text-left p-2 rounded-xl border text-xs flex justify-between ${activeRouteIdx === idx + 1 ? 'border-primary bg-primary-50/20 text-primary-900 font-bold' : 'border-border bg-white text-gray-600'}`}
                        >
                          <span>Alternative {idx + 1}</span>
                          <span>{alt.distance_km} km ({alt.duration_minutes}m)</span>
                        </button>
                      ))}
                    </div>
                  )}

                </div>
              )}

            </div>

            {/* Clicked Road Details Card Overlay (Floating on Top Right or Bottom Left, avoiding center) */}
            {selectedRoad && (
              <div className="absolute bottom-6 left-6 z-[1000] w-full max-w-sm pointer-events-none">
                <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-border p-4 pointer-events-auto flex flex-col space-y-3 max-h-[480px] overflow-y-auto">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-base text-text">{selectedRoad.name}</h4>
                      <p className="text-[10px] uppercase font-bold text-gray-400 mt-0.5">{selectedRoad.road_type} Corridor • Limit {selectedRoad.speed_limit} km/h</p>
                    </div>
                    <button onClick={() => { setSelectedRoad(null); setRoadPredictions(null); }} className="text-gray-400 hover:text-text p-1">
                      <X size={16} />
                    </button>
                  </div>

                  {/* Speed Grid */}
                  <div className="grid grid-cols-2 gap-2 text-center text-xs">
                    <div className="bg-gray-50 rounded-xl p-2 border border-border">
                      <span className="text-[9px] font-bold text-gray-400 block uppercase">Current Speed</span>
                      <strong className="text-base text-text block mt-0.5">{selectedRoad.traffic_data?.average_speed || 40} <span className="text-[10px] font-normal">km/h</span></strong>
                      <span className="text-[8px] text-gray-400 block">Delay: {roadPredictions ? Math.round(roadPredictions.estimated_time_saved * 0.4) : 0}m</span>
                    </div>
                    <div className="bg-purple-50/50 rounded-xl p-2 border border-purple-100">
                      <span className="text-[9px] font-bold text-purple-700 block uppercase">Predicted Speed (30m)</span>
                      <strong className="text-base text-purple-900 block mt-0.5">{roadPredictions ? Math.round(roadPredictions.predicted_speed_30m) : 40} <span className="text-[10px] font-normal">km/h</span></strong>
                      <span className="text-[8px] text-purple-500 block">Conf: {roadPredictions ? Math.round(roadPredictions.confidence_score * 100) : 95}%</span>
                    </div>
                  </div>

                  {/* Congestion Status Bar */}
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-2">
                      <span className="text-[9px] font-bold text-gray-400 uppercase">Live:</span>
                      <span className="font-extrabold uppercase px-2 py-0.5 rounded text-[10px]" style={{ backgroundColor: `${getCongestionColor(selectedRoad.traffic_data?.congestion_level)}20`, color: getCongestionColor(selectedRoad.traffic_data?.congestion_level) }}>
                        {selectedRoad.traffic_data?.congestion_level || 'green'}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-[9px] font-bold text-purple-700 uppercase">AI (30m):</span>
                      <span className="font-extrabold uppercase px-2 py-0.5 rounded text-[10px]" style={{ backgroundColor: `${getCongestionColor(roadPredictions?.predicted_congestion_30m, true)}20`, color: getCongestionColor(roadPredictions?.predicted_congestion_30m, true) }}>
                        {roadPredictions?.predicted_congestion_30m || 'green'}
                      </span>
                    </div>
                  </div>

                  {/* Historical trend */}
                  {roadPredictions?.historical_trend && roadPredictions.historical_trend.length > 0 && (
                    <div className="bg-gray-50/70 p-2.5 rounded-xl border border-border">
                      <span className="text-[9px] font-bold text-gray-400 block uppercase mb-1">Historical Speed Trend (Last Hour)</span>
                      <div className="flex items-center justify-between text-[10px] text-gray-600">
                        {roadPredictions.historical_trend.map((t, idx) => (
                          <div key={idx} className="text-center">
                            <span className="block text-[8px] text-gray-400">{t.time}</span>
                            <span className="font-bold">{Math.round(t.speed)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Forecast details */}
                  {roadPredictions && (
                    <div className="bg-purple-50/20 p-2.5 rounded-xl border border-purple-100/50 text-[10px] space-y-1">
                      <span className="text-[9px] font-bold text-purple-700 block uppercase">AI Traffic Forecast</span>
                      <div className="grid grid-cols-3 gap-1 text-center">
                        <div>
                          <span className="text-gray-400 block text-[8px]">In 30m</span>
                          <span className="font-bold text-purple-800">{Math.round(roadPredictions.predicted_speed_30m)} km/h</span>
                        </div>
                        <div>
                          <span className="text-gray-400 block text-[8px]">In 1h</span>
                          <span className="font-bold text-purple-800">{Math.round(roadPredictions.predicted_speed_1h)} km/h</span>
                        </div>
                        <div>
                          <span className="text-gray-400 block text-[8px]">In 2h</span>
                          <span className="font-bold text-purple-800">{Math.round(roadPredictions.predicted_speed_2h)} km/h</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* AI Recommendation Box */}
                  {roadPredictions && (
                    <div className="bg-gradient-to-br from-primary-50 to-primary-100/50 border border-primary-100 p-3 rounded-xl text-xs space-y-2">
                      <div className="flex items-center space-x-1.5 text-primary-800 font-bold">
                        <TrendingUp size={14} />
                        <span>AI Traffic Prediction Insights</span>
                      </div>
                      <p className="text-[11px] text-gray-600 leading-relaxed">{roadPredictions.ai_recommendation}</p>
                      
                      {roadPredictions.suggested_alternate_route && (
                        <div className="pt-1.5 border-t border-primary-200/50 flex justify-between items-center text-[10px]">
                          <div>
                            <span className="text-gray-400 block">Suggested Alternate Route</span>
                            <span className="font-bold text-primary-800">{roadPredictions.suggested_alternate_route}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-gray-400 block">Est. Time Saved</span>
                            <span className="font-extrabold text-success block">{roadPredictions.estimated_time_saved} mins</span>
                          </div>
                        </div>
                      )}
                      
                      <div className="pt-1 border-t border-primary-200/50 flex justify-between items-center text-[10px]">
                        <span className="text-gray-400">Best Departure Time</span>
                        <span className="font-bold text-primary-850">{roadPredictions.best_departure_time}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Map Container */}
            <MapContainer 
              center={mapCenter} 
              zoom={mapZoom} 
              className="w-full h-full z-10"
              zoomControl={true}
            >
              {/* Base OpenStreetMap layer */}
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              {/* TomTom Traffic Flow raster overlay matching road centerline geometries */}
              {authToken && (
                <TileLayer
                  url={`http://localhost:8000/api/traffic/tiles/flow/{z}/{x}/{y}.png?style=absolute&token=${authToken}`}
                  opacity={0.85}
                />
              )}

              <MapController center={mapCenter} zoom={mapZoom} bounds={mapBounds} />

              {/* Render City Monitored Road Polylines (Colored by live congestion, smooth rounded caps & joins) */}
              {roads.map((rd) => {
                const points = rd.coordinates?.points || [];
                if (points.length < 2) return null;

                const pred = predictions.find(p => p.road_id === rd.id);
                const currentLevel = rd.traffic_data?.congestion_level;
                const predLevel = pred ? pred.predicted_congestion_30m : currentLevel;
                const levelToUse = showPredictionLayer ? predLevel : currentLevel;
                const color = getCongestionColor(levelToUse, showPredictionLayer);
                const isSelected = selectedRoad?.id === rd.id;

                return (
                  <Polyline
                    key={rd.id}
                    positions={points}
                    color={color}
                    weight={isSelected ? 6 : 4.5}
                    lineCap="round"
                    lineJoin="round"
                    opacity={0.85}
                    eventHandlers={{
                      click: () => handleRoadClick(rd)
                    }}
                  >
                    <Popup>
                      <div className="p-1 text-xs space-y-1">
                        <p className="font-bold text-text">{rd.name}</p>
                        <p className="text-[10px] text-gray-500">Type: {rd.road_type}</p>
                        <p className="text-[10px] font-bold" style={{ color }}>
                          {showPredictionLayer ? `Pred Speed: ${pred ? Math.round(pred.predicted_speed_30m) : 40} km/h` : `Speed: ${rd.traffic_data?.average_speed || 40} km/h`}
                        </p>
                      </div>
                    </Popup>
                  </Polyline>
                );
              })}

              {/* Draw navigation route sliced into live traffic delay sections (NO directional arrows) */}
              {activeRoute && activeRoute.segmented_coordinates && activeRoute.segmented_coordinates.map((seg, idx) => (
                <Polyline 
                  key={idx}
                  positions={seg.coordinates} 
                  color={seg.color || "#2563eb"} 
                  weight={6} 
                  lineCap="round"
                  lineJoin="round"
                  opacity={0.95} 
                />
              ))}
              {activeRoute && (!activeRoute.segmented_coordinates || activeRoute.segmented_coordinates.length === 0) && activeRoute.coordinates && (
                <Polyline 
                  positions={activeRoute.coordinates} 
                  color="#2563eb" 
                  weight={6} 
                  lineCap="round"
                  lineJoin="round"
                  opacity={0.95} 
                />
              )}

              {/* Markers for user location, search place & route endpoints */}
              {userLocation && (
                <Marker position={userLocation} icon={userIcon}>
                  <Popup><p className="font-bold text-xs text-primary">Your Location</p></Popup>
                </Marker>
              )}

              {selectedPlace && (
                <Marker position={[selectedPlace.lat, selectedPlace.lon]} icon={searchPinIcon}>
                  <Popup><p className="font-bold text-xs text-primary">{selectedPlace.name}</p></Popup>
                </Marker>
              )}

              {selectedSource && (
                <Marker position={[selectedSource.latitude, selectedSource.longitude]} icon={sourceIcon}>
                  <Popup><p className="font-bold text-xs text-success">Route Origin: {selectedSource.name}</p></Popup>
                </Marker>
              )}

              {selectedDest && (
                <Marker position={[selectedDest.latitude, selectedDest.longitude]} icon={destIcon}>
                  <Popup><p className="font-bold text-xs text-danger">Route Destination: {selectedDest.name}</p></Popup>
                </Marker>
              )}

              {/* Incidents markers */}
              {incidents.map((inc) => (
                <Marker key={inc.id} position={[inc.latitude, inc.longitude]} icon={getIncidentIcon(inc.title, inc.severity)}>
                  <Popup>
                    <div className="p-2 space-y-1 text-xs">
                      <p className="font-bold text-text">{inc.title}</p>
                      <p className="text-[11px] text-gray-600">{inc.description}</p>
                      <p className="text-[10px] font-bold text-red-500">Delay: {Math.round(inc.delay/60)} mins</p>
                    </div>
                  </Popup>
                </Marker>
              ))}

            </MapContainer>
          </div>
        </div>

        {/* Collapsible Right-Side Panel: AI Insights Panel */}
        {rightPanelOpen && (
          <div className="lg:col-span-4 bg-card rounded-2xl border border-border p-5 shadow-soft flex flex-col space-y-5 max-h-[650px] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-border pb-3">
              <h3 className="font-bold text-sm text-text flex items-center space-x-2">
                <TrendingUp size={16} className="text-primary" />
                <span>AI Traffic Insights Feed</span>
              </h3>
              <button onClick={() => setRightPanelOpen(false)} className="text-gray-400 hover:text-text p-1">
                <ChevronRight size={18} />
              </button>
            </div>

            {/* AI Summary Banner */}
            {trafficSummary && (
              <div className="bg-gradient-to-br from-purple-600 to-indigo-700 text-white p-3.5 rounded-xl shadow-md space-y-2">
                <div>
                  <span className="text-[9px] font-bold uppercase tracking-wider text-purple-250">City Grid Summary</span>
                  <div className="flex items-baseline justify-between mt-1">
                    <p className="font-black text-lg">{trafficSummary.average_speed} km/h</p>
                    <span className="text-[9px] bg-purple-500/30 px-2 py-0.5 rounded font-semibold uppercase">{trafficSummary.traffic_trend} Trend</span>
                  </div>
                  <p className="text-[10px] text-purple-100 mt-1">Prediction Accuracy: {(trafficSummary.prediction_accuracy * 100).toFixed(1)}%</p>
                </div>
                
                <div className="pt-2 border-t border-purple-500/30 grid grid-cols-2 gap-1 text-[10px] text-purple-200">
                  <div>
                    <span>Current Congestion</span>
                    <strong className="block text-white text-xs">{trafficSummary.current_congestion_level}%</strong>
                  </div>
                  <div>
                    <span>Predicted (30m)</span>
                    <strong className="block text-white text-xs">{trafficSummary.predicted_congestion_level}%</strong>
                  </div>
                </div>
              </div>
            )}

            {/* Most Congested Roads */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-red-500 tracking-wider flex items-center justify-between">
                <span>Most Congested Corridors</span>
                <AlertTriangle size={12} />
              </span>
              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {trafficSummary?.most_congested_roads?.map((rd, idx) => (
                  <button 
                    key={idx}
                    onClick={() => {
                      const roadObj = roads.find(r => r.id === rd.road_id);
                      if (roadObj) handleRoadClick(roadObj);
                    }}
                    className="w-full text-left p-2.5 rounded-xl bg-red-50/20 border border-red-100/50 hover:bg-red-50/50 transition-all flex justify-between items-center text-xs"
                  >
                    <div>
                      <p className="font-bold text-text truncate max-w-[150px]">{rd.road_name}</p>
                      <span className="text-[9px] text-red-600 font-extrabold uppercase bg-red-100 px-1 py-0.2 rounded">HEAVY</span>
                    </div>
                    <span className="font-extrabold text-red-650">{rd.current_speed} km/h</span>
                  </button>
                ))}
                {(!trafficSummary || trafficSummary.most_congested_roads?.length === 0) && (
                  <p className="text-[10px] text-gray-400 p-2">Grid traffic is flowing normally.</p>
                )}
              </div>
            </div>

            {/* Fastest Roads */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold text-green-600 tracking-wider flex items-center justify-between">
                <span>Fastest Corridors</span>
                <Compass size={12} />
              </span>
              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {trafficSummary?.fastest_roads?.map((rd, idx) => (
                  <button 
                    key={idx}
                    onClick={() => {
                      const roadObj = roads.find(r => r.id === rd.road_id);
                      if (roadObj) handleRoadClick(roadObj);
                    }}
                    className="w-full text-left p-2.5 rounded-xl bg-green-50/20 border border-green-100/50 hover:bg-green-50/50 transition-all flex justify-between items-center text-xs"
                  >
                    <div>
                      <p className="font-bold text-text truncate max-w-[150px]">{rd.road_name}</p>
                      <span className="text-[9px] text-green-600 font-extrabold uppercase bg-green-100 px-1 py-0.2 rounded">SMOOTH</span>
                    </div>
                    <span className="font-extrabold text-green-650">{rd.current_speed} km/h</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Weather & Active Incidents Summary */}
            <div className="space-y-2 flex-1 flex flex-col min-h-0">
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider flex items-center justify-between border-t border-border pt-3">
                <span>Junctions & Weather Alert</span>
                <CloudSun size={12} />
              </span>
              {weather && (
                <div className="p-2.5 rounded-xl bg-gray-50 border border-border flex items-center justify-between text-xs">
                  <div>
                    <strong className="text-gray-700 block">{weather.condition} Conditions</strong>
                    <span className="text-[10px] text-gray-500">Temp: {weather.temperature}°C • Visibility: {weather.visibility}km</span>
                  </div>
                  <span className="text-xl">☀️</span>
                </div>
              )}
            </div>

          </div>
        )}

      </div>

      {/* Button to reopen Right Panel if collapsed */}
      {!rightPanelOpen && (
        <div className="flex justify-end">
          <button 
            onClick={() => setRightPanelOpen(true)}
            className="flex items-center space-x-2 bg-card hover:bg-gray-50 border border-border text-xs font-semibold px-4 py-2 rounded-xl text-gray-700 shadow-soft cursor-pointer"
          >
            <ChevronLeft size={16} />
            <span>Open Incident & Congestion Feed</span>
          </button>
        </div>
      )}

      {/* Bottom Dashboard Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4">
        <div className="bg-card rounded-2xl border border-border p-4 shadow-soft">
          <span className="text-[10px] text-gray-400 font-bold uppercase block">Network Speed</span>
          <strong className="text-xl text-text mt-1 block">{dashboardStats.average_speed} <span className="text-xs font-normal">km/h</span></strong>
        </div>
        <div className="bg-card rounded-2xl border border-border p-4 shadow-soft">
          <span className="text-[10px] text-gray-400 font-bold uppercase block">Active Roads</span>
          <strong className="text-xl text-text mt-1 block">{dashboardStats.total_roads}</strong>
        </div>
        <div className="bg-card rounded-2xl border border-border p-4 shadow-soft">
          <span className="text-[10px] text-gray-400 font-bold uppercase block">Congested Corridors</span>
          <strong className="text-xl text-danger mt-1 block">{dashboardStats.congested_roads_count}</strong>
        </div>
        <div className="bg-card rounded-2xl border border-border p-4 shadow-soft">
          <span className="text-[10px] text-gray-400 font-bold uppercase block">Active Incidents</span>
          <strong className="text-xl text-amber-500 mt-1 block">{dashboardStats.active_alerts_count}</strong>
        </div>
        <div className="bg-card rounded-2xl border border-border p-4 shadow-soft">
          <span className="text-[10px] text-gray-400 font-bold uppercase block">System Refresh</span>
          <strong className="text-sm text-success mt-1 block flex items-center"><span className="w-2 h-2 rounded-full bg-success mr-2 animate-ping"></span> Live 30s</strong>
        </div>
      </div>

      {/* Professional Bottom Data Table of Monitored Roads */}
      <div className="bg-card rounded-2xl border border-border p-6 shadow-soft space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
          <div>
            <h3 className="text-base font-bold text-text flex items-center space-x-2">
              <Table size={18} className="text-primary" />
              <span>City Monitored Corridors & Road Status</span>
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">Click any row to focus and view detailed traffic parameters on the live map.</p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Filter roads by name..." 
              value={tableSearch}
              onChange={(e) => setTableSearch(e.target.value)}
              className="w-full bg-gray-50 border border-border rounded-xl pl-9 pr-3 py-1.5 text-xs outline-none text-text"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-gray-400 uppercase text-[10px] font-bold tracking-wider">
                <th className="py-3 px-4">Road Name</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Speed Limit</th>
                <th className="py-3 px-4">Current Speed</th>
                <th className="py-3 px-4">Vehicle Count</th>
                <th className="py-3 px-4">Traffic Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredRoads.map((rd) => {
                const level = rd.traffic_data?.congestion_level || 'green';
                const color = getCongestionColor(level);
                return (
                  <tr 
                    key={rd.id} 
                    onClick={() => handleRoadClick(rd)}
                    className="hover:bg-gray-50/60 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-4 font-bold text-text">{rd.name}</td>
                    <td className="py-3.5 px-4 text-gray-500">{rd.road_type}</td>
                    <td className="py-3.5 px-4 text-gray-600">{rd.speed_limit} km/h</td>
                    <td className="py-3.5 px-4 font-extrabold" style={{ color }}>{rd.traffic_data?.average_speed || 40} km/h</td>
                    <td className="py-3.5 px-4 font-semibold text-text">{rd.traffic_data?.vehicle_count || 0}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase" style={{ backgroundColor: `${color}20`, color }}>
                        {level}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button className="text-primary hover:underline font-semibold">Focus Map →</button>
                    </td>
                  </tr>
                );
              })}
              {filteredRoads.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-gray-400">No corridors match filter query.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <TrafficLegend />
    </div>
  );
};

export default TrafficMonitoring;
