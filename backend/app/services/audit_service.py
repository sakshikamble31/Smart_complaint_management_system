from sqlalchemy.orm import Session
from app.models.audit import AuditLog
from app.models.user import User

def log_action(db: Session, user: User, action: str, entity_type: str, entity_id: str = None, details: str = None, ip_address: str = "127.0.0.1"):
    try:
        log_entry = AuditLog(
            user_id=user.id if user else None,
            user_name=user.name if user else "System",
            user_email=user.email if user else "system@local",
            action=action,
            entity_type=entity_type,
            entity_id=str(entity_id) if entity_id else None,
            details=details,
            ip_address=ip_address
        )
        db.add(log_entry)
        db.commit()
        return log_entry
    except Exception as e:
        db.rollback()
        return None
