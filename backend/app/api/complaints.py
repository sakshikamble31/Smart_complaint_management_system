from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
import os
import uuid
from datetime import datetime, timezone

from app.core.database import get_db
from app.core.config import settings
from app.core.security import get_current_user
from app.models.user import User
from app.models.department import Department, Category
from app.models.complaint import Complaint, StatusHistory, Comment, Attachment
from app.schemas.complaint import ComplaintCreate, ComplaintOut, ComplaintUpdate, CommentCreate, CommentOut
from app.services.ai_service import analyze_complaint_ai
from app.services.sla_service import calculate_sla_deadline, evaluate_complaint_sla
from app.services.similar_complaint_service import find_similar_complaints
from app.services.notification_service import ws_manager, create_db_notification
from app.services.audit_service import log_action

router = APIRouter(prefix="/complaints", tags=["Complaints"])

def _format_complaint_out(c: Complaint, db: Session) -> ComplaintOut:
    c_out = ComplaintOut.model_validate(c)
    c_out.creator_name = c.creator.name if c.creator else "Anonymous"
    c_out.creator_email = c.creator.email if c.creator else None
    c_out.department_name = c.department.name if c.department else None
    c_out.category_name = c.category.name if c.category else None
    c_out.assigned_agent_name = c.assigned_agent.name if c.assigned_agent else None
    c_out.sla_status = evaluate_complaint_sla(c)
    
    # Format comments
    formatted_comments = []
    for com in c.comments:
        com_out = CommentOut.model_validate(com)
        com_out.user_name = com.user.name if com.user else "System"
        com_out.user_role = com.user.role if com.user else "System"
        formatted_comments.append(com_out)
    c_out.comments = formatted_comments
    
    return c_out

@router.post("", response_model=ComplaintOut)

async def create_complaint(
    req: ComplaintCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # 1. Run AI analysis (Gemini API or Heuristic fallback)
    ai_result = analyze_complaint_ai(req.title, req.description)
    
    # 2. Determine department and category
    dept_id = req.department_id
    cat_id = req.category_id
    
    if not dept_id:
        dept = db.query(Department).filter(Department.name.ilike(f"%{ai_result['category']}%")).first()
        if not dept:
            dept = db.query(Department).first()
        dept_id = dept.id if dept else None

    if not cat_id and dept_id:
        cat = db.query(Category).filter(Category.department_id == dept_id).first()
        cat_id = cat.id if cat else None

    priority = req.priority or ai_result.get("priority", "Medium")
    tracking_num = f"CMP-{uuid.uuid4().hex[:6].upper()}"
    sla_deadline = calculate_sla_deadline(priority, db)

    # 3. Create Complaint in DB
    complaint = Complaint(
        tracking_number=tracking_num,
        title=req.title,
        description=req.description,
        user_id=current_user.id,
        department_id=dept_id,
        category_id=cat_id,
        priority=priority,
        status="Open",
        sla_status="Within SLA",
        location=req.location,
        contact_info=req.contact_info,
        sentiment=ai_result.get("sentiment", "Neutral"),
        summary=ai_result.get("summary"),
        recommended_action=ai_result.get("recommended_action"),
        root_cause=ai_result.get("root_cause"),
        ai_confidence=ai_result.get("confidence", 0.95),
        sla_deadline=sla_deadline
    )
    db.add(complaint)
    db.commit()
    db.refresh(complaint)

    # 4. Create initial Status History
    status_entry = StatusHistory(
        complaint_id=complaint.id,
        old_status=None,
        new_status="Open",
        changed_by_user_id=current_user.id,
        notes="Complaint submitted and automatically triaged by AI Intelligence."
    )
    db.add(status_entry)
    db.commit()

    # 5. Send Real-time WebSocket Notification & Save DB Notification
    create_db_notification(
        db=db,
        user_id=current_user.id,
        title="Complaint Received",
        message=f"Your complaint #{tracking_num} has been created and assigned to {ai_result['department']}.",
        link=f"/complaints/{complaint.id}",
        type_="success"
    )
    await ws_manager.broadcast({
        "type": "NEW_COMPLAINT",
        "complaint_id": complaint.id,
        "tracking_number": tracking_num,
        "title": complaint.title,
        "priority": complaint.priority,
        "department": ai_result['department']
    })

    log_action(db, current_user, "CREATE_COMPLAINT", "Complaint", str(complaint.id), f"Created complaint #{tracking_num}")
    return _format_complaint_out(complaint, db)

@router.get("", response_model=List[ComplaintOut])
def list_complaints(
    status: Optional[str] = None,
    priority: Optional[str] = None,
    department_id: Optional[int] = None,
    category_id: Optional[int] = None,
    sla_status: Optional[str] = None,
    search: Optional[str] = None,
    my_complaints_only: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Complaint)

    # Role access check
    if current_user.role == "Customer" or my_complaints_only:
        query = query.filter(Complaint.user_id == current_user.id)
    elif current_user.role == "DepartmentManager" and current_user.department_id:
        query = query.filter(Complaint.department_id == current_user.department_id)
    elif current_user.role == "SupportAgent" and current_user.department_id:
        query = query.filter(Complaint.department_id == current_user.department_id)

    # Filters
    if status:
        query = query.filter(Complaint.status == status)
    if priority:
        query = query.filter(Complaint.priority == priority)
    if department_id:
        query = query.filter(Complaint.department_id == department_id)
    if category_id:
        query = query.filter(Complaint.category_id == category_id)
    if sla_status:
        query = query.filter(Complaint.sla_status == sla_status)
    if search:
        query = query.filter((Complaint.title.ilike(f"%{search}%")) | (Complaint.tracking_number.ilike(f"%{search}%")) | (Complaint.description.ilike(f"%{search}%")))

    complaints = query.order_by(Complaint.created_at.desc()).all()
    return [_format_complaint_out(c, db) for c in complaints]

@router.get("/{complaint_id}", response_model=ComplaintOut)
def get_complaint(complaint_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    c = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Complaint not found")
    return _format_complaint_out(c, db)

@router.put("/{complaint_id}", response_model=ComplaintOut)

async def update_complaint(
    complaint_id: int,
    req: ComplaintUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    c = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Complaint not found")

    old_status = c.status
    if req.title: c.title = req.title
    if req.description: c.description = req.description
    if req.department_id is not None: c.department_id = req.department_id
    if req.category_id is not None: c.category_id = req.category_id
    if req.assigned_agent_id is not None: c.assigned_agent_id = req.assigned_agent_id
    if req.priority: 
        c.priority = req.priority
        c.sla_deadline = calculate_sla_deadline(req.priority, db)
    
    if req.status and req.status != old_status:
        c.status = req.status
        if req.status in ["Resolved", "Closed"]:
            c.resolved_at = datetime.now(timezone.utc)
            
        history = StatusHistory(
            complaint_id=c.id,
            old_status=old_status,
            new_status=req.status,
            changed_by_user_id=current_user.id,
            notes=req.notes or f"Status changed from {old_status} to {req.status}"
        )
        db.add(history)
        
        # Notify owner
        create_db_notification(
            db=db,
            user_id=c.user_id,
            title="Complaint Status Updated",
            message=f"Complaint #{c.tracking_number} status changed to '{req.status}'.",
            link=f"/complaints/{c.id}",
            type_="info"
        )
        await ws_manager.send_personal_message({
            "type": "STATUS_UPDATE",
            "complaint_id": c.id,
            "new_status": req.status
        }, c.user_id)

    db.commit()
    db.refresh(c)
    log_action(db, current_user, "UPDATE_COMPLAINT", "Complaint", str(c.id), f"Updated complaint #{c.tracking_number}")
    return _format_complaint_out(c, db)

@router.post("/{complaint_id}/comments", response_model=CommentOut)

async def add_comment(
    complaint_id: int,
    req: CommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    c = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Complaint not found")

    com = Comment(
        complaint_id=c.id,
        user_id=current_user.id,
        content=req.content,
        is_internal=req.is_internal
    )
    db.add(com)
    db.commit()
    db.refresh(com)

    # Notify
    target_user_id = c.user_id if current_user.id != c.user_id else (c.assigned_agent_id or c.user_id)
    create_db_notification(
        db=db,
        user_id=target_user_id,
        title="New Comment on Complaint",
        message=f"{current_user.name} commented on #{c.tracking_number}: {req.content[:60]}...",
        link=f"/complaints/{c.id}",
        type_="info"
    )
    await ws_manager.send_personal_message({
        "type": "NEW_COMMENT",
        "complaint_id": c.id,
        "author": current_user.name,
        "content": req.content
    }, target_user_id)

    return CommentOut(
        id=com.id,
        user_id=com.user_id,
        user_name=current_user.name,
        user_role=current_user.role,
        content=com.content,
        is_internal=com.is_internal,
        created_at=com.created_at
    )

@router.get("/{complaint_id}/similar")
def get_similar_complaints_endpoint(complaint_id: int, db: Session = Depends(get_db)):
    c = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Complaint not found")
    return find_similar_complaints(db, c.id, c.title, c.description)
