from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from pydantic import BaseModel

from app.core.database import get_db
from app.core.security import get_current_user, require_admin
from app.models.sla import SLARule
from app.models.complaint import Complaint
from app.models.user import User
from app.services.sla_service import update_all_complaint_slas, evaluate_complaint_sla
from app.services.audit_service import log_action

router = APIRouter(prefix="/sla", tags=["SLA Rules"])

class SLARuleOut(BaseModel):
    id: int
    priority: str
    max_resolution_hours: int
    escalation_warning_hours: int
    description: str

    class Config:
        from_attributes = True

class SLARuleUpdate(BaseModel):
    max_resolution_hours: int
    escalation_warning_hours: int
    description: str

@router.get("", response_model=List[SLARuleOut])
def list_sla_rules(db: Session = Depends(get_db)):
    rules = db.query(SLARule).order_by(SLARule.id.asc()).all()
    if not rules:
        # Seed default rules if not initialized
        defaults = [
            SLARule(priority="Critical", max_resolution_hours=4, escalation_warning_hours=2, description="Immediate response within 4 hours"),
            SLARule(priority="High", max_resolution_hours=12, escalation_warning_hours=6, description="High priority response within 12 hours"),
            SLARule(priority="Medium", max_resolution_hours=24, escalation_warning_hours=12, description="Standard SLA within 24 hours"),
            SLARule(priority="Low", max_resolution_hours=72, escalation_warning_hours=48, description="Low priority SLA within 72 hours"),
        ]
        db.add_all(defaults)
        db.commit()
        rules = db.query(SLARule).order_by(SLARule.id.asc()).all()
    return rules

@router.put("/{rule_id}", response_model=SLARuleOut, dependencies=[Depends(require_admin)])
def update_sla_rule(rule_id: int, req: SLARuleUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    rule = db.query(SLARule).filter(SLARule.id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="SLA Rule not found")

    rule.max_resolution_hours = req.max_resolution_hours
    rule.escalation_warning_hours = req.escalation_warning_hours
    rule.description = req.description

    db.commit()
    db.refresh(rule)
    log_action(db, current_user, "UPDATE_SLA_RULE", "SLARule", str(rule.id), f"Updated {rule.priority} SLA hours to {req.max_resolution_hours}h")
    return rule

@router.post("/reevaluate")
def trigger_sla_reevaluation(db: Session = Depends(get_db)):
    count = update_all_complaint_slas(db)
    return {"updated_complaints_count": count, "message": "SLA status re-evaluation completed successfully."}
