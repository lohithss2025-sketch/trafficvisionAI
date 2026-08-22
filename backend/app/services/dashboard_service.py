from datetime import datetime
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models.user import User, UserRole
from app.models.road import Road, TrafficData, Alert, Weather, CongestionLevel

def get_dashboard_data(db: Session) -> dict:
    """Retrieve statistics and system metrics for the dashboard."""
    total_users = db.query(User).count()
    active_users = db.query(User).filter(User.is_active == True).count()
    active_operators = db.query(User).filter(User.role == UserRole.OPERATOR, User.is_active == True).count()
    
    # Road aggregates
    total_roads = db.query(Road).count()
    congested_roads = db.query(Road).join(TrafficData).filter(TrafficData.congestion_level.in_([CongestionLevel.RED, CongestionLevel.ORANGE])).count()
    
    # Vehicles today (sum of current live counts)
    vehicles_today = db.query(func.sum(TrafficData.vehicle_count)).scalar() or 0
    
    # Average speed
    avg_speed = db.query(func.avg(TrafficData.average_speed)).scalar() or 0.0
    
    # Active alerts
    active_alerts = db.query(Alert).filter(Alert.status == "active").count()
    
    # Live weather info
    weather = db.query(Weather).order_by(Weather.timestamp.desc()).first()
    weather_data = {
        "temperature": weather.temperature if weather else 32.0,
        "humidity": weather.humidity if weather else 70.0,
        "wind_speed": weather.wind_speed if weather else 12.0,
        "visibility": weather.visibility if weather else 10.0,
        "rain_chance": weather.rain_chance if weather else 10.0,
        "condition": weather.condition if weather else "Sunny"
    } if weather else None

    # Top congested roads
    top_congested = []
    congested_query = db.query(Road).join(TrafficData).order_by(TrafficData.congestion_level.desc(), TrafficData.vehicle_count.desc()).limit(5).all()
    for r in congested_query:
        top_congested.append({
            "id": r.id,
            "name": r.name,
            "road_type": r.road_type,
            "vehicle_count": r.traffic_data.vehicle_count,
            "average_speed": r.traffic_data.average_speed,
            "congestion": r.traffic_data.congestion_level
        })

    return {
        "total_users": total_users,
        "active_users": active_users,
        "active_operators": active_operators,
        "total_roads": total_roads,
        "congested_roads_count": congested_roads,
        "vehicles_today": int(vehicles_today),
        "average_speed": round(float(avg_speed), 1),
        "active_alerts_count": active_alerts,
        "weather": weather_data,
        "top_congested_roads": top_congested,
        "system_status": "Running",
        "server_time": datetime.now().isoformat()
    }
