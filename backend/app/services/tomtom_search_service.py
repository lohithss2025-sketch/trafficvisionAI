import logging
import urllib.request
import urllib.parse
import json
import asyncio
from typing import List, Dict, Any
from app.core.config import settings

logger = logging.getLogger(__name__)

class TomTomSearchService:
    def __init__(self):
        self.api_key = settings.TOMTOM_API_KEY
        self._search_cache = {}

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
            logger.error(f"TomTom API Search error: {e}")
            raise Exception(f"TomTom API Search Error: {str(e)}")

    async def search_place(self, query: str) -> List[Dict[str, Any]]:
        query_key = query.strip().lower() if query else ""
        if query_key and query_key in self._search_cache:
            return self._search_cache[query_key]

        encoded_query = urllib.parse.quote(query)
        url = f"https://api.tomtom.com/search/2/search/{encoded_query}.json"
        
        # Biased towards Chennai coordinates (lat = 13.0600, lon = 80.2500)
        params = {
            "limit": 10,
            "lat": 13.0600,
            "lon": 80.2500,
            "radius": 50000,
            "language": "en-GB"
        }
        data = await self._fetch(url, params)
        results = []
        for result in data.get("results", []):
            pos = result.get("position", {})
            poi = result.get("poi", {})
            name = poi.get("name", result.get("address", {}).get("freeformAddress", "Unknown Place"))
            address = result.get("address", {}).get("freeformAddress", "")
            
            loc_type = "POI" if "poi" in result else result.get("type", "Street")
            if poi.get("categories"):
                loc_type = poi["categories"][0].replace("_", " ").title()
            elif "address" in result:
                loc_type = "Address"

            results.append({
                "id": result.get("id", ""),
                "name": name,
                "address": address,
                "latitude": pos.get("lat"),
                "longitude": pos.get("lon"),
                "type": loc_type
            })
        
        if query_key:
            self._search_cache[query_key] = results
        return results

    async def reverse_geocode(self, latitude: float, longitude: float) -> Dict[str, Any]:
        url = f"https://api.tomtom.com/search/2/reverseGeocode/{latitude},{longitude}.json"
        data = await self._fetch(url)
        addresses = data.get("addresses", [])
        if not addresses:
            return {
                "name": f"Point at {latitude:.4f}, {longitude:.4f}",
                "address": "Unknown Location",
                "latitude": latitude,
                "longitude": longitude,
                "type": "Address"
            }
        
        addr = addresses[0]
        return {
            "name": addr.get("address", {}).get("freeformAddress", "Address"),
            "address": addr.get("address", {}).get("freeformAddress", ""),
            "latitude": latitude,
            "longitude": longitude,
            "type": "Address"
        }

tomtom_search_service = TomTomSearchService()
