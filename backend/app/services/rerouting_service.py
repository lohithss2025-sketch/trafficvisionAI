import logging
import math
from typing import List, Tuple

logger = logging.getLogger(__name__)

class ReroutingService:
    def haversine_distance(self, lat1: float, lon1: float, lat2: float, lon2: float) -> float:
        """Calculates distance between two points in meters."""
        R = 6371000.0  # Earth radius in meters
        phi1 = math.radians(lat1)
        phi2 = math.radians(lat2)
        dphi = math.radians(lat2 - lat1)
        dlambda = math.radians(lon2 - lon1)
        
        a = math.sin(dphi / 2.0)**2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2.0)**2
        c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
        return R * c

    def is_off_route(self, current_lat: float, current_lon: float, route_geometry: List[List[float]], threshold_meters: float = 120.0) -> bool:
        """
        Determines if the current position is off-route.
        Checks the distance between current position and closest coordinate on the route geometry.
        """
        if not route_geometry:
            return False
            
        min_distance = float('inf')
        for pt in route_geometry:
            dist = self.haversine_distance(current_lat, current_lon, pt[0], pt[1])
            if dist < min_distance:
                min_distance = dist
                
        return min_distance > threshold_meters

    def should_suggest_reroute(self, current_duration: int, alternative_duration: int, min_saving_seconds: int = 120) -> bool:
        """
        Suggests reroute only if alternative route saves meaningful time.
        """
        saving = current_duration - alternative_duration
        return saving >= min_saving_seconds

rerouting_service = ReroutingService()
