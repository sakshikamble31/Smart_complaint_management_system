from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import Optional
from fastapi.responses import JSONResponse, Response

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.services.analytics_service import get_executive_analytics, export_powerbi_dataset

router = APIRouter(prefix="/analytics", tags=["Analytics"])

@router.get("/dashboard")
def get_analytics_dashboard(
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    department_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Role isolation
    dept_filter = department_id
    if current_user.role in ["DepartmentManager", "SupportAgent"] and current_user.department_id:
        dept_filter = current_user.department_id

    data = get_executive_analytics(db, date_from, date_to, dept_filter)
    return data

@router.get("/powerbi/dataset")
def get_powerbi_dataset_json(db: Session = Depends(get_db)):
    """
    JSON API for Power BI REST API Integration / DirectQuery.
    """
    return export_powerbi_dataset(db)

@router.get("/powerbi/export-csv")
def export_powerbi_csv(db: Session = Depends(get_db)):
    """
    CSV export for Power BI Desktop ingestion.
    """
    dataset = export_powerbi_dataset(db)
    records = dataset["data"]
    
    if not records:
        return Response(content="No data", media_type="text/csv")
        
    import pandas as pd
    import io
    df = pd.DataFrame(records)
    stream = io.StringIO()
    df.to_csv(stream, index=False)
    
    return Response(
        content=stream.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=SmartComplaint_Analytics_Export.csv"}
    )
