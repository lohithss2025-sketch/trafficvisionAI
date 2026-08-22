import logging
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional, Dict, Any

from app.database.database import get_db
from app.core.permissions import get_current_user
from app.models.user import User
from app.models.navigation import SavedLocation, RecentSearch
from app.services.tomtom_service import tomtom_service

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Search & Geocoding"])

@router.get("/search")
async def search_place(
    query: str = Query(..., min_length=2, description="Search term/query"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Search for locations via TomTom Search API biased to Chennai."""
    try:
        results = await tomtom_service.search_place(query)
        clean_results = []
        for idx, r in enumerate(results):
            clean_results.append({
                "id": str(idx),
                "name": r.get("name", ""),
                "address": r.get("address", ""),
                "latitude": r.get("latitude"),
                "longitude": r.get("longitude"),
                "type": r.get("type", "POI")
            })

        # Save query to database if results found
        if clean_results and current_user:
            try:
                first = clean_results[0]
                recent = RecentSearch(
                    user_id=current_user.id,
                    query=query,
                    latitude=first["latitude"],
                    longitude=first["longitude"],
                    place_name=first["name"]
                )
                db.add(recent)
                db.commit()
            except Exception as db_err:
                logger.warning(f"Failed to record recent search: {db_err}")
                db.rollback()

        return {"results": clean_results}
    except Exception as e:
        logger.error(f"Search endpoint error: {e}")
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Unable to search locations: {str(e)}"
        )

@router.get("/reverse-geocode")
async def get_reverse_geocode(
    lat: float = Query(...),
    lon: float = Query(...),
    current_user: User = Depends(get_current_user)
):
    """Reverse geocode coordinates into a structured Chennai address."""
    try:
        res = await tomtom_service.reverse_geocode(lat, lon)
        return {
            "name": res.get("name", f"Point at {lat:.4f}, {lon:.4f}"),
            "address": res.get("address", "Chennai, India"),
            "latitude": lat,
            "longitude": lon,
            "type": "Address"
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Reverse geocoding failed."
        )
