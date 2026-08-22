from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime

class CoordinateSchema(BaseModel):
    latitude: float
    longitude: float

class NavigationRouteRequest(BaseModel):
    from_coords: CoordinateSchema = Field(..., alias="from")
    to_coords: CoordinateSchema = Field(..., alias="to")

    model_config = {
        "populate_by_name": True
    }

class NavigationStartRequest(BaseModel):
    source_name: str
    source_lat: float
    source_lon: float
    dest_name: str
    dest_lat: float
    dest_lon: float
    route_details: Dict[str, Any]

class NavigationSessionResponse(BaseModel):
    id: int
    user_id: int
    status: str
    source_name: str
    dest_name: str
    created_at: datetime

    class Config:
        from_attributes = True

class NavigationHistoryResponse(BaseModel):
    id: int
    source_name: str
    destination_name: str
    distance_meters: int
    duration_seconds: int
    traffic_delay_seconds: int
    start_time: datetime
    arrival_time: datetime

    class Config:
        from_attributes = True

class RerouteCheckRequest(BaseModel):
    session_id: int
    current_lat: float
    current_lon: float
    route_geometry: List[List[float]]
    destination_lat: float
    destination_lon: float
