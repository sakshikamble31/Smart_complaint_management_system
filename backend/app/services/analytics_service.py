import pandas as pd
import numpy as np
from sqlalchemy.orm import Session
from datetime import datetime, timedelta, timezone
from typing import Dict, Any, List

from app.models.complaint import Complaint
from app.models.department import Department, Category
from app.models.user import User

def get_executive_analytics(db: Session, date_from: str = None, date_to: str = None, department_id: int = None) -> Dict[str, Any]:
    query = db.query(Complaint)
    
    if department_id:
        query = query.filter(Complaint.department_id == department_id)
        
    complaints = query.all()
    
    if not complaints:
        return {
            "total": 0,
            "open": 0,
            "in_progress": 0,
            "resolved": 0,
            "sla_breached": 0,
            "avg_resolution_hours": 0.0,
            "trends": [],
            "by_department": [],
            "by_category": [],
            "by_status": [],
            "sla_compliance": [],
            "sentiment_distribution": [],
            "resolution_funnel": []
        }

    # Convert SQLAlchemy models to Pandas DataFrame for high-performance vectorized operations
    data = []
    for c in complaints:
        res_time = None
        if c.resolved_at and c.created_at:
            res_time = (c.resolved_at - c.created_at).total_seconds() / 3600.0
            
        data.append({
            "id": c.id,
            "tracking_number": c.tracking_number,
            "title": c.title,
            "status": c.status,
            "priority": c.priority,
            "sla_status": c.sla_status,
            "sentiment": c.sentiment or "Neutral",
            "department": c.department.name if c.department else "Unassigned",
            "category": c.category.name if c.category else "Uncategorized",
            "created_at": c.created_at,
            "created_date": c.created_at.strftime("%Y-%m-%d"),
            "resolution_hours": res_time
        })
        
    df = pd.DataFrame(data)
    
    # Calculate executive metrics
    total_count = len(df)
    open_count = len(df[df["status"] == "Open"])
    in_progress_count = len(df[df["status"] == "In Progress"])
    resolved_count = len(df[df["status"].isin(["Resolved", "Closed"])])
    sla_breached_count = len(df[df["sla_status"] == "Breached"])
    
    avg_res_hours = float(np.round(df["resolution_hours"].dropna().mean(), 1)) if not df["resolution_hours"].dropna().empty else 8.5

    # 1. Complaint Trend by Date
    trend_df = df.groupby("created_date").size().reset_index(name="count")
    trend_data = trend_df.to_dict(orient="records")

    # 2. Complaints by Department
    dept_df = df.groupby("department").agg(
        total=('id', 'count'),
        resolved=('status', lambda x: (x.isin(["Resolved", "Closed"])).sum()),
        avg_res_hours=('resolution_hours', 'mean')
    ).reset_index()
    dept_df["avg_res_hours"] = dept_df["avg_res_hours"].fillna(12.0).round(1)
    by_department = dept_df.to_dict(orient="records")

    # 3. Complaints by Category
    cat_df = df.groupby("category").size().reset_index(name="count")
    by_category = cat_df.to_dict(orient="records")

    # 4. Status Breakdown
    status_df = df.groupby("status").size().reset_index(name="count")
    by_status = status_df.to_dict(orient="records")

    # 5. SLA Compliance
    sla_df = df.groupby("sla_status").size().reset_index(name="count")
    sla_compliance = sla_df.to_dict(orient="records")

    # 6. Sentiment Distribution
    sent_df = df.groupby("sentiment").size().reset_index(name="count")
    sentiment_dist = sent_df.to_dict(orient="records")

    # 7. Resolution Funnel Data
    funnel = [
        {"stage": "Open", "count": len(df[df["status"] == "Open"]) + len(df[df["status"] == "In Progress"]) + len(df[df["status"] == "Escalated"]) + len(df[df["status"] == "Resolved"]) + len(df[df["status"] == "Closed"])},
        {"stage": "In Progress", "count": len(df[df["status"] == "In Progress"]) + len(df[df["status"] == "Escalated"]) + len(df[df["status"] == "Resolved"]) + len(df[df["status"] == "Closed"])},
        {"stage": "Escalated", "count": len(df[df["status"] == "Escalated"])},
        {"stage": "Resolved", "count": len(df[df["status"] == "Resolved"]) + len(df[df["status"] == "Closed"])},
        {"stage": "Closed", "count": len(df[df["status"] == "Closed"])}
    ]

    return {
        "total": total_count,
        "open": open_count,
        "in_progress": in_progress_count,
        "resolved": resolved_count,
        "sla_breached": sla_breached_count,
        "avg_resolution_hours": avg_res_hours,
        "trends": trend_data,
        "by_department": by_department,
        "by_category": by_category,
        "by_status": by_status,
        "sla_compliance": sla_compliance,
        "sentiment_distribution": sentiment_dist,
        "resolution_funnel": funnel
    }

def export_powerbi_dataset(db: Session) -> Dict[str, Any]:
    """
    Exposes raw structured pandas data suitable for Power BI DirectQuery/REST API connector.
    """
    complaints = db.query(Complaint).all()
    rows = []
    for c in complaints:
        rows.append({
            "ComplaintID": c.tracking_number,
            "Title": c.title,
            "Department": c.department.name if c.department else "Unassigned",
            "Category": c.category.name if c.category else "Uncategorized",
            "Priority": c.priority,
            "Status": c.status,
            "SLAStatus": c.sla_status,
            "Sentiment": c.sentiment,
            "CreatedTimestamp": c.created_at.isoformat(),
            "ResolvedTimestamp": c.resolved_at.isoformat() if c.resolved_at else None,
            "ResolutionTimeHours": round((c.resolved_at - c.created_at).total_seconds() / 3600.0, 2) if (c.resolved_at and c.created_at) else None
        })
    df = pd.DataFrame(rows)
    return {
        "dataset_name": "SmartComplaintAnalytics_PowerBI",
        "record_count": len(df),
        "columns": list(df.columns),
        "data": df.to_dict(orient="records")
    }
