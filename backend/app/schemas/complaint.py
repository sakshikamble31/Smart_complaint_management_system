from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class AttachmentOut(BaseModel):
    id: int
    file_name: str
    file_path: str
    file_type: Optional[str] = None
    file_size: Optional[int] = None
    uploaded_at: datetime

    class Config:
        from_attributes = True

class CommentCreate(BaseModel):
    content: str
    is_internal: bool = False

class CommentOut(BaseModel):
    id: int
    user_id: int
    user_name: Optional[str] = None
    user_role: Optional[str] = None
    content: str
    is_internal: bool
    created_at: datetime

    class Config:
        from_attributes = True

class StatusHistoryOut(BaseModel):
    id: int
    old_status: Optional[str] = None
    new_status: str
    changed_by_name: Optional[str] = None
    notes: Optional[str] = None
    timestamp: datetime

    class Config:
        from_attributes = True

class ComplaintCreate(BaseModel):
    title: str
    description: str
    department_id: Optional[int] = None
    category_id: Optional[int] = None
    priority: Optional[str] = None
    location: Optional[str] = None
    contact_info: Optional[str] = None

class ComplaintUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    department_id: Optional[int] = None
    category_id: Optional[int] = None
    assigned_agent_id: Optional[int] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    sla_status: Optional[str] = None
    notes: Optional[str] = None

class ComplaintOut(BaseModel):
    id: int
    tracking_number: str
    title: str
    description: str
    user_id: int
    creator_name: Optional[str] = None
    creator_email: Optional[str] = None
    department_id: Optional[int] = None
    department_name: Optional[str] = None
    category_id: Optional[int] = None
    category_name: Optional[str] = None
    assigned_agent_id: Optional[int] = None
    assigned_agent_name: Optional[str] = None
    priority: str
    status: str
    sla_status: str
    location: Optional[str] = None
    contact_info: Optional[str] = None
    sentiment: Optional[str] = None
    summary: Optional[str] = None
    recommended_action: Optional[str] = None
    root_cause: Optional[str] = None
    ai_confidence: Optional[float] = None
    sla_deadline: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    comments: List[CommentOut] = []
    attachments: List[AttachmentOut] = []
    status_history: List[StatusHistoryOut] = []

    class Config:
        from_attributes = True

class AIAnalysisResult(BaseModel):
    category: str
    category_id: Optional[int] = None
    department: str
    department_id: Optional[int] = None
    priority: str
    sentiment: str
    summary: str
    recommended_action: str
    root_cause: str
    confidence: float = 0.95
