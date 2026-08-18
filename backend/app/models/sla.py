from sqlalchemy import Column, Integer, String, DateTime
from datetime import datetime, timezone

from app.core.database import Base

class SLARule(Base):
    __tablename__ = "sla_rules"

    id = Column(Integer, primary_key=True, index=True)
    priority = Column(String, unique=True, nullable=False)  # Critical, High, Medium, Low
    max_resolution_hours = Column(Integer, nullable=False)   # e.g., 4, 12, 24, 72
    escalation_warning_hours = Column(Integer, nullable=False) # e.g., 2, 8, 18, 48
    description = Column(String, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
