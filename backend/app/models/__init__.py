# SQLAlchemy models package
from app.models.user import User
from app.models.road import Road, TrafficData, TrafficHistory, TrafficSignal, Junction, Weather, Alert, CongestionLevel, AlertType, SeverityLevel
from app.models.navigation import SavedLocation, RecentSearch, SavedRoute, NavigationSession, NavigationRoute, NavigationEvent, NavigationHistory, RouteAlert
from app.models.traffic_prediction import TrafficLive, TrafficPrediction, TrafficAILogs, PredictionResults, RoadStatistics
from app.models.milestone3 import TrafficAlert, TrafficNotification, TrafficReport, TrafficPredictionM3, TrafficAIRecommendation



