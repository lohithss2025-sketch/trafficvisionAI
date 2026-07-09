from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.core.permissions import get_current_user
from app.services.dashboard_service import get_dashboard_data
from app.models.user import User

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@router.get("", status_code=status.HTTP_200_OK)
def get_dashboard_metrics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Retrieve system, user, and traffic status statistics."""
    data = get_dashboard_data(db)
    return {
        "success": True,
        "message": "Dashboard data retrieved",
        "data": data
    }
