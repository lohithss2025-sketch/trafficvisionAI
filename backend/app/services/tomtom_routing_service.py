import logging
import urllib.request
import urllib.parse
import json
import asyncio
from typing import Dict, Any, List
from app.core.config import settings

logger = logging.getLogger(__name__)

class TomTomRoutingService:
    def __init__(self):
        self.api_key = settings.TOMTOM_API_KEY

    async def _fetch(self, url: str, params: Dict[str, Any] = None) -> Dict[str, Any]:
        if not params:
            params = {}
        params["key"] = self.api_key
        query_string = urllib.parse.urlencode(params)
        full_url = f"{url}?{query_string}" if query_string else url
        
        def sync_request():
            req = urllib.request.Request(
                full_url,
                headers={"User-Agent": "TrafficVisionAI/0.1.0"}
            )
            with urllib.request.urlopen(req, timeout=10.0) as response:
                return json.loads(response.read().decode('utf-8'))

        try:
            return await asyncio.to_thread(sync_request)
        except Exception as e:
            logger.error(f"TomTom Routing API error: {e}")
            raise Exception(f"TomTom Routing API Error: {str(e)}")

    def score_route(self, r_details: Dict[str, Any]) -> float:
        """
        Scores a route. Lower score is better.
        Score = travelTimeSeconds + (trafficDelaySeconds * 1.5) + (distanceMeters * 0.05) + (closures * 600)
        """
        travel_time = r_details.get("travelTimeSeconds", 0)
        delay = r_details.get("trafficDelaySeconds", 0)
        distance = r_details.get("distanceMeters", 0)
        
        # Closures/incidents
        closures = r_details.get("road_closures", 0)
        construction = r_details.get("construction", 0)
        
        score = travel_time + (delay * 1.5) + (distance * 0.05) + (closures * 600) + (construction * 120)
        return float(score)

    async def calculate_routes(self, from_lat: float, from_lon: float, to_lat: float, to_lon: float) -> Dict[str, Any]:
        url = f"https://api.tomtom.com/routing/1/calculateRoute/{from_lat},{from_lon}:{to_lat},{to_lon}/json"
        params = {
            "routeType": "fastest",
            "traffic": "true",
            "travelMode": "car",
            "instructionsType": "text",
            "sectionType": "traffic",
            "maxAlternatives": 2
        }
        data = await self._fetch(url, params)
        routes = data.get("routes", [])
        if not routes:
            raise Exception("No routing paths found from TomTom API.")

        parsed_routes = []
        for idx, r in enumerate(routes):
            summary = r.get("summary", {})
            coords = []
            for leg in r.get("legs", []):
                for pt in leg.get("points", []):
                    coords.append([pt.get("latitude"), pt.get("longitude")])

            sections = r.get("sections", [])
            road_closures = sum(1 for sec in sections if sec.get("sectionType") == "ROAD_CLOSURE")
            construction = sum(1 for sec in sections if sec.get("sectionType") == "CONSTRUCTION")

            instructions = []
            for leg in r.get("legs", []):
                for step in leg.get("guidance", {}).get("instructions", []):
                    instructions.append(step.get("message", "Continue"))

            if not instructions:
                instructions = ["Follow the route to your destination."]

            # Extract traffic details
            dist_m = summary.get("lengthInMeters", 0)
            dur_sec = summary.get("travelTimeInSeconds", 0)
            delay_sec = summary.get("trafficDelayInSeconds", 0)

            route_detail = {
                "distanceMeters": dist_m,
                "travelTimeSeconds": dur_sec,
                "trafficDelaySeconds": delay_sec,
                "routeGeometry": coords,
                "instructions": instructions,
                "road_closures": road_closures,
                "construction": construction
            }
            parsed_routes.append(route_detail)

        # Score routes and sort
        scored_routes = []
        for r in parsed_routes:
            score = self.score_route(r)
            scored_routes.append((score, r))
        
        # Sort by score ascending (best route first)
        scored_routes.sort(key=lambda x: x[0])
        
        best_route = scored_routes[0][1]
        alternative_routes = [item[1] for item in scored_routes[1:]]

        # Ensure we always provide at least alternative routes if supported
        return {
            "best_route": best_route,
            "alternative_routes": alternative_routes
        }

tomtom_routing_service = TomTomRoutingService()
