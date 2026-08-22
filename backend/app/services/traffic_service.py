import logging
import urllib.request
import urllib.parse
import json
import asyncio
from typing import Dict, Any, List
from app.core.config import settings

logger = logging.getLogger(__name__)

def get_traffic_severity(current_speed: float, free_flow_speed: float) -> str:
    """
    Centralized traffic severity classification rules:
    - green: 85% to 100% (0.85 <= ratio <= 1.00)
    - yellow: 45% to 85% (0.45 <= ratio < 0.85) (moderate slowdown)
    - red: 15% to 45% (0.15 <= ratio < 0.45) (heavy congestion)
    - maroon: < 15% (ratio < 0.15) (severe standstill)
    """
    if free_flow_speed <= 0:
        return "green"
    ratio = current_speed / free_flow_speed
    if ratio < 0.15:
        return "maroon"
    elif ratio < 0.45:
        return "red"
    elif ratio < 0.85:
        return "yellow"
    else:
        return "green"

class TrafficService:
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
            logger.error(f"TomTom Traffic API error: {e}")
            raise Exception(f"TomTom Traffic API Error: {str(e)}")

    async def get_live_traffic_flow(self, latitude: float, longitude: float) -> Dict[str, Any]:
        url = "https://api.tomtom.com/traffic/services/4/flowSegmentData/absolute/10/json"
        params = {
            "point": f"{latitude},{longitude}",
            "unit": "KMPH"
        }
        try:
            data = await self._fetch(url, params)
            flow = data.get("flowSegmentData", {})
            current_speed = flow.get("currentSpeed", 40.0)
            free_flow_speed = flow.get("freeFlowSpeed", 60.0)
            congestion = get_traffic_severity(current_speed, free_flow_speed)

            return {
                "current_speed": current_speed,
                "free_flow_speed": free_flow_speed,
                "congestion_level": congestion,
                "road_status": "Smooth" if congestion == "green" else "Moderate slowdown" if congestion == "yellow" else "Heavy delay" if congestion == "red" else "Standstill"
            }
        except Exception as e:
            logger.warning(f"Error fetching traffic flow: {e}")
            return {
                "current_speed": 40.0,
                "free_flow_speed": 60.0,
                "congestion_level": "green",
                "road_status": "Smooth"
            }

    async def get_traffic_incidents(self, latitude: float, longitude: float) -> List[Dict[str, Any]]:
        min_lat = latitude - 0.1
        max_lat = latitude + 0.1
        min_lon = longitude - 0.1
        max_lon = longitude + 0.1

        url = f"https://api.tomtom.com/traffic/services/4/incidentDetails/s3/{min_lon},{min_lat},{max_lon},{max_lat}/10/-1/json"
        params = {
            "projection": "EPSG4326",
            "language": "en-GB"
        }
        try:
            data = await self._fetch(url, params)
            incidents = []
            tm = data.get("tm", {})
            for item in tm.get("poi", []):
                coords = item.get("p", "").split(",")
                if len(coords) >= 2:
                    lat = float(coords[0])
                    lon = float(coords[1])
                else:
                    lat = latitude
                    lon = longitude

                desc = item.get("d", "Traffic disruption")
                delay = item.get("dl", 0)
                tomtom_severity = item.get("s", 0)
                severity = "low" if tomtom_severity <= 1 else "medium" if tomtom_severity == 2 else "high" if tomtom_severity == 3 else "critical"

                ic_type = "Heavy Traffic"
                if "accident" in desc.lower():
                    ic_type = "Accident"
                elif "closed" in desc.lower() or "closure" in desc.lower():
                    ic_type = "Closure"
                elif "work" in desc.lower() or "construction" in desc.lower():
                    ic_type = "Construction"

                incidents.append({
                    "id": item.get("id", "inc_") + "_" + str(lat),
                    "latitude": lat,
                    "longitude": lon,
                    "title": ic_type,
                    "description": desc,
                    "severity": severity,
                    "delay": delay
                })
            return incidents
        except Exception as e:
            logger.warning(f"Error fetching incidents: {e}")
            return []

traffic_service = TrafficService()
