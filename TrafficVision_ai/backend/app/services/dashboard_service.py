from datetime import datetime
from sqlalchemy.orm import Session
from app.models.user import User

def get_dashboard_data(db: Session) -> dict:
    """Retrieve statistics and system metrics for the dashboard."""
    total_users = db.query(User).count()
    active_users = db.query(User).filter(User.is_active == True).count()
    
    return {
        "total_users": total_users,
        "active_users": active_users,
        "traffic_status": "Normal",
        "system_status": "Running",
        "server_time": datetime.now().isoformat()
    }
