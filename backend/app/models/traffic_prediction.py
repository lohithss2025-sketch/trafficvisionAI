import enum
from datetime import datetime
from typing import Optional, List
from sqlalchemy import String, Integer, Float, Boolean, DateTime, Enum as SQLEnum, ForeignKey, JSON, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.database.database import Base

class AIModelType(str, enum.Enum):
    XGBOOST = "xgboost"
    RANDOM_FOREST = "random_forest"
    LSTM = "lstm"

class CongestionLevel(str, enum.Enum):
    GREEN = "green"
    YELLOW = "yellow"
    ORANGE = "orange"
    RED = "red"
    PURPLE = "purple"  # Purple represents predicted heavy congestion

class TrafficLive(Base):
    __tablename__ = "traffic_live"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    road_id: Mapped[int] = mapped_column(ForeignKey("roads.id"), unique=True, nullable=False)
    current_speed: Mapped[float] = mapped_column(Float, default=40.0, nullable=False)
    average_speed: Mapped[float] = mapped_column(Float, default=40.0, nullable=False)
    free_flow_speed: Mapped[float] = mapped_column(Float, default=60.0, nullable=False)
    road_closure: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    traffic_delay: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)  # in seconds
    traffic_incidents: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)  # JSON representation of incident info
    travel_time: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)  # in minutes
    road_geometry: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)  # coordinates points
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationship
    road = relationship("Road", backref="live_traffic_data")

class TrafficPrediction(Base):
    __tablename__ = "traffic_prediction"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    road_id: Mapped[int] = mapped_column(ForeignKey("roads.id"), nullable=False)
    prediction_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    target_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    model_used: Mapped[AIModelType] = mapped_column(SQLEnum(AIModelType), nullable=False)
    predicted_speed: Mapped[float] = mapped_column(Float, nullable=False)
    predicted_congestion: Mapped[CongestionLevel] = mapped_column(SQLEnum(CongestionLevel), nullable=False)
    predicted_density: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    predicted_travel_time: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    predicted_vehicle_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    confidence_score: Mapped[float] = mapped_column(Float, default=0.9, nullable=False)

    # Relationship
    road = relationship("Road", backref="predictions")

class TrafficAILogs(Base):
    __tablename__ = "traffic_ai_logs"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    event_type: Mapped[str] = mapped_column(String(50), nullable=False)  # 'training', 'prediction', 'error', 'retuning'
    model_type: Mapped[Optional[AIModelType]] = mapped_column(SQLEnum(AIModelType), nullable=True)
    status: Mapped[str] = mapped_column(String(20), nullable=False)  # 'success', 'failure', 'retry'
    message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    accuracy_metric: Mapped[Optional[float]] = mapped_column(Float, nullable=True)  # MAE or Accuracy
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

class PredictionResults(Base):
    __tablename__ = "prediction_results"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    road_id: Mapped[int] = mapped_column(ForeignKey("roads.id"), unique=True, nullable=False)
    current_speed: Mapped[float] = mapped_column(Float, nullable=False)
    predicted_speed_30m: Mapped[float] = mapped_column(Float, nullable=False)
    predicted_speed_1h: Mapped[float] = mapped_column(Float, nullable=False)
    predicted_speed_2h: Mapped[float] = mapped_column(Float, nullable=False)
    current_congestion: Mapped[CongestionLevel] = mapped_column(SQLEnum(CongestionLevel), nullable=False)
    predicted_congestion_30m: Mapped[CongestionLevel] = mapped_column(SQLEnum(CongestionLevel), nullable=False)
    predicted_congestion_1h: Mapped[CongestionLevel] = mapped_column(SQLEnum(CongestionLevel), nullable=False)
    predicted_congestion_2h: Mapped[CongestionLevel] = mapped_column(SQLEnum(CongestionLevel), nullable=False)
    confidence_score: Mapped[float] = mapped_column(Float, default=0.9, nullable=False)
    suggested_alternate_route: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    estimated_time_saved: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)  # in minutes
    best_departure_time: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    ai_recommendation: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    last_updated: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationship
    road = relationship("Road", backref="prediction_result", uselist=False)

class RoadStatistics(Base):
    __tablename__ = "road_statistics"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    road_id: Mapped[int] = mapped_column(ForeignKey("roads.id"), unique=True, nullable=False)
    average_daily_speed: Mapped[float] = mapped_column(Float, default=40.0, nullable=False)
    peak_congestion_hour: Mapped[int] = mapped_column(Integer, default=18, nullable=False)
    congestion_frequency: Mapped[float] = mapped_column(Float, default=0.1, nullable=False)  # fraction of time road is in red/purple
    road_utilization_ratio: Mapped[float] = mapped_column(Float, default=0.3, nullable=False)  # average vehicle count / capacity
    prediction_accuracy: Mapped[float] = mapped_column(Float, default=0.95, nullable=False)
    last_updated: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationship
    road = relationship("Road", backref="statistics", uselist=False)
