from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
import logging

from app.models.complaint import Complaint
from app.models.sla import SLARule

logger = logging.getLogger("sla_service")

DEFAULT_SLA_HOURS = {
    "Critical": 4,
    "High": 12,
    "Medium": 24,
    "Low": 72
}

def calculate_sla_deadline(priority: str, db: Session = None) -> datetime:
    hours = DEFAULT_SLA_HOURS.get(priority, 24)
    if db:
        rule = db.query(SLARule).filter(SLARule.priority == priority).first()
        if rule:
            hours = rule.max_resolution_hours
            
    return datetime.now(timezone.utc) + timedelta(hours=hours)

def evaluate_complaint_sla(complaint: Complaint) -> str:
    if complaint.status in ["Resolved", "Closed"]:
        return complaint.sla_status or "Within SLA"
        
    if not complaint.sla_deadline:
        return "Within SLA"

    now = datetime.now(timezone.utc)
    deadline = complaint.sla_deadline.replace(tzinfo=timezone.utc) if complaint.sla_deadline.tzinfo is None else complaint.sla_deadline

    if now > deadline:
        return "Breached"
    elif now > (deadline - timedelta(hours=4)):
        return "At Risk"
    else:
        return "Within SLA"

def update_all_complaint_slas(db: Session):
    open_complaints = db.query(Complaint).filter(Complaint.status.in_(["Open", "In Progress", "Escalated"])).all()
    updated_count = 0
    for complaint in open_complaints:
        new_sla_status = evaluate_complaint_sla(complaint)
        if complaint.sla_status != new_sla_status:
            complaint.sla_status = new_sla_status
            if new_sla_status == "Breached" and complaint.status != "Escalated":
                complaint.status = "Escalated"
            updated_count += 1
    if updated_count > 0:
        db.commit()
    return updated_count
