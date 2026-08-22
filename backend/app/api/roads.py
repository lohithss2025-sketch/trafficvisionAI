from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database.database import get_db
from app.core.permissions import get_current_user
from app.models.user import User
from app.models.road import Road
from app.schemas.road_schema import RoadSchema, RoadDetailSchema

router = APIRouter(prefix="/roads", tags=["Roads"])

@router.get("", response_model=List[RoadSchema])
def get_roads(
    search: Optional[str] = Query(None, description="Search roads by name"),
    road_type: Optional[str] = Query(None, description="Filter by road type"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Retrieve list of all monitored roads, with search and type filters."""
    query = db.query(Road)
    if search:
        query = query.filter(Road.name.ilike(f"%{search}%"))
    if road_type:
        query = query.filter(Road.road_type == road_type)
    
    return query.all()

@router.get("/{id}", response_model=RoadDetailSchema)
def get_road_by_id(
    id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Retrieve details for a single road, including alerts and traffic data."""
    road = db.query(Road).filter(Road.id == id).first()
    if not road:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Road with id {id} not found"
        )
    return road
