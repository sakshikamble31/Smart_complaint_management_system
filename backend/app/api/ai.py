from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import Optional

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.complaint import Complaint
from app.services.ai_service import analyze_complaint_ai, generate_suggested_response_ai

router = APIRouter(prefix="/ai", tags=["AI Intelligence"])

class AnalyzeRequest(BaseModel):
    title: str
    description: str

class GenerateResponseRequest(BaseModel):
    complaint_id: int
    agent_notes: Optional[str] = ""

@router.post("/analyze")
def analyze_complaint_endpoint(req: AnalyzeRequest):
    return analyze_complaint_ai(req.title, req.description)

@router.post("/suggest-response")
def suggest_response_endpoint(req: GenerateResponseRequest, db: Session = Depends(get_db)):
    c = db.query(Complaint).filter(Complaint.id == req.complaint_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Complaint not found")

    response_draft = generate_suggested_response_ai(c.title, c.description, req.agent_notes)
    return {
        "complaint_id": c.id,
        "suggested_response": response_draft
    }
