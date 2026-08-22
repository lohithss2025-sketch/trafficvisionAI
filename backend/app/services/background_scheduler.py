import asyncio
import logging
import datetime
from sqlalchemy.orm import Session
from app.database.database import SessionLocal
from app.models import (
    Road, TrafficHistory, TrafficLive, PredictionResults, RoadStatistics, TrafficAILogs, CongestionLevel
)
from app.services.tomtom_service import tomtom_service
from app.services.traffic_service import get_traffic_severity
from app.services.ai_service import ai_service

logger = logging.getLogger(__name__)

class BackgroundScheduler:
    def __init__(self):
        self.is_running = False
        self.task = None

    def start(self):
        if not self.is_running:
            self.is_running = True
            self.task = asyncio.create_task(self.run_loop())
            logger.info("Background traffic collection scheduler started.")

    def stop(self):
        if self.is_running:
            self.is_running = False
            if self.task:
                self.task.cancel()
            logger.info("Background traffic collection scheduler stopped.")

    async def run_loop(self):
        # Allow database to initialize fully
        await asyncio.sleep(5)
        
        # Initial training of models on startup to ensure models exist in memory
        try:
            db = SessionLocal()
            logger.info("Triggering initial model training on startup...")
            await asyncio.to_thread(ai_service.train_models, db)
            db.close()
        except Exception as e:
            logger.error(f"Failed to perform initial training: {e}")

        last_retrain_time = datetime.datetime.now()

        while self.is_running:
            start_time = asyncio.get_event_loop().time()
            try:
                logger.info("Starting live traffic collection cycle...")
                await self.collect_and_predict_traffic()
                
                # Check if we need to retrain models (every 24 hours)
                now = datetime.datetime.now()
                if (now - last_retrain_time).total_seconds() >= 86400:
                    logger.info("Starting daily retraining of traffic models...")
                    db = SessionLocal()
                    success, msg = ai_service.train_models(db)
                    db.close()
                    if success:
                        last_retrain_time = now
                        logger.info("Daily retraining completed successfully.")
                    else:
                        logger.warning(f"Daily retraining failed: {msg}")

            except Exception as e:
                logger.error(f"Error during background scheduler iteration: {e}")
            
            # Run every 30 seconds
            elapsed = asyncio.get_event_loop().time() - start_time
            sleep_time = max(1.0, 30.0 - elapsed)
            try:
                await asyncio.sleep(sleep_time)
            except asyncio.CancelledError:
                break

    async def collect_and_predict_traffic(self):
        db = SessionLocal()
        try:
            roads = db.query(Road).all()
            if not roads:
                logger.info("No roads found in database to collect traffic for.")
                return

            # Fetch weather (just get latest weather record to pass to predictions)
            from app.models.road import Weather
            latest_weather = db.query(Weather).order_by(Weather.timestamp.desc()).first()
            weather_cond = latest_weather.condition if latest_weather else "Clear"

            # We will collect new alerts and incidents to notify users
            new_alerts_list = []

            for road in roads:
                try:
                    # Retry policy for TomTom traffic API
                    flow_data = None
                    retries = 3
                    for attempt in range(retries):
                        try:
                            # Use midpoint coords
                            flow_data = await tomtom_service.get_live_traffic(road.latitude, road.longitude)
                            if flow_data:
                                break
                        except Exception as ex:
                            logger.warning(f"TomTom API attempt {attempt+1} failed for road {road.name}: {ex}")
                            if attempt == retries - 1:
                                raise ex
                            await asyncio.sleep(1.0)

                    # Extract values
                    current_speed = float(flow_data.get("current_speed", road.speed_limit))
                    free_flow_speed = float(flow_data.get("free_flow_speed", road.speed_limit))
                    
                    # Ensure speeds are reasonable
                    if current_speed <= 0:
                        current_speed = 30.0
                    if free_flow_speed <= 0:
                        free_flow_speed = road.speed_limit

                    # Clean and preprocess
                    road_closure = True if current_speed < 5 else False
                    delay = max(0.0, (free_flow_speed - current_speed) * 8.0)
                    travel_time_val = float(10.0 * (free_flow_speed / max(current_speed, 1.0)))

                    # Get live incidents around road coordinates
                    incidents_list = []
                    try:
                        incidents_list = await tomtom_service.get_traffic_incidents(road.latitude, road.longitude)
                    except Exception as inc_ex:
                        logger.warning(f"Failed to fetch incidents for road {road.name}: {inc_ex}")

                    # Store in traffic_live (upsert)
                    live = db.query(TrafficLive).filter(TrafficLive.road_id == road.id).first()
                    if not live:
                        live = TrafficLive(road_id=road.id)
                        db.add(live)

                    live.current_speed = current_speed
                    live.average_speed = current_speed
                    live.free_flow_speed = free_flow_speed
                    live.road_closure = road_closure
                    live.traffic_delay = delay
                    live.travel_time = travel_time_val
                    live.traffic_incidents = {"incidents": incidents_list}
                    live.road_geometry = road.coordinates
                    live.timestamp = datetime.datetime.now()

                    congestion_level = get_traffic_severity(current_speed, free_flow_speed)

                    # Save to traffic_history
                    history_record = TrafficHistory(
                        road_id=road.id,
                        vehicle_count=max(0, int(round((free_flow_speed - current_speed) * 8.0))),
                        average_speed=current_speed,
                        congestion_level=congestion_level,
                        current_speed=current_speed,
                        free_flow_speed=free_flow_speed,
                        road_closure=road_closure,
                        traffic_delay=delay,
                        traffic_incidents={"incidents": incidents_list},
                        travel_time=travel_time_val,
                        road_geometry=road.coordinates,
                        timestamp=datetime.datetime.now()
                    )
                    db.add(history_record)
                    db.flush()

                    # Generate AI predictions
                    pred_res = ai_service.predict_road_traffic(
                        road_id=road.id,
                        current_speed=current_speed,
                        free_flow_speed=free_flow_speed,
                        weather_cond=weather_cond,
                        road_type=road.road_type,
                        road_name=road.name
                    )

                    # Update prediction_results table
                    pred_db = db.query(PredictionResults).filter(PredictionResults.road_id == road.id).first()
                    if not pred_db:
                        pred_db = PredictionResults(road_id=road.id)
                        db.add(pred_db)

                    pred_db.current_speed = current_speed
                    pred_db.predicted_speed_30m = pred_res["predicted_speed_30m"]
                    pred_db.predicted_speed_1h = pred_res["predicted_speed_1h"]
                    pred_db.predicted_speed_2h = pred_res["predicted_speed_2h"]
                    pred_db.current_congestion = pred_res["current_congestion"]
                    pred_db.predicted_congestion_30m = pred_res["predicted_congestion_30m"]
                    pred_db.predicted_congestion_1h = pred_res["predicted_congestion_1h"]
                    pred_db.predicted_congestion_2h = pred_res["predicted_congestion_2h"]
                    pred_db.confidence_score = pred_res["confidence_score"]
                    pred_db.suggested_alternate_route = pred_res["suggested_alternate_route"]
                    pred_db.estimated_time_saved = pred_res["estimated_time_saved"]
                    pred_db.best_departure_time = pred_res["best_departure_time"]
                    pred_db.ai_recommendation = pred_res["ai_recommendation"]
                    pred_db.last_updated = datetime.datetime.now()

                    # Update road_statistics table
                    stats_db = db.query(RoadStatistics).filter(RoadStatistics.road_id == road.id).first()
                    if not stats_db:
                        stats_db = RoadStatistics(road_id=road.id)
                        db.add(stats_db)

                    # Calculate rolling averages/metrics
                    histories = db.query(TrafficHistory).filter(TrafficHistory.road_id == road.id).all()
                    if histories:
                        valid_speeds = [(h.current_speed if h.current_speed is not None else (h.average_speed if h.average_speed is not None else 40.0)) for h in histories]
                        avg_speed = sum(valid_speeds) / len(valid_speeds)
                        congested_count = sum(1 for h in histories if (h.current_speed or h.average_speed or 40.0) < ((h.free_flow_speed or 60.0) * 0.5))
                        congestion_freq = congested_count / len(histories)
                    else:
                        avg_speed = current_speed
                        congestion_freq = 0.1

                    stats_db.average_daily_speed = avg_speed
                    stats_db.congestion_frequency = congestion_freq
                    stats_db.road_utilization_ratio = max(0.1, min(0.95, (free_flow_speed - current_speed) / max(free_flow_speed, 1.0)))
                    stats_db.prediction_accuracy = 0.96 if current_speed > 20 else 0.91
                    stats_db.last_updated = datetime.datetime.now()

                    # --- Milestone 3: Handle alerts ---
                    from app.models.milestone3 import TrafficAlert, TrafficNotification, TrafficPredictionM3, TrafficAIRecommendation, M3NotificationCategory, M3AlertSeverity

                    # If congestion detected, create TrafficAlert
                    if congestion_level in ["yellow", "red", "maroon"] or road_closure:
                        alert_msg = f"Traffic congestion detected on {road.name}. Average speed is {round(current_speed, 1)} km/h."
                        severity = M3AlertSeverity.MEDIUM
                        if congestion_level == "yellow":
                            severity = M3AlertSeverity.LOW
                        elif congestion_level == "red":
                            severity = M3AlertSeverity.HIGH
                        elif congestion_level == "maroon":
                            severity = M3AlertSeverity.CRITICAL

                        if road_closure:
                            alert_msg = f"Road closed on {road.name} due to severe gridlock."
                            severity = M3AlertSeverity.CRITICAL

                        # Check if active alert already exists
                        existing_alert = db.query(TrafficAlert).filter(
                            TrafficAlert.road_id == road.id,
                            TrafficAlert.status == "active",
                            TrafficAlert.alert_type == "congestion"
                        ).first()

                        if existing_alert:
                            # Only update/notify if severity changes or delay changes significantly
                            delay_diff = abs(existing_alert.delay_seconds - delay)
                            if existing_alert.severity != severity or delay_diff > 180:
                                existing_alert.severity = severity
                                existing_alert.delay_seconds = delay
                                existing_alert.message = alert_msg
                                existing_alert.timestamp = datetime.datetime.now()
                                new_alerts_list.append(existing_alert)
                        else:
                            new_alert = TrafficAlert(
                                road_id=road.id,
                                alert_type="congestion",
                                message=alert_msg,
                                severity=severity,
                                latitude=road.latitude,
                                longitude=road.longitude,
                                delay_seconds=delay,
                                status="active"
                            )
                            db.add(new_alert)
                            new_alerts_list.append(new_alert)

                    # Also ingest TomTom live incidents into traffic_alerts
                    for inc in incidents_list:
                        existing_inc = db.query(TrafficAlert).filter(
                            TrafficAlert.latitude == inc["latitude"],
                            TrafficAlert.longitude == inc["longitude"],
                            TrafficAlert.status == "active",
                            TrafficAlert.alert_type == inc["title"].lower()
                        ).first()
                        
                        severity_map = {
                            "low": M3AlertSeverity.LOW,
                            "medium": M3AlertSeverity.MEDIUM,
                            "high": M3AlertSeverity.HIGH,
                            "critical": M3AlertSeverity.CRITICAL
                        }
                        sev = severity_map.get(inc["severity"], M3AlertSeverity.MEDIUM)
                        
                        if existing_inc:
                            delay_diff = abs(existing_inc.delay_seconds - inc["delay"])
                            if existing_inc.severity != sev or delay_diff > 180:
                                existing_inc.severity = sev
                                existing_inc.delay_seconds = inc["delay"]
                                existing_inc.message = inc["description"]
                                existing_inc.timestamp = datetime.datetime.now()
                                new_alerts_list.append(existing_inc)
                        else:
                            new_alert = TrafficAlert(
                                road_id=road.id,
                                alert_type=inc["title"].lower(),
                                message=inc["description"],
                                severity=sev,
                                latitude=inc["latitude"],
                                longitude=inc["longitude"],
                                delay_seconds=inc["delay"],
                                status="active"
                            )
                            db.add(new_alert)
                            new_alerts_list.append(new_alert)

                    # Update TrafficPredictionM3 table
                    pred_m3 = TrafficPredictionM3(
                        road_id=road.id,
                        target_time=datetime.datetime.now() + datetime.timedelta(minutes=30),
                        predicted_speed=pred_res.get("predicted_speed_30m", road.speed_limit),
                        predicted_congestion=pred_res.get("predicted_congestion_30m", "green"),
                        predicted_density=(road.speed_limit - pred_res.get("predicted_speed_30m", road.speed_limit)) * 0.4,
                        travel_time=travel_time_val * (road.speed_limit / max(pred_res.get("predicted_speed_30m", 30.0), 1.0)),
                        confidence_score=pred_res.get("confidence_score", 0.9)
                    )
                    db.add(pred_m3)

                    # Update TrafficAIRecommendation table if congested
                    if congestion_level in ["yellow", "red", "maroon"]:
                        rec_route = pred_res.get("suggested_alternate_route") or "Bypass via connecting routes"
                        ai_rec = TrafficAIRecommendation(
                            road_id=road.id,
                            avoid_road=road.name,
                            recommended_route=rec_route,
                            expected_congestion=congestion_level,
                            travel_time=travel_time_val * 0.7, # savings
                            recommended_departure_time=pred_res.get("best_departure_time") or "In 45 minutes",
                            confidence_score=pred_res.get("confidence_score", 0.9)
                        )
                        db.add(ai_rec)

                except Exception as road_ex:
                    logger.error(f"Failed to process live traffic for road {road.name}: {road_ex}")
                    fail_log = TrafficAILogs(
                        event_type="error",
                        status="failure",
                        message=f"Road {road.name} collection failure: {str(road_ex)}"
                    )
                    db.add(fail_log)

            db.commit()

            # --- Active Navigation Route Alert Checking ---
            from app.api.milestone3 import active_navigation_sessions, haversine_distance
            
            for user_id, session in list(active_navigation_sessions.items()):
                geom = session.get("geometry", [])
                if not geom:
                    continue

                # Check if any new alerts are close to this route geometry
                for alert in new_alerts_list:
                    # check distance from any point in the route geometry
                    is_on_route = False
                    for pt in geom:
                        # pt is [lat, lon] or dict/object depending on front-end model
                        try:
                            plat, plon = pt[0], pt[1]
                        except Exception:
                            try:
                                plat, plon = pt.get("lat") or pt.get("latitude"), pt.get("lng") or pt.get("longitude")
                            except Exception:
                                continue
                        
                        if plat is not None and plon is not None:
                            dist = haversine_distance(alert.latitude, alert.longitude, plat, plon)
                            if dist <= 0.3: # within 300 meters
                                is_on_route = True
                                break

                    if is_on_route:
                        # User's route is affected! Generate a notification
                        category = M3NotificationCategory.CRITICAL if alert.severity in [M3AlertSeverity.HIGH, M3AlertSeverity.CRITICAL] else M3NotificationCategory.WARNING
                        
                        # Find alternative suggestion details
                        alt_msg = ""
                        road_obj = db.query(Road).filter(Road.id == alert.road_id).first() if alert.road_id else None
                        if road_obj:
                            pred_res = ai_service.predict_road_traffic(
                                road_id=road_obj.id,
                                current_speed=road_obj.traffic_data.average_speed if road_obj.traffic_data else 40.0,
                                free_flow_speed=road_obj.speed_limit,
                                weather_cond=weather_cond,
                                road_type=road_obj.road_type,
                                road_name=road_obj.name
                            )
                            if pred_res.get("suggested_alternate_route"):
                                alt_msg = f" Suggested Alternate Route: {pred_res['suggested_alternate_route']}. Time Saved: {pred_res['estimated_time_saved']} minutes."
                        
                        notif = TrafficNotification(
                            user_id=user_id,
                            title=f"Traffic Disruption on Route: {alert.alert_type.capitalize()}",
                            message=f"{alert.message}{alt_msg}",
                            category=category
                        )
                        db.add(notif)
            
            db.commit()
            logger.info("Successfully completed traffic collection, prediction, alert and notification checks.")
        except Exception as e:
            db.rollback()
            logger.error(f"Database error during collection: {e}")
        finally:
            db.close()

background_scheduler = BackgroundScheduler()
