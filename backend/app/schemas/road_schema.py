from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from app.models.road import CongestionLevel, AlertType, SeverityLevel

class TrafficDataSchema(BaseModel):
    id: int
    road_id: int
    vehicle_count: int
    average_speed: float
    congestion_level: CongestionLevel
    last_updated: datetime

    class Config:
        from_attributes = True

class AlertSchema(BaseModel):
    id: int
    road_id: Optional[int] = None
    alert_type: AlertType
    message: str
    severity: SeverityLevel
    timestamp: datetime
    status: str

    class Config:
        from_attributes = True

class RoadSchema(BaseModel):
    id: int
    name: str
    road_type: str
    latitude: float
    longitude: float
    speed_limit: int
    coordinates: Optional[Dict[str, Any]] = None
    traffic_data: Optional[TrafficDataSchema] = None

    class Config:
        from_attributes = True

class RoadDetailSchema(RoadSchema):
    alerts: List[AlertSchema] = []

    class Config:
        from_attributes = True

class TrafficHistorySchema(BaseModel):
    id: int
    road_id: int
    vehicle_count: int
    average_speed: float
    congestion_level: CongestionLevel
    timestamp: datetime

    class Config:
        from_attributes = True

class TrafficSignalSchema(BaseModel):
    id: int
    junction_name: str
    latitude: float
    longitude: float
    status: str
    cycle_time: int
    last_updated: datetime

    class Config:
        from_attributes = True

class JunctionSchema(BaseModel):
    id: int
    name: str
    latitude: float
    longitude: float
    connection_roads: Optional[Dict[str, Any]] = None

    class Config:
        from_attributes = True

class WeatherSchema(BaseModel):
    id: int
    temperature: float
    humidity: float
    wind_speed: float
    visibility: float
    rain_chance: float
    condition: str
    timestamp: datetime

    class Config:
        from_attributes = True

class NavigationSearchResponse(BaseModel):
    name: str
    latitude: float
    longitude: float
    road_details: Optional[RoadSchema] = None

class RouteResponse(BaseModel):
    source: str
    destination: str
    distance_km: float
    duration_minutes: float
    coordinates: List[List[float]]
    road_names: List[str]
    instructions: List[str]
