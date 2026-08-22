import logging
from sqlalchemy.orm import Session
from datetime import datetime
from app.models.navigation import NavigationSession, NavigationRoute, NavigationEvent, NavigationHistory, RouteAlert
from typing import Dict, Any, List

logger = logging.getLogger(__name__)

class NavigationService:
    def start_session(
        self, db: Session, user_id: int, source_name: str, source_lat: float, source_lon: float,
        dest_name: str, dest_lat: float, dest_lon: float, route_details: Dict[str, Any]
    ) -> NavigationSession:
        # Create session
        session = NavigationSession(
            user_id=user_id,
            status="active",
            source_lat=source_lat,
            source_lon=source_lon,
            source_name=source_name,
            dest_lat=dest_lat,
            dest_lon=dest_lon,
            dest_name=dest_name,
            current_lat=source_lat,
            current_lon=source_lon
        )
        db.add(session)
        db.flush()

        # Save main route
        db_route = NavigationRoute(
            session_id=session.id,
            distance_meters=route_details.get("distanceMeters", 0),
            travel_time_seconds=route_details.get("travelTimeSeconds", 0),
            traffic_delay_seconds=route_details.get("trafficDelaySeconds", 0),
            route_geometry={"coordinates": route_details.get("routeGeometry", [])},
            instructions={"instructions": route_details.get("instructions", [])},
            is_alternative=False,
            route_type="fastest"
        )
        db.add(db_route)

        # Log event
        event = NavigationEvent(
            session_id=session.id,
            event_type="start",
            message=f"Navigation started from {source_name} to {dest_name}"
        )
        db.add(event)
        
        db.commit()
        db.refresh(session)
        return session

    def update_position(self, db: Session, session_id: int, lat: float, lon: float) -> None:
        session = db.query(NavigationSession).filter(NavigationSession.id == session_id).first()
        if session:
            session.current_lat = lat
            session.current_lon = lon
            db.commit()

    def log_event(self, db: Session, session_id: int, event_type: str, message: str) -> None:
        event = NavigationEvent(
            session_id=session_id,
            event_type=event_type,
            message=message
        )
        db.add(event)
        db.commit()

    def stop_session(self, db: Session, session_id: int, status: str = "completed") -> NavigationSession:
        session = db.query(NavigationSession).filter(NavigationSession.id == session_id).first()
        if session:
            session.status = status
            
            # Log event
            event = NavigationEvent(
                session_id=session.id,
                event_type="stop",
                message=f"Navigation session stopped with status: {status}"
            )
            db.add(event)
            db.commit()
            db.refresh(session)
        return session

    def add_history_entry(
        self, db: Session, user_id: int, source_name: str, destination_name: str,
        distance_meters: int, duration_seconds: int, traffic_delay_seconds: int, start_time: datetime
    ) -> NavigationHistory:
        history = NavigationHistory(
            user_id=user_id,
            source_name=source_name,
            destination_name=destination_name,
            distance_meters=distance_meters,
            duration_seconds=duration_seconds,
            traffic_delay_seconds=traffic_delay_seconds,
            start_time=start_time,
            arrival_time=datetime.now()
        )
        db.add(history)
        db.commit()
        db.refresh(history)
        return history

    def get_history(self, db: Session, user_id: int) -> List[NavigationHistory]:
        return db.query(NavigationHistory).filter(NavigationHistory.user_id == user_id).order_by(NavigationHistory.arrival_time.desc()).all()

navigation_service = NavigationService()
