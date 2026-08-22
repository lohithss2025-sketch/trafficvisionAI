from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

class SavedRouteBase(BaseModel):
    source_name: str
    source_lat: float
    source_lon: float
    destination_name: str
    destination_lat: float
    destination_lon: float
    distance_km: float
    duration_minutes: float
    route_geometry: Optional[Dict[str, Any]] = None

class SavedRouteCreate(SavedRouteBase):
    pass

class SavedRouteResponse(SavedRouteBase):
    id: int
    user_id: int
    created_at: datetime

    class Config:
        from_attributes = True

class RouteStep(BaseModel):
    instruction: str
    distance_meters: float
    duration_seconds: float

class TomTomRouteDetail(BaseModel):
    distance_km: float
    duration_minutes: float
    traffic_delay_seconds: float
    coordinates: List[List[float]]
    instructions: List[str]
    segmented_coordinates: Optional[List[Dict[str, Any]]] = None
    route_type: Optional[str] = None
    congestion_level: Optional[str] = None
    average_speed: Optional[float] = None
    toll_info: Optional[str] = None
    road_quality: Optional[str] = None
    traffic_level: Optional[str] = None
    expected_arrival: Optional[str] = None
    road_names: Optional[List[str]] = None
    free_flow_speed: Optional[float] = None
    current_speed: Optional[float] = None
    toll_roads: Optional[bool] = None
    road_closures: Optional[int] = None
    construction: Optional[int] = None

class TomTomRouteResponse(BaseModel):
    source: str
    destination: str
    best_route: TomTomRouteDetail
    alternative_routes: List[TomTomRouteDetail] = []

