import api from "./api";

// 1. Existing dashboard & road data endpoints
export const getRoads = async (params = {}) => {
  const response = await api.get("/roads", { params });
  return response.data;
};

export const getRoadById = async (id) => {
  const response = await api.get(`/roads/${id}`);
  return response.data;
};

export const getTrafficLive = async () => {
  const response = await api.get("/traffic/live");
  return response.data;
};

export const getTrafficStatus = async () => {
  const response = await api.get("/traffic");
  return response.data;
};

export const getDashboardMetrics = async () => {
  const response = await api.get("/dashboard");
  return response.data;
};

// 2. TomTom-backed search & geocoding endpoints
export const searchPlace = async (query, config = {}) => {
  const response = await api.get("/search", { params: { query: query }, ...config });
  return response.data;
};

export const forwardGeocode = async (address) => {
  const response = await api.get("/geocode", { params: { address } });
  return response.data;
};

export const reverseGeocode = async (lat, lon) => {
  const response = await api.get("/reverse-geocode", { params: { lat, lon } });
  return response.data;
};

// 3. TomTom-backed routing & traffic endpoints
export const getTomTomRoute = async (fromCoords, toCoords) => {
  const response = await api.post("/navigation/route", { 
    from: fromCoords,
    to: toCoords
  });
  return response.data;
};

export const getRouteTraffic = async (lat, lon) => {
  const response = await api.get("/navigation/traffic", { params: { lat, lon } });
  return response.data;
};

export const getRouteIncidents = async (lat, lon) => {
  const response = await api.get("/navigation/incidents", { params: { lat, lon } });
  return response.data;
};

export const checkReroute = async (payload) => {
  const response = await api.post("/navigation/reroute", payload);
  return response.data;
};

export const saveNavHistory = async (payload) => {
  const response = await api.post("/navigation/history", payload);
  return response.data;
};

export const getNavHistory = async () => {
  const response = await api.get("/navigation/history");
  return response.data;
};


export const getLiveTrafficFlow = async (latitude, longitude) => {
  const response = await api.get("/traffic", { params: { latitude, longitude } });
  return response.data;
};

export const getProcessedTrafficSegments = async (params = {}) => {
  const response = await api.get("/traffic/processed-segments", { params });
  return response.data;
};

export const getTrafficIncidents = async (latitude, longitude) => {
  const response = await api.get("/incidents", { params: { latitude, longitude } });
  return response.data;
};

// 4. Saved locations (favorites)
export const getSavedLocations = async () => {
  const response = await api.get("/saved-locations");
  return response.data;
};

export const saveLocation = async (locationData) => {
  const response = await api.post("/saved-locations", locationData);
  return response.data;
};

export const deleteSavedLocation = async (id) => {
  await api.delete(`/saved-locations/${id}`);
};

// 5. Recent searches
export const getRecentSearches = async () => {
  const response = await api.get("/recent-searches");
  return response.data;
};

// 6. Saved routes
export const getSavedRoutes = async () => {
  const response = await api.get("/saved-routes");
  return response.data;
};

export const saveRoute = async (routeData) => {
  const response = await api.post("/saved-routes", routeData);
  return response.data;
};

// 7. Legacy compat compatibility layers
export const searchLocations = async (query) => {
  const response = await api.get("/navigation/search", { params: { q: query } });
  return response.data;
};

export const getRoute = async (source, destination) => {
  const response = await api.get("/navigation/route", { params: { source, destination } });
  return response.data;
};

// 8. AI Prediction Engine Endpoints
export const getLiveTrafficGrid = async () => {
  const response = await api.get("/live-traffic");
  return response.data;
};

export const getTrafficHistory = async (roadId = null) => {
  const response = await api.get("/history", { params: roadId ? { road_id: roadId } : {} });
  return response.data;
};

export const getGeneralPredictions = async () => {
  const response = await api.get("/predict");
  return response.data;
};

export const getPredictionByRoad = async (roadId) => {
  const response = await api.get(`/predict-road/${roadId}`);
  return response.data;
};

export const recommendAlternativeRoute = async (sourceRoadId, destRoadId) => {
  const response = await api.get("/recommend-route", {
    params: { source_road_id: sourceRoadId, dest_road_id: destRoadId }
  });
  return response.data;
};

export const getGridTrafficSummary = async () => {
  const response = await api.get("/traffic-summary");
  return response.data;
};

// 9. Milestone 3 Alerts, Heatmap, Recommendations, Reports, Active Navigation
export const getAlerts = async () => {
  const response = await api.get("/alerts");
  return response.data;
};

export const getNearbyAlerts = async (lat, lon, radiusKm = 5.0) => {
  const response = await api.get("/alerts/nearby", { params: { lat, lon, radius_km: radiusKm } });
  return response.data;
};

export const getActiveRouteAlerts = async () => {
  const response = await api.get("/alerts/active-route");
  return response.data;
};

export const markNotificationRead = async (notificationId = null) => {
  const response = await api.post("/alerts/read", null, { params: notificationId ? { notification_id: notificationId } : {} });
  return response.data;
};

export const getIncidents = async () => {
  const response = await api.get("/incidents");
  return response.data;
};

export const getAnalyticsSummary = async () => {
  const response = await api.get("/analytics/summary");
  return response.data;
};

export const getAnalyticsTrends = async () => {
  const response = await api.get("/analytics/trends");
  return response.data;
};

export const getAnalyticsRoads = async () => {
  const response = await api.get("/analytics/roads");
  return response.data;
};

export const getAnalyticsHotspots = async () => {
  const response = await api.get("/analytics/hotspots");
  return response.data;
};

export const getHeatmapLive = async () => {
  const response = await api.get("/heatmap/live");
  return response.data;
};

export const getHeatmapHistorical = async () => {
  const response = await api.get("/heatmap/historical");
  return response.data;
};

export const getHeatmapPredicted = async () => {
  const response = await api.get("/heatmap/predicted");
  return response.data;
};

export const getAIRecommendations = async () => {
  const response = await api.get("/ai/recommendations");
  return response.data;
};

export const getAIPredictions = async () => {
  const response = await api.get("/ai/predictions");
  return response.data;
};

export const getReports = async (reportType = "Daily") => {
  const response = await api.get("/reports", { params: { report_type: reportType } });
  return response.data;
};

export const generateReport = async (payload) => {
  const response = await api.post("/reports/generate", payload);
  return response.data;
};

export const startNavigationSession = async (payload) => {
  const response = await api.post("/navigation/start", payload);
  return response.data;
};

export const stopNavigationSession = async () => {
  const response = await api.post("/navigation/stop");
  return response.data;
};

// Backward Compatibility Export Aliases
export const markAllNotificationsRead = markNotificationRead;
export const getHeatmapData = getHeatmapLive;
export const getReportsData = getReports;
export const getAnalyticsData = getAnalyticsSummary;
export const getRecommendations = getAIRecommendations;



