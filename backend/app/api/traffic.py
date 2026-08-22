from fastapi import APIRouter, Depends, HTTPException, Query, status, Response
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database.database import get_db
from app.core.permissions import get_current_user
from app.models.user import User
from app.models.road import TrafficData, Alert, TrafficSignal, Junction, Weather
from app.schemas.road_schema import TrafficDataSchema, AlertSchema, TrafficSignalSchema, JunctionSchema, WeatherSchema
from app.services.tomtom_service import tomtom_service
from app.services.traffic_processor import process_traffic_segment, deduplicate_segments
from app.models.road import Road

router = APIRouter(tags=["Traffic"])

from app.utils.jwt_handler import decode_access_token

@router.get("/traffic/tiles/flow/{z}/{x}/{y}.png")
async def get_flow_tile_proxy(
    z: int, x: int, y: int,
    style: str = Query("absolute", description="TomTom tile flow style style"),
    token: Optional[str] = Query(None, description="Auth token via query parameter"),
    db: Session = Depends(get_db)
):
    """Secure proxy for TomTom Traffic Flow tiles to avoid exposing API keys on the frontend."""
    is_valid = False
    if token:
        payload = decode_access_token(token)
        if payload and payload.get("sub"):
            is_valid = True
            
    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials"
        )
        
    try:
        tile_bytes = await tomtom_service.get_flow_tile(style, z, x, y)
        return Response(content=tile_bytes, media_type="image/png")
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to load flow tile: {str(e)}"
        )

@router.get("/traffic/tiles/incidents/{z}/{x}/{y}.png")
async def get_incident_tile_proxy(
    z: int, x: int, y: int,
    style: str = Query("s3", description="TomTom tile incident style style"),
    token: Optional[str] = Query(None, description="Auth token via query parameter"),
    db: Session = Depends(get_db)
):
    """Secure proxy for TomTom Traffic Incident tiles to avoid exposing API keys on the frontend."""
    is_valid = False
    if token:
        payload = decode_access_token(token)
        if payload and payload.get("sub"):
            is_valid = True
            
    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials"
        )

    try:
        tile_bytes = await tomtom_service.get_incident_tile(style, z, x, y)
        return Response(content=tile_bytes, media_type="image/png")
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to load incident tile: {str(e)}"
        )



@router.get("/traffic")
async def get_traffic_status(
    latitude: Optional[float] = Query(None, description="Latitude for TomTom traffic flow"),
    longitude: Optional[float] = Query(None, description="Longitude for TomTom traffic flow"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get current traffic status.
    If latitude and longitude are provided, queries TomTom Traffic Flow API.
    Otherwise, returns local database traffic segments.
    """
    if latitude is not None and longitude is not None:
        try:
            return await tomtom_service.get_live_traffic(latitude, longitude)
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to fetch TomTom traffic flow: {str(e)}"
            )
    
    # Fallback to local DB
    return db.query(TrafficData).all()

@router.get("/incidents")
async def get_incidents(
    latitude: Optional[float] = Query(None, description="Latitude center"),
    longitude: Optional[float] = Query(None, description="Longitude center"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Retrieve live traffic incidents around specified location or city-wide active alerts."""
    if latitude is not None and longitude is not None:
        try:
            return await tomtom_service.get_traffic_incidents(latitude, longitude)
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to fetch traffic incidents: {str(e)}"
            )
            
    # Default to active DB alerts
    from app.models.milestone3 import TrafficAlert
    return db.query(TrafficAlert).filter(TrafficAlert.status == "active").all()

@router.get("/traffic/live")
def get_live_alerts_and_metadata(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Retrieve local live updates: alerts, weather, and traffic signals (legacy dashboard support)."""
    alerts = db.query(Alert).filter(Alert.status == "active").all()
    signals = db.query(TrafficSignal).all()
    junctions = db.query(Junction).all()
    weather = db.query(Weather).order_by(Weather.timestamp.desc()).first()

    return {
        "alerts": [AlertSchema.model_validate(a) for a in alerts],
        "signals": [TrafficSignalSchema.model_validate(s) for s in signals],
        "junctions": [JunctionSchema.model_validate(j) for j in junctions],
        "weather": WeatherSchema.model_validate(weather) if weather else None
    }


# --- AI PREDICTION ENGINE ENDPOINTS ---

from app.models import TrafficLive, TrafficHistory, PredictionResults, RoadStatistics, TrafficAILogs
from app.services.ai_service import ai_service
from app.models import Road

@router.get("/live-traffic")
def get_live_traffic_grid(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Retrieve automatic live traffic collection records for all roads."""
    records = db.query(TrafficLive).all()
    result = []
    for r in records:
        result.append({
            "id": r.id,
            "road_id": r.road_id,
            "road_name": r.road.name if r.road else "Unknown Road",
            "current_speed": r.current_speed,
            "average_speed": r.average_speed,
            "free_flow_speed": r.free_flow_speed,
            "road_closure": r.road_closure,
            "traffic_delay": r.traffic_delay,
            "traffic_incidents": r.traffic_incidents,
            "travel_time": r.travel_time,
            "road_geometry": r.road_geometry,
            "timestamp": r.timestamp.isoformat() if r.timestamp else None
        })
    return result

@router.get("/history")
def get_traffic_history_records(
    road_id: Optional[int] = Query(None, description="Filter history by road ID"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Retrieve historical traffic records."""
    query = db.query(TrafficHistory)
    if road_id is not None:
        query = query.filter(TrafficHistory.road_id == road_id)
    records = query.order_by(TrafficHistory.timestamp.desc()).limit(100).all()
    
    result = []
    for r in records:
        result.append({
            "id": r.id,
            "road_id": r.road_id,
            "road_name": r.road.name if r.road else "Unknown Road",
            "current_speed": r.current_speed,
            "average_speed": r.average_speed,
            "free_flow_speed": r.free_flow_speed,
            "road_closure": r.road_closure,
            "traffic_delay": r.traffic_delay,
            "travel_time": r.travel_time,
            "timestamp": r.timestamp.isoformat() if r.timestamp else None
        })
    return result

@router.get("/predict")
def get_general_predictions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Retrieve all current AI prediction results across the road network."""
    predictions = db.query(PredictionResults).all()
    result = []
    for p in predictions:
        result.append({
            "id": p.id,
            "road_id": p.road_id,
            "road_name": p.road.name if p.road else "Unknown Road",
            "current_speed": p.current_speed,
            "predicted_speed_30m": p.predicted_speed_30m,
            "predicted_speed_1h": p.predicted_speed_1h,
            "predicted_speed_2h": p.predicted_speed_2h,
            "current_congestion": p.current_congestion,
            "predicted_congestion_30m": p.predicted_congestion_30m,
            "predicted_congestion_1h": p.predicted_congestion_1h,
            "predicted_congestion_2h": p.predicted_congestion_2h,
            "confidence_score": p.confidence_score,
            "suggested_alternate_route": p.suggested_alternate_route,
            "estimated_time_saved": p.estimated_time_saved,
            "best_departure_time": p.best_departure_time,
            "ai_recommendation": p.ai_recommendation,
            "last_updated": p.last_updated.isoformat() if p.last_updated else None
        })
    return result

@router.get("/predict-road/{road_id}")
def get_prediction_by_road(
    road_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Retrieve live predictions and statistics for a specific road."""
    road = db.query(Road).filter(Road.id == road_id).first()
    if not road:
        raise HTTPException(status_code=404, detail="Road not found")

    pred = db.query(PredictionResults).filter(PredictionResults.road_id == road_id).first()
    stats = db.query(RoadStatistics).filter(RoadStatistics.road_id == road_id).first()

    # Get historical speed trend for the last 5 logs
    history_logs = db.query(TrafficHistory).filter(TrafficHistory.road_id == road_id).order_by(TrafficHistory.timestamp.desc()).limit(5).all()
    trend = [{"time": h.timestamp.strftime("%H:%M"), "speed": h.current_speed} for h in reversed(history_logs)]

    # If predictions are not generated yet, calculate live
    if not pred:
        weather_cond = "Clear"
        # Try to fetch latest weather condition
        from app.models.road import Weather
        weather = db.query(Weather).order_by(Weather.timestamp.desc()).first()
        if weather:
            weather_cond = weather.condition

        # fallback calculation
        live_speed = road.traffic_data.average_speed if road.traffic_data else 40.0
        pred_res = ai_service.predict_road_traffic(
            road_id=road_id,
            current_speed=live_speed,
            free_flow_speed=road.speed_limit,
            weather_cond=weather_cond,
            road_type=road.road_type,
            road_name=road.name
        )
        return {
            "road_name": road.name,
            "road_type": road.road_type,
            "speed_limit": road.speed_limit,
            "current_speed": live_speed,
            "predicted_speed": pred_res["predicted_speed_30m"],
            "predicted_speed_30m": pred_res["predicted_speed_30m"],
            "predicted_speed_1h": pred_res["predicted_speed_1h"],
            "predicted_speed_2h": pred_res["predicted_speed_2h"],
            "current_congestion": pred_res["current_congestion"],
            "predicted_congestion": pred_res["predicted_congestion_30m"],
            "predicted_congestion_30m": pred_res["predicted_congestion_30m"],
            "predicted_congestion_1h": pred_res["predicted_congestion_1h"],
            "predicted_congestion_2h": pred_res["predicted_congestion_2h"],
            "confidence_score": pred_res["confidence_score"],
            "suggested_alternate_route": pred_res["suggested_alternate_route"],
            "estimated_time_saved": pred_res["estimated_time_saved"],
            "best_departure_time": pred_res["best_departure_time"],
            "ai_recommendation": pred_res["ai_recommendation"],
            "historical_trend": trend,
            "accuracy": stats.prediction_accuracy if stats else 0.95
        }

    return {
        "road_name": road.name,
        "road_type": road.road_type,
        "speed_limit": road.speed_limit,
        "current_speed": pred.current_speed,
        "predicted_speed": pred.predicted_speed_30m,
        "predicted_speed_30m": pred.predicted_speed_30m,
        "predicted_speed_1h": pred.predicted_speed_1h,
        "predicted_speed_2h": pred.predicted_speed_2h,
        "current_congestion": pred.current_congestion,
        "predicted_congestion": pred.predicted_congestion_30m,
        "predicted_congestion_30m": pred.predicted_congestion_30m,
        "predicted_congestion_1h": pred.predicted_congestion_1h,
        "predicted_congestion_2h": pred.predicted_congestion_2h,
        "confidence_score": pred.confidence_score,
        "suggested_alternate_route": pred.suggested_alternate_route,
        "estimated_time_saved": pred.estimated_time_saved,
        "best_departure_time": pred.best_departure_time,
        "ai_recommendation": pred.ai_recommendation,
        "historical_trend": trend,
        "accuracy": stats.prediction_accuracy if stats else 0.95
    }

@router.get("/recommend-route")
def recommend_alternative_route(
    source_road_id: int = Query(..., description="ID of source road"),
    dest_road_id: int = Query(..., description="ID of destination road"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Generate best routing recommendation avoiding predicted congestion corridors."""
    src = db.query(Road).filter(Road.id == source_road_id).first()
    dst = db.query(Road).filter(Road.id == dest_road_id).first()
    
    if not src or not dst:
        raise HTTPException(status_code=404, detail="Source or destination road not found")

    # Fetch alternate recommendations
    pred = db.query(PredictionResults).filter(PredictionResults.road_id == source_road_id).first()
    
    alt_name = pred.suggested_alternate_route if pred and pred.suggested_alternate_route else "Bypassing primary corridors"
    time_saved = pred.estimated_time_saved if pred else 5.0
    best_time = pred.best_departure_time if pred else "Now"

    return {
        "best_alternate_route": alt_name,
        "avoid_congestion": True if (pred and pred.current_congestion in ["orange", "red"]) else False,
        "expected_delay_seconds": int(time_saved * 60 * 1.5) if (pred and pred.current_congestion in ["orange", "red"]) else 0,
        "best_departure_time": best_time,
        "estimated_time_saved_minutes": time_saved,
        "traffic_forecast": "predicted high volumes" if (pred and pred.predicted_congestion_30m in ["orange", "red"]) else "predicted clear"
    }

@router.get("/traffic-summary")
def get_grid_traffic_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Retrieve summary metrics and accuracy analysis of predicted congestion."""
    roads = db.query(Road).all()
    predictions = db.query(PredictionResults).all()
    stats = db.query(RoadStatistics).all()

    total_roads = len(roads)
    congested_count = sum(1 for p in predictions if p.current_congestion in ["orange", "red"])
    predicted_congested_count = sum(1 for p in predictions if p.predicted_congestion_30m in ["orange", "red"])

    # Calculate average network speed
    speeds = [p.current_speed for p in predictions]
    avg_speed = float(round(sum(speeds) / len(speeds), 1)) if speeds else 40.0

    # Calculate overall prediction accuracy
    accuracies = [s.prediction_accuracy for s in stats]
    avg_accuracy = float(round(sum(accuracies) / len(accuracies), 3)) if accuracies else 0.95

    # Identify most congested roads
    most_congested = []
    fastest_roads = []

    sorted_preds = sorted(predictions, key=lambda p: p.current_speed)
    for p in sorted_preds[:3]:
        most_congested.append({
            "road_id": p.road_id,
            "road_name": p.road.name if p.road else "Unknown Road",
            "current_speed": p.current_speed,
            "congestion": p.current_congestion
        })

    for p in reversed(sorted_preds):
        if len(fastest_roads) >= 3:
            break
        fastest_roads.append({
            "road_id": p.road_id,
            "road_name": p.road.name if p.road else "Unknown Road",
            "current_speed": p.current_speed,
            "congestion": p.current_congestion
        })

    return {
        "current_congestion_level": float(round((congested_count / total_roads) * 100, 1)) if total_roads else 0.0,
        "predicted_congestion_level": float(round((predicted_congested_count / total_roads) * 100, 1)) if total_roads else 0.0,
        "most_congested_roads": most_congested,
        "fastest_roads": fastest_roads,
        "prediction_accuracy": avg_accuracy,
        "average_speed": avg_speed,
        "traffic_trend": "increasing" if predicted_congested_count > congested_count else "stable"
    }

@router.get("/traffic/processed-segments")
def get_processed_traffic_segments(
    zoom: Optional[float] = Query(13.0, description="Current map zoom level"),
    min_lat: Optional[float] = Query(None),
    min_lon: Optional[float] = Query(None),
    max_lat: Optional[float] = Query(None),
    max_lon: Optional[float] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Returns clean, deduplicated, road-aligned traffic flow segments for map visualization.
    Filters segments based on map bounds and zoom hierarchy.
    """
    roads = db.query(Road).all()
    processed_list = []

    for r in roads:
        # Viewport bounds check
        if min_lat is not None and max_lat is not None and min_lon is not None and max_lon is not None:
            if not (min_lat <= r.latitude <= max_lat and min_lon <= r.longitude <= max_lon):
                continue

        # Zoom level hierarchy: zoom < 12 shows major corridors only
        r_type = (r.road_type or "").lower()
        is_major = r_type in ["highway", "expressway", "major", "ecr", "gst road", "arterial"]
        if zoom < 12 and not is_major:
            continue

        raw_coords = []
        if r.coordinates:
            if isinstance(r.coordinates, dict) and "points" in r.coordinates:
                raw_coords = r.coordinates["points"]
            elif isinstance(r.coordinates, list):
                raw_coords = r.coordinates

        if not raw_coords or len(raw_coords) < 2:
            continue

        curr_speed = r.traffic_data.average_speed if r.traffic_data else 40.0
        free_speed = float(r.speed_limit) if r.speed_limit else 60.0

        seg = process_traffic_segment(
            road_id=r.id,
            road_name=r.name,
            road_type=r.road_type,
            current_speed=curr_speed,
            free_flow_speed=free_speed,
            geometry=raw_coords
        )
        processed_list.append(seg)

    return deduplicate_segments(processed_list)

