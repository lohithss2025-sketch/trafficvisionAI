import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { 
  searchPlace, 
  reverseGeocode,
  getTomTomRoute, 
  startNavigationSession,
  stopNavigationSession,
  checkReroute
} from '../services/trafficService';
import { 
  Navigation, MapPin, Compass, AlertCircle, Clock, 
  CheckCircle2, ChevronRight, ArrowUpDown, ShieldAlert,
  Play, Square, BellRing, Star, X, Map as MapIcon,
  Sparkles, Home, Briefcase, Search, Layers, Plus, Minus,
  CornerUpRight, CornerUpLeft, ArrowUp, Zap, RotateCcw
} from 'lucide-react';
import TrafficLegend from '../components/TrafficLegend';
import toast from 'react-hot-toast';

// Setup Map Bounds & View Controller
const MapController = ({ fromLoc, toLoc, routeCoords, userPos, mapPin }) => {
  const map = useMap();

  useEffect(() => {
    if (routeCoords && routeCoords.length > 0) {
      const bounds = L.latLngBounds(routeCoords);
      map.fitBounds(bounds, { padding: [80, 80], maxZoom: 15 });
    } else if (fromLoc && toLoc) {
      const bounds = L.latLngBounds([
        [fromLoc.latitude, fromLoc.longitude],
        [toLoc.latitude, toLoc.longitude]
      ]);
      map.fitBounds(bounds, { padding: [100, 100], maxZoom: 14 });
    } else if (mapPin) {
      map.flyTo([mapPin.latitude, mapPin.longitude], 15, { animate: true });
    } else if (fromLoc) {
      map.flyTo([fromLoc.latitude, fromLoc.longitude], 14, { animate: true });
    }
  }, [fromLoc, toLoc, routeCoords, mapPin, map]);

  return null;
};

// Map Click Listener
const MapClickHandler = ({ onMapClick }) => {
  useMapEvents({
    click: (e) => {
      onMapClick(e.latlng);
    }
  });
  return null;
};

// Custom Marker Icons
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

const userPosIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [28, 45],
  iconAnchor: [14, 45],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const pinIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-gold.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const NavigationPage = () => {
  // --- Locations & Queries ---
  const [fromQuery, setFromQuery] = useState('Current Location');
  const [toQuery, setToQuery] = useState('');
  
  const [fromLocation, setFromLocation] = useState({
    id: 'start_default',
    name: 'Chennai Central',
    address: 'Kannappar Thidal, Periyamet, Chennai',
    latitude: 13.0827,
    longitude: 80.2707,
    type: 'Station'
  });
  const [toLocation, setToLocation] = useState(null);

  // --- Search Autocomplete ---
  const [fromSuggestions, setFromSuggestions] = useState([]);
  const [toSuggestions, setToSuggestions] = useState([]);
  const [focusedField, setFocusedField] = useState(null); // 'from' | 'to' | 'topSearch'
  const [searchLoading, setSearchLoading] = useState(false);
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState(-1);

  // Top Map Search Bar
  const [mapSearchQuery, setMapSearchQuery] = useState('');
  const [mapSearchResults, setMapSearchResults] = useState([]);
  const [mapSearchPin, setMapSearchPin] = useState(null);

  // --- Routing & Preview ---
  const [routeResult, setRouteResult] = useState(null);
  const [selectedRouteIdx, setSelectedRouteIdx] = useState(0);
  const [routeLoading, setRouteLoading] = useState(false);

  // --- Active Navigation ---
  const [isNavigating, setIsNavigating] = useState(false);
  const [navStepIdx, setNavStepIdx] = useState(0);
  const [navUserPos, setNavUserPos] = useState(null);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [rerouteProposal, setRerouteProposal] = useState(null);

  // --- Map Controls ---
  const [showTrafficLayer, setShowTrafficLayer] = useState(true);
  const mapRef = useRef(null);

  // Saved & Recent Locations
  const savedLocations = [
    { name: "Home", address: "Chennai Central, Periyamet", latitude: 13.0827, longitude: 80.2707, icon: Home },
    { name: "Work", address: "OMR Tech Park, Navalur", latitude: 12.8440, longitude: 80.2265, icon: Briefcase },
    { name: "Marina Beach", address: "Kamarajar Salai, Triplicane, Chennai", latitude: 13.0475, longitude: 80.2824, icon: Star },
    { name: "Chennai Airport", address: "Meenambakkam, Chennai", latitude: 12.9941, longitude: 80.1709, icon: Star },
    { name: "Anna Salai", address: "Mount Road, Thousand Lights, Chennai", latitude: 13.0604, longitude: 80.2496, icon: Star }
  ];

  // Debounced Search Cache & Controller
  const searchCache = useRef({});

  // Fetch Autocomplete for FROM input
  useEffect(() => {
    if (focusedField !== 'from' || fromQuery.length < 2 || fromQuery === 'Current Location') {
      setFromSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      const qKey = fromQuery.trim().toLowerCase();
      if (searchCache.current[qKey]) {
        setFromSuggestions(searchCache.current[qKey]);
        return;
      }
      setSearchLoading(true);
      try {
        const res = await searchPlace(encodeURIComponent(fromQuery));
        const results = res.results || [];
        searchCache.current[qKey] = results;
        setFromSuggestions(results);
      } catch (err) {
        console.error("From search failed", err);
      } finally {
        setSearchLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [fromQuery, focusedField]);

  // Fetch Autocomplete for TO input
  useEffect(() => {
    if (focusedField !== 'to' || toQuery.length < 2) {
      setToSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      const qKey = toQuery.trim().toLowerCase();
      if (searchCache.current[qKey]) {
        setToSuggestions(searchCache.current[qKey]);
        return;
      }
      setSearchLoading(true);
      try {
        const res = await searchPlace(encodeURIComponent(toQuery));
        const results = res.results || [];
        searchCache.current[qKey] = results;
        setToSuggestions(results);
      } catch (err) {
        console.error("To search failed", err);
      } finally {
        setSearchLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [toQuery, focusedField]);

  // Fetch Autocomplete for Top Map Search Bar
  useEffect(() => {
    if (focusedField !== 'topSearch' || mapSearchQuery.length < 2) {
      setMapSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      const qKey = mapSearchQuery.trim().toLowerCase();
      if (searchCache.current[qKey]) {
        setMapSearchResults(searchCache.current[qKey]);
        return;
      }
      setSearchLoading(true);
      try {
        const res = await searchPlace(encodeURIComponent(mapSearchQuery));
        const results = res.results || [];
        searchCache.current[qKey] = results;
        setMapSearchResults(results);
      } catch (err) {
        console.error("Top search failed", err);
      } finally {
        setSearchLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [mapSearchQuery, focusedField]);

  // --- Handlers ---
  const handleSelectFrom = (item) => {
    setFromLocation({
      id: item.id || Math.random(),
      name: item.name,
      address: item.address,
      latitude: item.latitude,
      longitude: item.longitude,
      type: item.type || 'Location'
    });
    setFromQuery(item.name);
    setFromSuggestions([]);
    setFocusedField(null);
    setRouteResult(null);
  };

  const handleSelectTo = (item) => {
    setToLocation({
      id: item.id || Math.random(),
      name: item.name,
      address: item.address,
      latitude: item.latitude,
      longitude: item.longitude,
      type: item.type || 'Location'
    });
    setToQuery(item.name);
    setToSuggestions([]);
    setFocusedField(null);
    setRouteResult(null);
  };

  const handleSelectMapPin = (item) => {
    const loc = {
      id: item.id || Math.random(),
      name: item.name,
      address: item.address,
      latitude: item.latitude,
      longitude: item.longitude,
      type: item.type || 'POI'
    };
    setMapSearchPin(loc);
    setMapSearchQuery(item.name);
    setMapSearchResults([]);
    setFocusedField(null);
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }
    const tid = toast.loading("Acquiring GPS location...");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const revData = await reverseGeocode(latitude, longitude);
          const name = revData.name || revData.address || "Current Location";
          const loc = {
            id: 'gps_current',
            name: name,
            address: revData.address || `Lat: ${latitude.toFixed(4)}, Lon: ${longitude.toFixed(4)}`,
            latitude,
            longitude,
            type: 'Current Position'
          };
          setFromLocation(loc);
          setFromQuery(name);
          toast.success("Location set to current GPS position", { id: tid });
        } catch {
          const loc = {
            id: 'gps_current',
            name: 'Current Location',
            address: 'Chennai, Tamil Nadu',
            latitude,
            longitude,
            type: 'GPS'
          };
          setFromLocation(loc);
          setFromQuery('Current Location');
          toast.success("GPS Location acquired", { id: tid });
        }
      },
      (err) => {
        toast.error("Unable to get current location", { id: tid });
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // Swap FROM and TO locations completely
  const handleSwapLocations = () => {
    const tempQuery = fromQuery;
    const tempLoc = fromLocation;

    setFromQuery(toQuery || (toLocation ? toLocation.name : ''));
    setFromLocation(toLocation);

    setToQuery(tempQuery || (tempLoc ? tempLoc.name : ''));
    setToLocation(tempLoc);

    setRouteResult(null);
    setIsNavigating(false);
    toast.success("Locations swapped");
  };

  // Keyboard navigation for dropdowns
  const handleKeyDown = (e, suggestions, onSelect) => {
    if (suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSuggestionIdx((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSuggestionIdx((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeSuggestionIdx >= 0 && activeSuggestionIdx < suggestions.length) {
        onSelect(suggestions[activeSuggestionIdx]);
      }
    } else if (e.key === 'Escape') {
      setFocusedField(null);
    }
  };

  // Fetch Routes
  const handleGetDirections = async () => {
    if (!fromLocation || !toLocation) {
      toast.error("Please specify both starting location and destination");
      return;
    }
    setRouteLoading(true);
    setRouteResult(null);
    setIsNavigating(false);

    try {
      const res = await getTomTomRoute(
        { latitude: fromLocation.latitude, longitude: fromLocation.longitude },
        { latitude: toLocation.latitude, longitude: toLocation.longitude }
      );
      setRouteResult(res);
      setSelectedRouteIdx(0);
      toast.success("Found fastest traffic-aware routes!");
    } catch (err) {
      console.error("Routing error:", err);
      toast.error("Failed to calculate routes. Please verify internet connection.");
    } finally {
      setRouteLoading(false);
    }
  };

  // Process all available routes from backend response
  const getAllRoutes = useCallback(() => {
    if (!routeResult) return [];
    const list = [];
    if (routeResult.best_route) {
      list.push({
        ...routeResult.best_route,
        tag: 'FASTEST',
        badge: 'RECOMMENDED',
        color: '#2563eb'
      });
    }
    if (routeResult.alternative_routes && routeResult.alternative_routes.length > 0) {
      routeResult.alternative_routes.forEach((r, idx) => {
        const isShorter = r.distanceMeters < (routeResult.best_route?.distanceMeters || Infinity);
        list.push({
          ...r,
          tag: isShorter ? 'SHORTEST' : `ALT ${idx + 1}`,
          badge: isShorter ? 'LESS DISTANCE' : 'ALTERNATIVE',
          color: idx === 0 ? '#64748b' : '#94a3b8'
        });
      });
    }
    return list;
  }, [routeResult]);

  const allRoutes = getAllRoutes();
  const activeRoute = allRoutes[selectedRouteIdx] || allRoutes[0];

  // Start Active Navigation
  const handleStartNavigation = async () => {
    if (!activeRoute) return;
    setIsNavigating(true);
    setNavStepIdx(0);
    const coords = activeRoute.routeGeometry || [];
    if (coords.length > 0) {
      setNavUserPos(coords[0]);
    }
    toast.success("Navigation started! Drive safely.");

    try {
      const session = await startNavigationSession({
        source_name: fromLocation.name,
        source_lat: fromLocation.latitude,
        source_lon: fromLocation.longitude,
        dest_name: toLocation.name,
        dest_lat: toLocation.latitude,
        dest_lon: toLocation.longitude,
        route_details: {
          distance: activeRoute.distanceMeters,
          duration: activeRoute.travelTimeSeconds,
          delay: activeRoute.trafficDelaySeconds
        }
      });
      if (session?.id) setActiveSessionId(session.id);
    } catch (e) {
      console.warn("Navigation session tracking notice:", e);
    }
  };

  // Stop Active Navigation
  const handleStopNavigation = async () => {
    setIsNavigating(false);
    setNavUserPos(null);
    setRerouteProposal(null);
    toast("Navigation ended", { icon: "🏁" });

    if (activeSessionId) {
      try {
        await stopNavigationSession({ session_id: activeSessionId, status: "completed" });
      } catch (e) {
        console.warn("Stop session notice:", e);
      }
      setActiveSessionId(null);
    }
  };

  // Simulation tick for active navigation position tracking
  useEffect(() => {
    if (!isNavigating || !activeRoute || !activeRoute.routeGeometry) return;
    const coords = activeRoute.routeGeometry;
    if (coords.length === 0) return;

    const interval = setInterval(() => {
      setNavUserPos((prev) => {
        if (!prev) return coords[0];
        const currentIdx = coords.findIndex(c => c[0] === prev[0] && c[1] === prev[1]);
        const nextIdx = currentIdx + 1;
        if (nextIdx < coords.length) {
          if (nextIdx % 10 === 0 && activeRoute.instructions) {
            const stepIndex = Math.min(Math.floor(nextIdx / 15), activeRoute.instructions.length - 1);
            setNavStepIdx(stepIndex);
          }
          return coords[nextIdx];
        } else {
          toast.success("You have arrived at your destination!");
          handleStopNavigation();
          return coords[coords.length - 1];
        }
      });
    }, 2000);

    return () => clearInterval(interval);
  }, [isNavigating, activeRoute]);

  // Periodic navigation check for rerouting & traffic warnings
  useEffect(() => {
    if (!isNavigating || !activeRoute || !activeSessionId) return;

    const timer = setInterval(async () => {
      try {
        const check = await checkReroute({
          session_id: activeSessionId,
          current_lat: navUserPos ? navUserPos[0] : fromLocation.latitude,
          current_lon: navUserPos ? navUserPos[1] : fromLocation.longitude,
          route_geometry: activeRoute.routeGeometry,
          destination_lat: toLocation.latitude,
          destination_lon: toLocation.longitude
        });
        if (check?.reroute_recommended && check?.new_route) {
          setRerouteProposal({
            timeSavedMin: Math.round((check.time_saved_seconds || 300) / 60),
            newRoute: check.new_route
          });
        }
      } catch (e) {
        // silent check
      }
    }, 25000);

    return () => clearInterval(timer);
  }, [isNavigating, activeRoute, activeSessionId, navUserPos, fromLocation, toLocation]);

  // Map Click handler to set start/dest
  const handleMapClick = (latlng) => {
    if (focusedField === 'from') {
      const loc = {
        id: Math.random(),
        name: `Map Point (${latlng.lat.toFixed(3)}, ${latlng.lng.toFixed(3)})`,
        address: `${latlng.lat.toFixed(4)}, ${latlng.lng.toFixed(4)}`,
        latitude: latlng.lat,
        longitude: latlng.lng,
        type: 'Point on Map'
      };
      setFromLocation(loc);
      setFromQuery(loc.name);
      setFocusedField(null);
    } else if (focusedField === 'to' || !toLocation) {
      const loc = {
        id: Math.random(),
        name: `Destination Pin (${latlng.lat.toFixed(3)}, ${latlng.lng.toFixed(3)})`,
        address: `${latlng.lat.toFixed(4)}, ${latlng.lng.toFixed(4)}`,
        latitude: latlng.lat,
        longitude: latlng.lng,
        type: 'Destination Pin'
      };
      setToLocation(loc);
      setToQuery(loc.name);
      setFocusedField(null);
    }
  };

  return (
    <div className="relative w-full h-[calc(100vh-73px)] bg-gray-100 flex flex-col font-sans overflow-hidden">

      {/* --- FLOATING TOP MAP SEARCH BAR (Desktop) --- */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 w-11/12 max-w-md hidden sm:block">
        <div className="relative">
          <div className="flex items-center bg-white/95 backdrop-blur-md px-4 py-3 rounded-2xl shadow-xl border border-gray-200/80 transition-all focus-within:ring-2 focus-within:ring-primary">
            <Search size={18} className="text-gray-400 mr-2 shrink-0" />
            <input
              type="text"
              value={mapSearchQuery}
              onChange={(e) => {
                setMapSearchQuery(e.target.value);
                setFocusedField('topSearch');
              }}
              onFocus={() => setFocusedField('topSearch')}
              placeholder="Search roads, landmarks, POIs in Chennai..."
              className="bg-transparent border-none text-sm text-gray-800 placeholder-gray-400 focus:outline-none w-full"
            />
            {mapSearchQuery && (
              <button
                onClick={() => {
                  setMapSearchQuery('');
                  setMapSearchResults([]);
                  setMapSearchPin(null);
                }}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* Autocomplete Dropdown for Top Map Search */}
          {focusedField === 'topSearch' && mapSearchResults.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-gray-100 max-h-64 overflow-y-auto divide-y divide-gray-50 z-50 animate-fade-in">
              {mapSearchResults.map((item, i) => (
                <div
                  key={i}
                  onClick={() => handleSelectMapPin(item)}
                  className="p-3 hover:bg-gray-50 cursor-pointer flex items-start space-x-3 transition-colors"
                >
                  <MapPin size={16} className="text-primary mt-1 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-800 truncate">{item.name}</p>
                    <p className="text-[11px] text-gray-500 truncate">{item.address}</p>
                  </div>
                  <span className="text-[9px] uppercase font-bold px-2 py-0.5 rounded-full bg-blue-50 text-primary">
                    {item.type || 'POI'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* --- COMPACT MAP CONTROLS (Top Right) --- */}
      <div className="absolute top-4 right-4 z-20 flex flex-col gap-2">
        <button
          onClick={() => setShowTrafficLayer(!showTrafficLayer)}
          className={`p-3 rounded-2xl shadow-xl border transition-all cursor-pointer ${
            showTrafficLayer 
              ? 'bg-primary text-white border-primary shadow-primary/30' 
              : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
          }`}
          title="Toggle Traffic Overlay"
        >
          <Layers size={18} />
        </button>

        <button
          onClick={handleUseCurrentLocation}
          className="p-3 bg-white text-gray-700 hover:text-primary rounded-2xl shadow-xl border border-gray-200 hover:bg-gray-50 transition-all cursor-pointer"
          title="My Location GPS"
        >
          <Compass size={18} />
        </button>
      </div>

      {/* --- LIVE NAVIGATION ALERT OVERLAY BANNER --- */}
      {isNavigating && rerouteProposal && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 w-11/12 max-w-lg bg-amber-500 text-white rounded-2xl shadow-2xl p-4 flex items-center justify-between animate-bounce">
          <div className="flex items-center space-x-3">
            <Zap size={22} className="animate-pulse" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider">Better Route Available!</p>
              <p className="text-xs opacity-90">Save ~{rerouteProposal.timeSavedMin} mins by switching path now.</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => {
                setRouteResult({
                  best_route: rerouteProposal.newRoute,
                  alternative_routes: []
                });
                setSelectedRouteIdx(0);
                setRerouteProposal(null);
                toast.success("Rerouted to faster path!");
              }}
              className="px-3 py-1.5 bg-white text-amber-600 rounded-xl text-xs font-bold shadow hover:bg-amber-50 cursor-pointer"
            >
              Use New Route
            </button>
            <button
              onClick={() => setRerouteProposal(null)}
              className="p-1 text-white/80 hover:text-white"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* --- MAIN FLOATING ROUTE PLANNER CARD (Left side) --- */}
      <div className="absolute top-4 left-4 z-30 w-full max-w-[400px] max-h-[calc(100vh-100px)] flex flex-col pointer-events-none">
        <div className="bg-white/95 backdrop-blur-md rounded-[20px] shadow-2xl border border-gray-200/80 p-5 pointer-events-auto flex flex-col space-y-4 overflow-y-auto max-h-full scrollbar-thin">
          
          {/* Planner Header */}
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                <Navigation size={20} />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900 leading-none">Route Planner</h2>
                <p className="text-[11px] text-gray-500 mt-1 font-medium">Chennai Real-time Traffic Navigation</p>
              </div>
            </div>
            {isNavigating && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 animate-pulse">
                NAVIGATING
              </span>
            )}
          </div>

          {/* ACTIVE NAVIGATION DISPLAY MODE */}
          {isNavigating ? (
            <div className="space-y-4 animate-fade-in">
              {/* Maneuver Card */}
              <div className="bg-gradient-to-br from-primary to-primary-700 text-white rounded-2xl p-4 shadow-lg flex items-center space-x-4">
                <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <CornerUpRight size={28} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] uppercase font-bold tracking-wider text-white/70">Next Maneuver</p>
                  <p className="text-sm font-bold truncate mt-0.5">
                    {activeRoute.instructions?.[navStepIdx] || "Continue straight along current route"}
                  </p>
                  <p className="text-xs text-white/90 font-semibold mt-1">In 400 meters</p>
                </div>
              </div>

              {/* Stats Bar */}
              <div className="grid grid-cols-3 gap-2 bg-gray-50 p-3 rounded-2xl border border-gray-100 text-center">
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-400">Remaining</span>
                  <p className="text-base font-extrabold text-gray-800">
                    {Math.round((activeRoute.travelTimeSeconds || 600) / 60)} min
                  </p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-400">Distance</span>
                  <p className="text-base font-extrabold text-gray-800">
                    {((activeRoute.distanceMeters || 5000) / 1000).toFixed(1)} km
                  </p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-400">Delay</span>
                  <p className="text-base font-extrabold text-amber-600">
                    {activeRoute.trafficDelaySeconds > 60 
                      ? `+${Math.round(activeRoute.trafficDelaySeconds / 60)}m` 
                      : "None"}
                  </p>
                </div>
              </div>

              {/* Destination Banner */}
              <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-100 flex items-center justify-between">
                <div className="flex items-center space-x-2 truncate">
                  <MapPin size={16} className="text-danger shrink-0" />
                  <span className="text-xs font-semibold text-gray-700 truncate">{toLocation?.name}</span>
                </div>
              </div>

              {/* Stop Navigation Button */}
              <button
                onClick={handleStopNavigation}
                className="w-full py-3 bg-danger hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition-all cursor-pointer shadow-soft"
              >
                <Square size={16} />
                <span>END NAVIGATION</span>
              </button>
            </div>
          ) : (
            /* ROUTE SELECTION & INPUT MODE */
            <div className="space-y-4">
              {/* FROM & TO INPUT GROUP WITH SWAP */}
              <div className="relative flex flex-col gap-3">
                {/* FROM Input */}
                <div className="relative">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] uppercase font-extrabold text-emerald-600 tracking-wider">FROM</span>
                    <span className="text-[10px] text-gray-400">Starting Location</span>
                  </div>
                  <div className="flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 focus-within:ring-2 focus-within:ring-emerald-500 focus-within:bg-white transition-all">
                    <MapPin size={16} className="text-emerald-600 mr-2 shrink-0" />
                    <input
                      type="text"
                      value={fromQuery}
                      onChange={(e) => {
                        setFromQuery(e.target.value);
                        setFocusedField('from');
                      }}
                      onFocus={() => setFocusedField('from')}
                      onKeyDown={(e) => handleKeyDown(e, fromSuggestions, handleSelectFrom)}
                      placeholder="Search starting location..."
                      className="bg-transparent border-none text-xs font-medium text-gray-800 placeholder-gray-400 focus:outline-none w-full"
                    />
                    <button
                      onClick={handleUseCurrentLocation}
                      className="p-1 text-gray-400 hover:text-emerald-600 transition-colors"
                      title="Use Current GPS Location"
                    >
                      <Compass size={16} />
                    </button>
                  </div>

                  {/* FROM Autocomplete Dropdown */}
                  {focusedField === 'from' && fromSuggestions.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-xl border border-gray-100 max-h-48 overflow-y-auto divide-y divide-gray-50 z-50">
                      {fromSuggestions.map((item, i) => (
                        <div
                          key={i}
                          onClick={() => handleSelectFrom(item)}
                          className={`p-2.5 hover:bg-gray-50 cursor-pointer flex items-center justify-between text-xs ${
                            activeSuggestionIdx === i ? 'bg-emerald-50 text-emerald-700' : ''
                          }`}
                        >
                          <div className="truncate">
                            <p className="font-semibold text-gray-800 truncate">{item.name}</p>
                            <p className="text-[10px] text-gray-400 truncate">{item.address}</p>
                          </div>
                          <span className="text-[9px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded font-mono">
                            {item.type || 'POI'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* SWAP BUTTON (Centered between inputs) */}
                <div className="absolute right-3 top-[43%] -translate-y-1/2 z-10">
                  <button
                    onClick={handleSwapLocations}
                    className="w-8 h-8 rounded-full bg-white border border-gray-200 shadow-md flex items-center justify-center text-primary hover:bg-primary hover:text-white transition-all hover:scale-110 cursor-pointer"
                    title="Swap Starting Point and Destination"
                  >
                    <ArrowUpDown size={14} />
                  </button>
                </div>

                {/* TO Input */}
                <div className="relative">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] uppercase font-extrabold text-danger tracking-wider">TO</span>
                    <span className="text-[10px] text-gray-400">Destination</span>
                  </div>
                  <div className="flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 focus-within:ring-2 focus-within:ring-primary focus-within:bg-white transition-all">
                    <MapPin size={16} className="text-danger mr-2 shrink-0" />
                    <input
                      type="text"
                      value={toQuery}
                      onChange={(e) => {
                        setToQuery(e.target.value);
                        setFocusedField('to');
                      }}
                      onFocus={() => setFocusedField('to')}
                      onKeyDown={(e) => handleKeyDown(e, toSuggestions, handleSelectTo)}
                      placeholder="Search destination..."
                      className="bg-transparent border-none text-xs font-medium text-gray-800 placeholder-gray-400 focus:outline-none w-full"
                    />
                    {toQuery && (
                      <button
                        onClick={() => {
                          setToQuery('');
                          setToLocation(null);
                        }}
                        className="p-1 text-gray-400 hover:text-gray-600"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>

                  {/* TO Autocomplete Dropdown */}
                  {focusedField === 'to' && toSuggestions.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-xl border border-gray-100 max-h-48 overflow-y-auto divide-y divide-gray-50 z-50">
                      {toSuggestions.map((item, i) => (
                        <div
                          key={i}
                          onClick={() => handleSelectTo(item)}
                          className={`p-2.5 hover:bg-gray-50 cursor-pointer flex items-center justify-between text-xs ${
                            activeSuggestionIdx === i ? 'bg-blue-50 text-primary' : ''
                          }`}
                        >
                          <div className="truncate">
                            <p className="font-semibold text-gray-800 truncate">{item.name}</p>
                            <p className="text-[10px] text-gray-400 truncate">{item.address}</p>
                          </div>
                          <span className="text-[9px] bg-blue-50 text-primary px-1.5 py-0.5 rounded font-mono font-bold">
                            {item.type || 'POI'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* QUICK SAVED / RECENT CHIPS */}
              {!routeResult && (
                <div className="space-y-2 pt-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Quick Destination</span>
                  <div className="flex flex-wrap gap-1.5">
                    {savedLocations.map((loc, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSelectTo(loc)}
                        className="px-2.5 py-1 bg-gray-100 hover:bg-primary-50 hover:text-primary text-gray-700 rounded-lg text-[11px] font-semibold transition-all flex items-center space-x-1 cursor-pointer border border-transparent hover:border-primary/20"
                      >
                        <loc.icon size={12} className="text-gray-400" />
                        <span>{loc.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* GET DIRECTIONS BUTTON */}
              <button
                onClick={handleGetDirections}
                disabled={!fromLocation || !toLocation || routeLoading}
                className="w-full py-3.5 bg-primary hover:bg-primary-600 text-white rounded-xl text-xs font-bold tracking-wide shadow-lg shadow-primary/25 disabled:bg-gray-200 disabled:text-gray-400 disabled:shadow-none transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:cursor-not-allowed"
              >
                {routeLoading ? (
                  <div className="flex items-center space-x-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Calculating Routes...</span>
                  </div>
                ) : (
                  <>
                    <Navigation size={16} />
                    <span>GET DIRECTIONS</span>
                  </>
                )}
              </button>

              {/* MULTI ROUTE SELECTION CARDS */}
              {allRoutes.length > 0 && (
                <div className="space-y-3 pt-2 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-800">Available Routes ({allRoutes.length})</span>
                    <span className="text-[10px] text-gray-400">Traffic-aware</span>
                  </div>

                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {allRoutes.map((r, idx) => {
                      const isSelected = selectedRouteIdx === idx;
                      const durationMin = Math.round(r.travelTimeSeconds / 60);
                      const distanceKm = (r.distanceMeters / 1000).toFixed(1);
                      const delayMin = Math.round((r.trafficDelaySeconds || 0) / 60);

                      return (
                        <div
                          key={idx}
                          onClick={() => setSelectedRouteIdx(idx)}
                          className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                            isSelected
                              ? 'border-primary bg-primary/5 shadow-md ring-1 ring-primary'
                              : 'border-gray-200 bg-white hover:bg-gray-50'
                          }`}
                        >
                          <div className="flex-1">
                            <div className="flex items-center space-x-2">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                idx === 0 
                                  ? 'bg-blue-100 text-primary' 
                                  : 'bg-gray-100 text-gray-600'
                              }`}>
                                {r.tag}
                              </span>
                              {r.badge && (
                                <span className="text-[9px] font-extrabold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                                  {r.badge}
                                </span>
                              )}
                            </div>

                            <div className="flex items-baseline space-x-3 mt-1.5">
                              <span className="text-base font-extrabold text-gray-900">{durationMin} min</span>
                              <span className="text-xs text-gray-500 font-medium">{distanceKm} km</span>
                            </div>
                          </div>

                          <div className="text-right">
                            {delayMin > 0 ? (
                              <span className="text-[11px] font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded-lg block">
                                +{delayMin} min delay
                              </span>
                            ) : (
                              <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg block">
                                Fast Flow
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* START NAVIGATION ACTION */}
                  <button
                    onClick={handleStartNavigation}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold tracking-wide shadow-lg shadow-emerald-600/20 transition-all flex items-center justify-center space-x-2 cursor-pointer mt-2"
                  >
                    <Play size={16} />
                    <span>START NAVIGATION</span>
                  </button>
                </div>
              )}

            </div>
          )}

        </div>
      </div>

      {/* --- LEAFLET FULL-SCREEN MAP --- */}
      <div className="w-full h-full z-10">
        <MapContainer
          center={[13.0827, 80.2707]}
          zoom={13}
          zoomControl={false}
          className="w-full h-full"
          ref={mapRef}
        >
          {/* Base Tiles */}
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />

          {/* Optional TomTom Traffic Layer */}
          {showTrafficLayer && (
            <TileLayer
              url="https://a.api.tomtom.com/traffic/map/4/tile/flow/relative/{z}/{x}/{y}.png?key=10B0Z7GjR3yAGUeA6K7Gj05aVb2R9X8Z"
              opacity={0.65}
            />
          )}

          {/* Map Bounds Controller */}
          <MapController
            fromLoc={fromLocation}
            toLoc={toLocation}
            routeCoords={activeRoute?.routeGeometry}
            userPos={navUserPos}
            mapPin={mapSearchPin}
          />

          {/* Map Click Listener */}
          <MapClickHandler onMapClick={handleMapClick} />

          {/* FROM Location Marker */}
          {fromLocation && (
            <Marker position={[fromLocation.latitude, fromLocation.longitude]} icon={sourceIcon}>
              <Popup>
                <div className="p-1 text-xs">
                  <p className="font-bold text-emerald-700">Starting Point</p>
                  <p className="text-gray-600 mt-0.5">{fromLocation.name}</p>
                </div>
              </Popup>
            </Marker>
          )}

          {/* TO Location Marker */}
          {toLocation && (
            <Marker position={[toLocation.latitude, toLocation.longitude]} icon={destIcon}>
              <Popup>
                <div className="p-1 text-xs">
                  <p className="font-bold text-danger">Destination</p>
                  <p className="text-gray-600 mt-0.5">{toLocation.name}</p>
                </div>
              </Popup>
            </Marker>
          )}

          {/* Top Map Search Pin */}
          {mapSearchPin && (
            <Marker position={[mapSearchPin.latitude, mapSearchPin.longitude]} icon={pinIcon}>
              <Popup>
                <div className="p-1 text-xs">
                  <p className="font-bold text-amber-700">{mapSearchPin.name}</p>
                  <p className="text-gray-500">{mapSearchPin.address}</p>
                  <div className="mt-2 flex space-x-1">
                    <button
                      onClick={() => handleSelectFrom(mapSearchPin)}
                      className="px-2 py-0.5 bg-emerald-600 text-white rounded text-[10px]"
                    >
                      Set From
                    </button>
                    <button
                      onClick={() => handleSelectTo(mapSearchPin)}
                      className="px-2 py-0.5 bg-primary text-white rounded text-[10px]"
                    >
                      Set To
                    </button>
                  </div>
                </div>
              </Popup>
            </Marker>
          )}

          {/* Active Navigation Live Position Marker */}
          {isNavigating && navUserPos && (
            <Marker position={navUserPos} icon={userPosIcon}>
              <Popup>
                <div className="p-1 text-xs font-bold text-primary">Your Position</div>
              </Popup>
            </Marker>
          )}

          {/* Unselected Alternative Routes Polylines */}
          {allRoutes.map((r, idx) => {
            if (idx === selectedRouteIdx || !r.routeGeometry) return null;
            return (
              <Polyline
                key={`alt-${idx}`}
                positions={r.routeGeometry}
                pathOptions={{
                  color: '#94a3b8',
                  weight: 4,
                  opacity: 0.6,
                  dashArray: '6, 8'
                }}
              />
            );
          })}

          {/* Active / Selected Route Geometry Polyline */}
          {activeRoute?.routeGeometry && (
            <Polyline
              positions={activeRoute.routeGeometry}
              pathOptions={{
                color: activeRoute.color || '#2563eb',
                weight: 7,
                opacity: 0.9,
                lineCap: 'round',
                lineJoin: 'round'
              }}
            />
          )}

        </MapContainer>
      </div>

      {showTrafficLayer && <TrafficLegend />}
    </div>
  );
};

export default NavigationPage;
