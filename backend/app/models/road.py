import enum
from datetime import datetime
from typing import Optional, List
from sqlalchemy import String, Integer, Float, Boolean, DateTime, Enum as SQLEnum, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.database.database import Base

class CongestionLevel(str, enum.Enum):
    GREEN = "green"
    YELLOW = "yellow"
    ORANGE = "orange"
    RED = "red"

class AlertType(str, enum.Enum):
    ACCIDENT = "accident"
    CLOSURE = "closure"
    MAINTENANCE = "maintenance"
    CONSTRUCTION = "construction"

class SeverityLevel(str, enum.Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"

class Road(Base):
    __tablename__ = "roads"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(150), index=True, nullable=False)
    road_type: Mapped[str] = mapped_column(String(50), default="Arterial", nullable=False)  # Highway, Arterial, ECR, etc.
    latitude: Mapped[float] = mapped_column(Float, nullable=False)  # Midpoint lat
    longitude: Mapped[float] = mapped_column(Float, nullable=False)  # Midpoint lng
    speed_limit: Mapped[int] = mapped_column(Integer, default=50, nullable=False)
    coordinates: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)  # List of [lat, lng] points for drawing polyline
    
    # Relationships
    traffic_data: Mapped["TrafficData"] = relationship(back_populates="road", uselist=False, cascade="all, delete-orphan")
    traffic_history: Mapped[List["TrafficHistory"]] = relationship(back_populates="road", cascade="all, delete-orphan")
    alerts: Mapped[List["Alert"]] = relationship(back_populates="road", cascade="all, delete-orphan")

    def __repr__(self) -> str:
        return f"<Road {self.name}>"

class TrafficData(Base):
    __tablename__ = "traffic_data"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    road_id: Mapped[int] = mapped_column(ForeignKey("roads.id"), unique=True, nullable=False)
    vehicle_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    average_speed: Mapped[float] = mapped_column(Float, default=40.0, nullable=False)
    congestion_level: Mapped[CongestionLevel] = mapped_column(SQLEnum(CongestionLevel), default=CongestionLevel.GREEN, nullable=False)
    last_updated: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    road: Mapped["Road"] = relationship(back_populates="traffic_data")

    def __repr__(self) -> str:
        return f"<TrafficData RoadID={self.road_id} Congestion={self.congestion_level}>"

class TrafficHistory(Base):
    __tablename__ = "traffic_history"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    road_id: Mapped[int] = mapped_column(ForeignKey("roads.id"), nullable=False)
    vehicle_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    average_speed: Mapped[float] = mapped_column(Float, nullable=False)
    congestion_level: Mapped[CongestionLevel] = mapped_column(
        SQLEnum(CongestionLevel),
        default=CongestionLevel.GREEN,
        nullable=False,
    )
    current_speed: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    free_flow_speed: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    road_closure: Mapped[Optional[bool]] = mapped_column(Boolean, default=False, nullable=True)
    traffic_delay: Mapped[Optional[float]] = mapped_column(Float, default=0.0, nullable=True)
    traffic_incidents: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    travel_time: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    road_geometry: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    road: Mapped["Road"] = relationship(back_populates="traffic_history")

class TrafficSignal(Base):
    __tablename__ = "traffic_signals"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    junction_name: Mapped[str] = mapped_column(String(150), nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="Green")  # Red, Yellow, Green
    cycle_time: Mapped[int] = mapped_column(Integer, default=60)  # in seconds
    last_updated: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

class Junction(Base):
    __tablename__ = "junctions"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    connection_roads: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)  # List of road names/ids connected

class Weather(Base):
    __tablename__ = "weather"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    temperature: Mapped[float] = mapped_column(Float, nullable=False)
    humidity: Mapped[float] = mapped_column(Float, nullable=False)
    wind_speed: Mapped[float] = mapped_column(Float, nullable=False)
    visibility: Mapped[float] = mapped_column(Float, nullable=False)
    rain_chance: Mapped[float] = mapped_column(Float, nullable=False)
    condition: Mapped[str] = mapped_column(String(50), nullable=False)  # Sunny, Rainy, Cloudy, etc.
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

class Alert(Base):
    __tablename__ = "alerts"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    road_id: Mapped[Optional[int]] = mapped_column(ForeignKey("roads.id"), nullable=True)
    alert_type: Mapped[AlertType] = mapped_column(SQLEnum(AlertType), nullable=False)
    message: Mapped[str] = mapped_column(String(255), nullable=False)
    severity: Mapped[SeverityLevel] = mapped_column(SQLEnum(SeverityLevel), default=SeverityLevel.MEDIUM, nullable=False)
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="active")  # active, resolved

    # Relationships
    road: Mapped[Optional["Road"]] = relationship(back_populates="alerts")
