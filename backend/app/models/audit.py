from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from datetime import datetime, timezone

from app.core.database import Base

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    user_name = Column(String, nullable=True)
    user_email = Column(String, nullable=True)
    action = Column(String, nullable=False) # e.g., CREATE_COMPLAINT, UPDATE_STATUS, ASSIGN_AGENT, UPLOAD_KNOWLEDGE
    entity_type = Column(String, nullable=False) # Complaint, User, Department, KnowledgeBase
    entity_id = Column(String, nullable=True)
    details = Column(Text, nullable=True)
    ip_address = Column(String, nullable=True)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc))
