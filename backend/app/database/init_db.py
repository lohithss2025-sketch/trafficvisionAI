import logging
from sqlalchemy import inspect, text
from sqlalchemy.orm import Session
from app.database.database import engine, Base, SessionLocal
from app.models.user import User, UserRole
from app.core.security import get_password_hash
from app.core.config import settings

logger = logging.getLogger(__name__)


def ensure_traffic_history_schema(db: Session) -> None:
    """Backfill older SQLite schemas with the columns required by current traffic code."""
    inspector = inspect(engine)
    if not inspector.has_table("traffic_history"):
        return

    existing_columns = {col["name"] for col in inspector.get_columns("traffic_history")}
    column_definitions = {
        "congestion_level": "VARCHAR(20) DEFAULT 'green'",
        "current_speed": "FLOAT",
        "free_flow_speed": "FLOAT",
        "road_closure": "BOOLEAN",
        "traffic_delay": "FLOAT",
        "traffic_incidents": "JSON",
        "travel_time": "FLOAT",
        "road_geometry": "JSON",
    }

    for column_name, column_type in column_definitions.items():
        if column_name in existing_columns:
            continue

        logger.warning(f"Adding missing column '{column_name}' to traffic_history table.")
        try:
            db.execute(text(f"ALTER TABLE traffic_history ADD COLUMN {column_name} {column_type}"))
            db.commit()
        except Exception as exc:
            logger.error(f"Failed to add column '{column_name}' to traffic_history: {exc}")
            db.rollback()
            raise

    db.execute(text("UPDATE traffic_history SET congestion_level = 'green' WHERE congestion_level IS NULL"))
    db.commit()


def init_db(db: Session = None) -> None:
    """Create tables and seed initial users."""
    logger.info("Initializing database tables...")
    try:
        Base.metadata.create_all(bind=engine)
    except Exception as create_ex:
        logger.warning(f"Metadata creation warning (tables may already exist): {create_ex}")

    if db is None:
        db = SessionLocal()
        own_session = True
    else:
        own_session = False

    try:
        ensure_traffic_history_schema(db)
    except Exception:
        if own_session:
            db.close()
        raise
        
    try:
        # Seed Admin User
        admin_email = settings.SEED_ADMIN_EMAIL
        admin = db.query(User).filter(User.email == admin_email).first()
        if not admin:
            logger.info(f"Seeding admin user: {admin_email}")
            admin_user = User(
                full_name="System Admin",
                email=admin_email,
                hashed_password=get_password_hash(settings.SEED_ADMIN_PASSWORD),
                role=UserRole.ADMIN,
                is_active=True
            )
            db.add(admin_user)
            db.commit()
            logger.info("Admin user seeded successfully.")
        else:
            logger.info("Admin user already exists.")

        # Seed Operator User
        operator_email = settings.SEED_OPERATOR_EMAIL
        operator = db.query(User).filter(User.email == operator_email).first()
        if not operator:
            logger.info(f"Seeding operator user: {operator_email}")
            operator_user = User(
                full_name="Traffic Operator",
                email=operator_email,
                hashed_password=get_password_hash(settings.SEED_OPERATOR_PASSWORD),
                role=UserRole.OPERATOR,
                is_active=True
            )
            db.add(operator_user)
            db.commit()
            logger.info("Operator user seeded successfully.")
        else:
            logger.info("Operator user already exists.")

        # Seed Chennai roads if empty
        from app.models.road import Road, TrafficData, TrafficHistory, TrafficSignal, Junction, Weather, Alert, CongestionLevel, AlertType, SeverityLevel
        road_count = db.query(Road).count()
        if road_count == 0:
            logger.info("Seeding Chennai roads and simulated traffic data...")
            chennai_roads = [
                {
                    "name": "Anna Salai",
                    "road_type": "Highway",
                    "latitude": 13.0600,
                    "longitude": 80.2500,
                    "speed_limit": 60,
                    "coordinates": {"points": [
                        [13.0827, 80.2755], [13.0768, 80.2701], [13.0645, 80.2570], 
                        [13.0560, 80.2482], [13.0452, 80.2405], [13.0255, 80.2241], [13.0070, 80.2115]
                    ]},
                    "vehicle_count": 450,
                    "average_speed": 22.5,
                    "congestion_level": CongestionLevel.RED
                },
                {
                    "name": "GST Road",
                    "road_type": "Highway",
                    "latitude": 12.9800,
                    "longitude": 80.1800,
                    "speed_limit": 80,
                    "coordinates": {"points": [
                        [13.0067, 80.2115], [12.9941, 80.1985], [12.9805, 80.1795], 
                        [12.9660, 80.1610], [12.9520, 80.1420], [12.9250, 80.1180]
                    ]},
                    "vehicle_count": 320,
                    "average_speed": 45.0,
                    "congestion_level": CongestionLevel.YELLOW
                },
                {
                    "name": "OMR (Old Mahabalipuram Road)",
                    "road_type": "Arterial",
                    "latitude": 12.9000,
                    "longitude": 80.2300,
                    "speed_limit": 70,
                    "coordinates": {"points": [
                        [13.0070, 80.2485], [12.9890, 80.2470], [12.9680, 80.2455], 
                        [12.9460, 80.2440], [12.9150, 80.2310], [12.8750, 80.2220], [12.8440, 80.2265]
                    ]},
                    "vehicle_count": 580,
                    "average_speed": 15.0,
                    "congestion_level": CongestionLevel.RED
                },
                {
                    "name": "ECR (East Coast Road)",
                    "road_type": "Highway",
                    "latitude": 12.8500,
                    "longitude": 80.2500,
                    "speed_limit": 80,
                    "coordinates": {"points": [
                        [12.9850, 80.2590], [12.9620, 80.2595], [12.9350, 80.2580], 
                        [12.8950, 80.2540], [12.8500, 80.2480], [12.8000, 80.2410]
                    ]},
                    "vehicle_count": 120,
                    "average_speed": 70.0,
                    "congestion_level": CongestionLevel.GREEN
                },
                {
                    "name": "Poonamallee High Road",
                    "road_type": "Arterial",
                    "latitude": 13.0750,
                    "longitude": 80.2100,
                    "speed_limit": 60,
                    "coordinates": {"points": [
                        [13.0827, 80.2707], [13.0785, 80.2530], [13.0740, 80.2320], 
                        [13.0715, 80.2140], [13.0690, 80.1890], [13.0640, 80.1550]
                    ]},
                    "vehicle_count": 280,
                    "average_speed": 35.0,
                    "congestion_level": CongestionLevel.YELLOW
                },
                {
                    "name": "Mount Road",
                    "road_type": "Arterial",
                    "latitude": 13.0200,
                    "longitude": 80.2200,
                    "speed_limit": 50,
                    "coordinates": {"points": [
                        [13.0452, 80.2405], [13.0320, 80.2310], [13.0180, 80.2220], [13.0070, 80.2115]
                    ]},
                    "vehicle_count": 390,
                    "average_speed": 28.0,
                    "congestion_level": CongestionLevel.ORANGE
                },
                {
                    "name": "Inner Ring Road",
                    "road_type": "Arterial",
                    "latitude": 13.0500,
                    "longitude": 80.2000,
                    "speed_limit": 60,
                    "coordinates": {"points": [
                        [13.0880, 80.2080], [13.0710, 80.2050], [13.0500, 80.2010], 
                        [13.0300, 80.2020], [13.0067, 80.2115]
                    ]},
                    "vehicle_count": 180,
                    "average_speed": 52.0,
                    "congestion_level": CongestionLevel.GREEN
                }
            ]

            for rd in chennai_roads:
                road_obj = Road(
                    name=rd["name"],
                    road_type=rd["road_type"],
                    latitude=rd["latitude"],
                    longitude=rd["longitude"],
                    speed_limit=rd["speed_limit"],
                    coordinates=rd["coordinates"]
                )
                db.add(road_obj)
                db.flush()  # to populate road_obj.id

                # add traffic data
                t_data = TrafficData(
                    road_id=road_obj.id,
                    vehicle_count=rd["vehicle_count"],
                    average_speed=rd["average_speed"],
                    congestion_level=rd["congestion_level"]
                )
                db.add(t_data)

                # add some history
                for i in range(1, 6):
                    speed_value = float(rd["average_speed"] * (1.2 - i * 0.05))
                    if speed_value >= 45:
                        congestion_value = CongestionLevel.GREEN
                    elif speed_value >= 30:
                        congestion_value = CongestionLevel.YELLOW
                    elif speed_value >= 15:
                        congestion_value = CongestionLevel.ORANGE
                    else:
                        congestion_value = CongestionLevel.RED

                    history_obj = TrafficHistory(
                        road_id=road_obj.id,
                        vehicle_count=int(rd["vehicle_count"] * (0.8 + i * 0.1)),
                        average_speed=speed_value,
                        congestion_level=congestion_value,
                        current_speed=speed_value,
                        free_flow_speed=road_obj.speed_limit,
                        road_closure=False,
                        traffic_delay=max(0.0, (road_obj.speed_limit - speed_value) * 8.0),
                        travel_time=max(5.0, 10.0 * (road_obj.speed_limit / max(speed_value, 1.0)))
                    )
                    db.add(history_obj)
            
            # seed weather
            weather_obj = Weather(
                temperature=32.5,
                humidity=75.0,
                wind_speed=14.5,
                visibility=9.0,
                rain_chance=20.0,
                condition="Scattered Clouds"
            )
            db.add(weather_obj)

            # seed traffic signals
            signals = [
                {"name": "Anna Salai Junction Signal", "lat": 13.0600, "lng": 80.2500, "status": "Red", "cycle": 90},
                {"name": "OMR Tidel Park Signal", "lat": 12.9890, "lng": 80.2470, "status": "Green", "cycle": 120},
                {"name": "GST Guindy Signal", "lat": 13.0080, "lng": 80.2130, "status": "Yellow", "cycle": 60}
            ]
            for sig in signals:
                sig_obj = TrafficSignal(
                    junction_name=sig["name"],
                    latitude=sig["lat"],
                    longitude=sig["lng"],
                    status=sig["status"],
                    cycle_time=sig["cycle"]
                )
                db.add(sig_obj)

            # seed junctions
            junctions = [
                {"name": "Guindy Kathipara Flyover", "lat": 13.0067, "lng": 80.2206, "roads": ["GST Road", "Mount Road", "Inner Ring Road"]},
                {"name": "Madhya Kailash", "lat": 13.0070, "lng": 80.2485, "roads": ["OMR", "Anna Salai", "ECR"]}
            ]
            for junc in junctions:
                junc_obj = Junction(
                    name=junc["name"],
                    latitude=junc["lat"],
                    longitude=junc["lng"],
                    connection_roads={"roads": junc["roads"]}
                )
                db.add(junc_obj)

            # seed alerts
            alerts = [
                {"road_name": "Anna Salai", "type": AlertType.MAINTENANCE, "msg": "Road milling and resurfacing work near Gemini Flyover.", "severity": SeverityLevel.MEDIUM},
                {"road_name": "OMR (Old Mahabalipuram Road)", "type": AlertType.ACCIDENT, "msg": "Minor collision involving two cars near Tidel Park. Slow traffic moving.", "severity": SeverityLevel.HIGH},
                {"road_name": "GST Road", "type": AlertType.CLOSURE, "msg": "Flyover maintenance work near Guindy. Single lane open.", "severity": SeverityLevel.CRITICAL}
            ]
            for al in alerts:
                target_road = db.query(Road).filter(Road.name == al["road_name"]).first()
                alert_obj = Alert(
                    road_id=target_road.id if target_road else None,
                    alert_type=al["type"],
                    message=al["msg"],
                    severity=al["severity"],
                    status="active"
                )
                db.add(alert_obj)

            db.commit()
            logger.info("Successfully seeded Chennai roads, traffic, signals, weather, alerts.")
            
    except Exception as e:
        logger.error(f"Error during database initialization: {e}")
        db.rollback()
        raise e
    finally:
        if own_session:
            db.close()

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    init_db()
