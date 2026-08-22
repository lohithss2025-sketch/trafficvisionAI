from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional, Dict, Any
from datetime import datetime
import json
import logging

from app.database.database import get_db
from app.core.permissions import get_current_user
from app.models.user import User
from app.models.navigation import NavigationSession

from app.services.routing_service import routing_service
from app.services.traffic_service import traffic_service
from app.services.navigation_service import navigation_service
from app.services.rerouting_service import rerouting_service

from app.schemas.navigation import (
    NavigationRouteRequest, NavigationStartRequest, NavigationSessionResponse,
    RerouteCheckRequest
)

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Navigation Operations"])

@router.post("/navigation/route")
async def post_navigation_route(
    payload: NavigationRouteRequest,
    current_user: User = Depends(get_current_user)
):
    """Calculate safest and fastest traffic-aware routes with alternatives in Chennai."""
    try:
        routes = await routing_service.calculate_routes(
            payload.from_coords.latitude, payload.from_coords.longitude,
            payload.to_coords.latitude, payload.to_coords.longitude
        )
        return routes
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Route calculation failed: {str(e)}"
        )

@router.post("/navigation/start", response_model=NavigationSessionResponse)
async def post_navigation_start(
    payload: NavigationStartRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Starts an active navigation session."""
    try:
        session = navigation_service.start_session(
            db, current_user.id,
            payload.source_name, payload.source_lat, payload.source_lon,
            payload.dest_name, payload.dest_lat, payload.dest_lon,
            payload.route_details
        )
        return session
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to start navigation: {str(e)}"
        )

@router.post("/navigation/stop")
async def post_navigation_stop(
    payload: Dict[str, Any],
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Stops/completes an active navigation session."""
    session_id = payload.get("session_id")
    status_str = payload.get("status", "completed")
    if not session_id:
        raise HTTPException(status_code=400, detail="session_id is required.")
    
    try:
        session = navigation_service.stop_session(db, session_id, status_str)
        return {"status": "success", "session_id": session.id, "state": session.status}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to stop navigation: {str(e)}"
        )

@router.get("/navigation/traffic")
async def get_navigation_traffic(
    lat: float = Query(...),
    lon: float = Query(...),
    current_user: User = Depends(get_current_user)
):
    """Get live traffic flow metrics at current coordinate."""
    try:
        return await traffic_service.get_live_traffic_flow(lat, lon)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to fetch traffic flow."
        )

@router.get("/navigation/incidents")
async def get_navigation_incidents(
    lat: float = Query(...),
    lon: float = Query(...),
    current_user: User = Depends(get_current_user)
):
    """Get traffic incidents surrounding current coordinates."""
    try:
        return await traffic_service.get_traffic_incidents(lat, lon)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to fetch traffic incidents."
        )

@router.post("/navigation/reroute")
async def post_navigation_reroute(
    payload: RerouteCheckRequest,
    current_user: User = Depends(get_current_user)
):
    """
    Checks if user is off-route and checks if a faster alternative route is available.
    """
    off_route = rerouting_service.is_off_route(payload.current_lat, payload.current_lon, payload.route_geometry)
    
    better_route = None
    if off_route:
        try:
            new_routes = await routing_service.calculate_routes(
                payload.current_lat, payload.current_lon,
                payload.destination_lat, payload.destination_lon
            )
            better_route = new_routes["best_route"]
        except Exception as e:
            logger.warning(f"Off-route recalculation failed: {e}")
    else:
        try:
            routes = await routing_service.calculate_routes(
                payload.current_lat, payload.current_lon,
                payload.destination_lat, payload.destination_lon
            )
            best = routes["best_route"]
            if routes["alternative_routes"]:
                alt = routes["alternative_routes"][0]
                if rerouting_service.should_suggest_reroute(best["travelTimeSeconds"], alt["travelTimeSeconds"]):
                    better_route = alt
        except Exception:
            pass

    return {
        "off_route": off_route,
        "better_route": better_route
    }
