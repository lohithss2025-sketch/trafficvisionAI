import enum
from datetime import datetime
from typing import Optional
from sqlalchemy import String, Integer, Float, Boolean, DateTime, Enum as SQLEnum, ForeignKey, JSON, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.database.database import Base

class M3AlertSeverity(str, enum.Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"

class M3NotificationCategory(str, enum.Enum):
    CRITICAL = "critical"
    WARNING = "warning"
    INFORMATION = "information"

class TrafficAlert(Base):
    __tablename__ = "traffic_alerts"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    road_id: Mapped[Optional[int]] = mapped_column(ForeignKey("roads.id", ondelete="CASCADE"), nullable=True)
    alert_type: Mapped[str] = mapped_column(String(50), nullable=False) # accident, construction, closure, flood, weather, hazard, etc.
    message: Mapped[str] = mapped_column(String(512), nullable=False)
    severity: Mapped[M3AlertSeverity] = mapped_column(SQLEnum(M3AlertSeverity), default=M3AlertSeverity.MEDIUM, nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    delay_seconds: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="active", nullable=False) # active, resolved
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    road = relationship("Road", backref="traffic_alerts_list")

class TrafficNotification(Base):
    __tablename__ = "traffic_notifications"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    user_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=True)
    title: Mapped[str] = mapped_column(String(150), nullable=False)
    message: Mapped[str] = mapped_column(String(512), nullable=False)
    category: Mapped[M3NotificationCategory] = mapped_column(SQLEnum(M3NotificationCategory), default=M3NotificationCategory.INFORMATION, nullable=False)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    user = relationship("User", backref="notifications")

class TrafficReport(Base):
    __tablename__ = "traffic_reports"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    report_type: Mapped[str] = mapped_column(String(20), nullable=False) # daily, weekly, monthly
    generated_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    data: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True) # Full structured reports JSON
    pdf_path: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)
    csv_path: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)

class TrafficPredictionM3(Base):
    __tablename__ = "traffic_predictions"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    road_id: Mapped[int] = mapped_column(ForeignKey("roads.id", ondelete="CASCADE"), nullable=False)
    target_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    predicted_speed: Mapped[float] = mapped_column(Float, nullable=False)
    predicted_congestion: Mapped[str] = mapped_column(String(20), nullable=False) # green, yellow, orange, red, maroon
    predicted_density: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    travel_time: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    confidence_score: Mapped[float] = mapped_column(Float, default=0.9, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    road = relationship("Road", backref="m3_predictions")

class TrafficAIRecommendation(Base):
    __tablename__ = "traffic_ai_recommendations"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    road_id: Mapped[int] = mapped_column(ForeignKey("roads.id", ondelete="CASCADE"), nullable=False)
    avoid_road: Mapped[str] = mapped_column(String(150), nullable=False)
    recommended_route: Mapped[str] = mapped_column(String(255), nullable=False) # e.g. NICE Road
    expected_congestion: Mapped[str] = mapped_column(String(50), nullable=False)
    travel_time: Mapped[float] = mapped_column(Float, nullable=False) # minutes
    recommended_departure_time: Mapped[str] = mapped_column(String(100), nullable=False)
    confidence_score: Mapped[float] = mapped_column(Float, default=0.9, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    road = relationship("Road", backref="m3_ai_recommendations")
