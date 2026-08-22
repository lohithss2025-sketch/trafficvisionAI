from pydantic import BaseModel
from typing import List, Optional

class TrafficFlowResponse(BaseModel):
    current_speed: float
    free_flow_speed: float
    congestion_level: str
    road_status: str

class TrafficIncidentResponse(BaseModel):
    id: str
    latitude: float
    longitude: float
    title: str
    description: str
    severity: str
    delay: int
