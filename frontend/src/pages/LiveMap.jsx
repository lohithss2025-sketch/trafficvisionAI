import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { 
  searchPlace, 
  getLiveTrafficFlow, 
  getTrafficIncidents, 
  getRecentSearches,
  getSavedLocations,
  saveLocation,
  deleteSavedLocation,
  getLiveTrafficGrid,
  getNearbyAlerts,
  getHeatmapData,
  getProcessedTrafficSegments
} from '../services/trafficService';
import TrafficFlowLayer from '../components/TrafficFlowLayer';
import TrafficLegend from '../components/TrafficLegend';
import PageHeader from '../components/layout/PageHeader';
import Loader from '../components/layout/Loader';
import { 
  AlertTriangle, MapPin, Navigation, Eye, Wind, Droplets, Thermometer, Info, Sun,
  Layers, Settings, RefreshCw, Star, Trash2, Search, X, Compass, Clock, ShieldAlert,
  Flame, CalendarRange
} from 'lucide-react';
import toast from 'react-hot-toast';

// Setup custom Leaflet icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const searchedPinIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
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
  if (severity === 'high' || severity === 'critical') {
    color = '#ef4444';
  } else if (severity === 'low') {
    color = '#eab308';
  }

  let symbol = '⚠️';
  if (type.toLowerCase().includes('accident')) symbol = '💥';
  else if (type.toLowerCase().includes('closure')) symbol = '🚫';
  else if (type.toLowerCase().includes('construction')) symbol = '🚧';
  else if (type.toLowerCase().includes('traffic')) symbol = '🚗';
  else if (type.toLowerCase().includes('weather') || type.toLowerCase().includes('flood')) symbol = '🌧️';

  return new L.DivIcon({
    html: `<div style="background-color: ${color}; width: 32px; height: 32px; border-radius: 50%; border: 2px solid white; display: flex; align-items: center; justify-content: center; font-size: 16px; box-shadow: 0 2px 6px rgba(0,0,0,0.3);">${symbol}</div>`,
    className: 'custom-incident-icon',
    iconSize: [32, 32],
    iconAnchor: [16, 16]
  });
};

const MapController = ({ center, zoom, onMapMove }) => {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.flyTo(center, zoom, { animate: true, duration: 1.5 });
    }
  }, [center, zoom, map]);

  useEffect(() => {
    if (onMapMove) {
      const handleMoveEnd = () => {
        const c = map.getCenter();
        onMapMove([c.lat, c.lng]);
      };
      map.on('moveend', handleMoveEnd);
      return () => {
        map.off('moveend', handleMoveEnd);
      };
    }
  }, [map, onMapMove]);

  return null;
};

const LiveMap = () => {
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [recentSearches, setRecentSearches] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(null);
  
  // Map settings (Default Chennai)
  const [mapCenter, setMapCenter] = useState([13.0600, 80.2500]);
  const [mapZoom, setMapZoom] = useState(12);
  const [userLocation, setUserLocation] = useState([13.0600, 80.2500]);

  // Layer toggles
  const [showTrafficFlow, setShowTrafficFlow] = useState(true);
  const [showIncidents, setShowIncidents] = useState(true);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [heatmapType, setHeatmapType] = useState('current'); // current, predicted, historical

  // Live data
  const [trafficFlow, setTrafficFlow] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [roadGeometries, setRoadGeometries] = useState([]);
  const [processedSegments, setProcessedSegments] = useState([]);
  const [heatmapPoints, setHeatmapPoints] = useState([]);

  // Auto-suggest debounce
  const suggestTimeout = useRef(null);

  // Request browser notification permissions
  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  const fetchLiveData = async (centerCoords) => {
    const lat = centerCoords[0];
    const lon = centerCoords[1];
    try {
      if (showTrafficFlow) {
        // Fetch specific spot flow
        const flowData = await getLiveTrafficFlow(lat, lon);
        setTrafficFlow(flowData);

        // Fetch actual road network flow geometries
        const gridData = await getLiveTrafficGrid();
        setRoadGeometries(gridData || []);

        // Fetch deduplicated, road-aligned processed traffic segments
        const segments = await getProcessedTrafficSegments({ zoom: mapZoom });
        setProcessedSegments(segments || []);
      }
      if (showIncidents) {
        // Fetch incidents using nearby API (radius 5km)
        const nearbyAlerts = await getNearbyAlerts(lat, lon, 5.0);
        setIncidents(nearbyAlerts || []);

        // Trigger browser notification for new passive alerts
        nearbyAlerts.forEach(alert => {
          if (alert.distance_km <= 5.0 && alert.alert_type !== 'congestion') {
            const hasNotified = localStorage.getItem(`notified_${alert.id}`);
            if (!hasNotified) {
              localStorage.setItem(`notified_${alert.id}`, 'true');
              
              // Browser Notification
              if ("Notification" in window && Notification.permission === "granted") {
                new Notification("TrafficVision AI Alert", {
                  body: `${alert.message} (${alert.distance_km} km away)`,
                  icon: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png"
                });
              }
              toast.error(`${alert.message} (${alert.distance_km} km away)`, { duration: 5000 });
            }
          }
        });
      }
      if (showHeatmap) {
        const heatPoints = await getHeatmapData(heatmapType);
        setHeatmapPoints(heatPoints || []);
      }
    } catch (err) {
      console.error("Error fetching live map parameters:", err);
    }
  };

  const loadHistoryAndFavorites = async () => {
    try {
      const history = await getRecentSearches();
      setRecentSearches(history || []);
      const favs = await getSavedLocations();
      setFavorites(favs || []);
    } catch (err) {
      console.error("Failed to load search/favorites metadata", err);
    }
  };

  useEffect(() => {
    loadHistoryAndFavorites();
    fetchLiveData(mapCenter).then(() => setLoading(false));

    const interval = setInterval(() => {
      fetchLiveData(mapCenter);
    }, 30000);

    return () => clearInterval(interval);
  }, [showTrafficFlow, showIncidents, showHeatmap, heatmapType]);

  const handleMapMove = (newCenter) => {
    fetchLiveData(newCenter);
  };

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
        setSuggestions(res);
      } catch (err) {
        console.error(err);
      }
    }, 300);
  };

  const handleSelectLocation = async (loc) => {
    const lat = parseFloat(loc.latitude);
    const lon = parseFloat(loc.longitude);
    setSelectedLocation({
      name: loc.name,
      address: loc.address || loc.name,
      lat,
      lon
    });
    setMapCenter([lat, lon]);
    setMapZoom(15);
    setSuggestions([]);
    setSearchQuery('');
    setShowHistory(false);
    toast.success(`Zoomed to ${loc.name}`);

    const flowData = await getLiveTrafficFlow(lat, lon);
    setTrafficFlow(flowData);
    loadHistoryAndFavorites();
  };

  const triggerCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude;
          const lon = pos.coords.longitude;
          setUserLocation([lat, lon]);
          setMapCenter([lat, lon]);
          setMapZoom(14);
          toast.success('Centered on current location');

          const flowData = await getLiveTrafficFlow(lat, lon);
          setTrafficFlow(flowData);
        },
        (err) => {
          toast.error('Unable to retrieve location permission');
        }
      );
    } else {
      toast.error('Geolocation is not supported by your browser');
    }
  };

  const handleAddFavorite = async () => {
    if (!selectedLocation) return;
    try {
      await saveLocation({
        name: selectedLocation.name,
        address: selectedLocation.address,
        latitude: selectedLocation.lat,
        longitude: selectedLocation.lon
      });
      toast.success('Added to favorite locations!');
      const favs = await getSavedLocations();
      setFavorites(favs);
    } catch (err) {
      toast.error('Failed to save favorite location.');
    }
  };

  const handleDeleteFav = async (id, e) => {
    e.stopPropagation();
    try {
      await deleteSavedLocation(id);
      toast.success('Removed location');
      const favs = await getSavedLocations();
      setFavorites(favs);
    } catch (err) {
      toast.error('Failed to remove location.');
    }
  };

  const resetView = () => {
    setMapCenter([13.0600, 80.2500]);
    setMapZoom(12);
    setSelectedLocation(null);
    setTrafficFlow(null);
    toast.success('Reset map center to Chennai');
  };

  const getCongestionColor = (level) => {
    switch (level) {
      case 'red': return 'text-red-500 bg-red-50 border-red-200';
      case 'orange': return 'text-orange-500 bg-orange-50 border-orange-200';
      case 'yellow': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      default: return 'text-green-500 bg-green-50 border-green-200';
    }
  };

  // Get polyline color based on actual road speed ratio (free-flow vs current)
  const getRoadColor = (road) => {
    const free = road.free_flow_speed || road.speed_limit || 60.0;
    const curr = road.current_speed || 40.0;
    const ratio = curr / free;
    
    if (curr < 5 || ratio < 0.15) {
      return '#7f1d1d'; // Maroon / Standstill
    } else if (ratio < 0.45) {
      return '#ef4444'; // Red / Heavy
    } else if (ratio < 0.85) {
      return '#f97316'; // Orange/Yellow / Moderate
    } else {
      return '#22c55e'; // Green / Smooth
    }
  };

  if (loading) return <Loader />;

  return (
    <div className="space-y-6 flex flex-col h-[calc(100vh-120px)] min-h-[600px]">
      <PageHeader 
        title="Live Traffic Vision Map" 
        subtitle="Real-time TomTom flow metrics, actual road geometries, and active traffic incident layers."
        actions={
          <div className="flex items-center space-x-3">
            <button 
              onClick={resetView}
              className="flex items-center space-x-2 bg-white text-gray-700 border border-gray-200 font-semibold px-4 py-2 rounded-xl text-sm hover:bg-gray-50 transition-all cursor-pointer shadow-sm"
            >
              <Compass size={16} />
              <span>Reset Chennai</span>
            </button>
            <button 
              onClick={triggerCurrentLocation}
              className="flex items-center space-x-2 bg-primary text-white font-semibold px-4 py-2 rounded-xl text-sm hover:bg-primary-600 transition-all shadow-md cursor-pointer"
            >
              <Navigation size={16} className="rotate-45" />
              <span>Locate Me</span>
            </button>
          </div>
        }
      />

      <div className="relative flex-1 rounded-2xl overflow-hidden border border-border shadow-soft bg-white flex">
        
        {/* Search & Detail Overlay */}
        <div className="absolute top-4 left-4 z-[1000] w-full max-w-sm flex flex-col space-y-3 pointer-events-none">
          
          <div className="bg-white rounded-xl shadow-lg border border-border p-2 pointer-events-auto flex flex-col">
            <div className="flex items-center space-x-2">
              <Search size={18} className="text-gray-400 ml-2" />
              <input 
                type="text" 
                placeholder="Search addresses, landmarks, POIs..." 
                value={searchQuery}
                onFocus={() => setShowHistory(true)}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="flex-1 bg-transparent px-2 py-2 text-sm outline-none border-none text-text placeholder-gray-400"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="p-1 text-gray-400 hover:text-text">
                  <X size={16} />
                </button>
              )}
            </div>

            {suggestions.length > 0 && (
              <div className="border-t border-border mt-2 pt-2 divide-y divide-gray-100 max-h-[200px] overflow-y-auto">
                {suggestions.map((result, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSelectLocation(result)}
                    className="w-full text-left px-4 py-2 hover:bg-gray-50 text-xs transition-all flex items-center space-x-2 text-text"
                  >
                    <MapPin size={14} className="text-primary flex-shrink-0" />
                    <div className="overflow-hidden">
                      <p className="font-semibold truncate">{result.name}</p>
                      <p className="text-[10px] text-gray-400 truncate">{result.address}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {showHistory && suggestions.length === 0 && (
              <div className="border-t border-border mt-2 pt-2 divide-y divide-gray-100 max-h-[250px] overflow-y-auto">
                <div className="px-3 py-1 flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold text-gray-400 flex items-center"><Clock size={10} className="mr-1" /> Recent Searches</span>
                  <button onClick={() => setShowHistory(false)} className="text-[10px] text-primary font-semibold hover:underline">Close</button>
                </div>
                {recentSearches.length === 0 ? (
                  <p className="text-[11px] text-gray-400 px-3 py-2">No recent searches</p>
                ) : (
                  recentSearches.map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSelectLocation({ name: item.place_name || item.query, address: item.place_name, latitude: item.latitude, longitude: item.longitude })}
                      className="w-full text-left px-4 py-2 hover:bg-gray-50 text-xs transition-all text-gray-600 truncate flex items-center justify-between"
                    >
                      <span className="truncate">{item.query}</span>
                      {item.place_name && <span className="text-[9px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded truncate max-w-[120px]">{item.place_name}</span>}
                    </button>
                  ))
                )}

                <div className="px-3 py-1 bg-gray-50/50 flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold text-gray-400 flex items-center"><Star size={10} className="mr-1" /> Favorites</span>
                </div>
                {favorites.length === 0 ? (
                  <p className="text-[11px] text-gray-400 px-3 py-2">No saved favorites</p>
                ) : (
                  favorites.map((fav) => (
                    <div
                      key={fav.id}
                      onClick={() => handleSelectLocation({ name: fav.name, address: fav.address, latitude: fav.latitude, longitude: fav.longitude })}
                      className="w-full text-left px-4 py-2 hover:bg-gray-50 text-xs transition-all text-gray-600 flex items-center justify-between cursor-pointer"
                    >
                      <div className="overflow-hidden flex-1 mr-2">
                        <p className="font-semibold text-text truncate">{fav.name}</p>
                        <p className="text-[9px] text-gray-400 truncate">{fav.address}</p>
                      </div>
                      <button onClick={(e) => handleDeleteFav(fav.id, e)} className="text-gray-400 hover:text-red-500 p-1">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {trafficFlow && (
            <div className="bg-white rounded-xl shadow-lg border border-border p-4 pointer-events-auto flex flex-col space-y-3">
              <div className="flex justify-between items-start">
                <div className="overflow-hidden mr-2">
                  <h4 className="font-bold text-sm text-text truncate">{selectedLocation ? selectedLocation.name : "Current View Area"}</h4>
                  <p className="text-[10px] text-gray-400 truncate">{selectedLocation ? selectedLocation.address : "TomTom Traffic Data"}</p>
                </div>
                <div className="flex space-x-1">
                  {selectedLocation && (
                    <button 
                      onClick={handleAddFavorite}
                      className="text-yellow-500 hover:bg-yellow-50 p-1.5 rounded-lg border border-yellow-200 transition-all"
                      title="Save Favorite"
                    >
                      <Star size={14} fill="currentColor" />
                    </button>
                  )}
                  <button onClick={() => setTrafficFlow(null)} className="text-gray-400 hover:text-text p-1.5 rounded-lg">
                    <X size={14} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-50/50 p-2.5 rounded-xl border border-border">
                  <span className="text-[10px] text-gray-400 block font-semibold uppercase">Current Speed</span>
                  <strong className="text-base text-text">{trafficFlow.current_speed} <span className="text-[10px] text-gray-550">km/h</span></strong>
                </div>
                <div className="bg-gray-50/50 p-2.5 rounded-xl border border-border">
                  <span className="text-[10px] text-gray-400 block font-semibold uppercase">Free Flow Speed</span>
                  <strong className="text-base text-text">{trafficFlow.free_flow_speed} <span className="text-[10px] text-gray-500">km/h</span></strong>
                </div>
              </div>

              <div className={`p-3 rounded-xl border flex items-center justify-between ${getCongestionColor(trafficFlow.congestion_level)}`}>
                <div className="flex items-center space-x-2">
                  <ShieldAlert size={16} />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider">Congestion status</p>
                    <p className="text-[10px] opacity-90">{trafficFlow.road_status}</p>
                  </div>
                </div>
                <span className="text-xs uppercase font-extrabold px-2 py-0.5 rounded bg-white/70 border border-current">
                  {trafficFlow.congestion_level}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Layer Toggle Panel */}
        <div className="absolute top-4 right-4 z-[1000] bg-white rounded-xl shadow-lg border border-border p-3 flex flex-col space-y-2">
          <div className="flex items-center space-x-1.5 text-xs font-bold text-gray-700 border-b border-border pb-1.5 mb-1">
            <Layers size={14} className="text-primary" />
            <span>Map Layers</span>
          </div>

          <label className="flex items-center space-x-2 text-xs text-text cursor-pointer hover:bg-gray-50 p-1 rounded">
            <input 
              type="checkbox" 
              checked={showTrafficFlow} 
              onChange={(e) => setShowTrafficFlow(e.target.checked)}
              className="rounded text-primary focus:ring-primary border-gray-300"
            />
            <span>Traffic Flow</span>
          </label>

          <label className="flex items-center space-x-2 text-xs text-text cursor-pointer hover:bg-gray-50 p-1 rounded">
            <input 
              type="checkbox" 
              checked={showIncidents} 
              onChange={(e) => setShowIncidents(e.target.checked)}
              className="rounded text-primary focus:ring-primary border-gray-300"
            />
            <span>Incidents ({incidents.filter(i => i.alert_type !== 'congestion').length})</span>
          </label>

          <label className="flex items-center space-x-2 text-xs text-text cursor-pointer hover:bg-gray-50 p-1 rounded">
            <input 
              type="checkbox" 
              checked={showHeatmap} 
              onChange={(e) => setShowHeatmap(e.target.checked)}
              className="rounded text-primary focus:ring-primary border-gray-300"
            />
            <span className="flex items-center"><Flame size={12} className="text-red-500 mr-1" /> Heatmap</span>
          </label>

          {showHeatmap && (
            <div className="pl-5 flex flex-col space-y-1">
              {['current', 'predicted', 'historical'].map((type) => (
                <label key={type} className="flex items-center space-x-1.5 text-[10px] text-gray-500 cursor-pointer">
                  <input
                    type="radio"
                    name="heatmapType"
                    checked={heatmapType === type}
                    onChange={() => setHeatmapType(type)}
                    className="text-primary focus:ring-primary border-gray-300"
                  />
                  <span className="capitalize">{type}</span>
                </label>
              ))}
            </div>
          )}

          <div className="border-t border-border pt-1.5 mt-1 flex items-center justify-between text-[9px] text-gray-400 font-semibold">
            <RefreshCw size={10} className="animate-spin text-gray-400 mr-1" />
            <span>Auto-refresh 30s</span>
          </div>
        </div>

        {/* Map Container */}
        <MapContainer 
          center={mapCenter} 
          zoom={mapZoom} 
          className="w-full h-full z-10"
          zoomControl={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapController center={mapCenter} zoom={mapZoom} onMapMove={handleMapMove} />

          {/* User Location Marker */}
          {userLocation && (
            <Marker position={userLocation} icon={userIcon}>
              <Popup>
                <div className="p-1">
                  <p className="font-bold text-xs text-primary">Your Location</p>
                  <p className="text-[10px] text-gray-500">Live coordinates: {userLocation[0].toFixed(4)}, {userLocation[1].toFixed(4)}</p>
                </div>
              </Popup>
            </Marker>
          )}

          {/* Search Result Marker */}
          {selectedLocation && (
            <Marker position={[selectedLocation.lat, selectedLocation.lon]} icon={searchedPinIcon}>
              <Popup>
                <div className="p-1 space-y-1">
                  <p className="font-bold text-xs text-primary">{selectedLocation.name}</p>
                  <p className="text-[10px] text-text">{selectedLocation.address}</p>
                </div>
              </Popup>
            </Marker>
          )}

          {/* Clean Road-Aligned Traffic Flow Layer */}
          {showTrafficFlow && (
            <TrafficFlowLayer 
              segments={processedSegments} 
              zoom={mapZoom} 
            />
          )}

          {/* Heatmap Layers (using circular transparency layers) */}
          {showHeatmap && heatmapPoints.map((pt, idx) => (
            <Circle
              key={idx}
              center={[pt.lat, pt.lng]}
              radius={350} // 350 meters circle
              pathOptions={{
                color: 'transparent',
                fillColor: pt.weight > 0.8 ? '#7f1d1d' : pt.weight > 0.6 ? '#dc2626' : pt.weight > 0.4 ? '#f97316' : '#16a34a',
                fillOpacity: pt.weight * 0.75
              }}
            />
          ))}

          {/* Incident Markers */}
          {showIncidents && incidents.filter(i => i.alert_type !== 'congestion').map((inc) => (
            <Marker 
              key={inc.id} 
              position={[inc.latitude, inc.longitude]} 
              icon={getIncidentIcon(inc.alert_type, inc.severity)}
            >
              <Popup>
                <div className="p-2 space-y-1.5 max-w-[220px]">
                  <div className="flex items-center space-x-1.5 border-b border-border pb-1">
                    <span className="text-base">⚠️</span>
                    <h4 className="font-extrabold text-xs text-text capitalize">{inc.alert_type}</h4>
                  </div>
                  <p className="text-xs text-text">{inc.message}</p>
                  <div className="flex justify-between items-center text-[10px] pt-1">
                    <span className="capitalize font-bold text-gray-500">Severity: <span className={inc.severity === 'critical' || inc.severity === 'high' ? 'text-red-500' : 'text-yellow-600'}>{inc.severity}</span></span>
                    {inc.delay_seconds > 0 && <span className="bg-red-50 text-red-500 font-bold px-1.5 py-0.5 rounded">Delay: {Math.round(inc.delay_seconds/60)}m</span>}
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}

        </MapContainer>

      </div>

      {/* Floating Traffic Legend */}
      <TrafficLegend />
    </div>
  );
};

export default LiveMap;
