from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional

from app.core.database import get_db
from app.core.security import get_current_user, require_admin, get_password_hash
from app.models.user import User
from app.models.department import Department
from app.schemas.user import UserOut, UserCreate, UserUpdate
from app.services.audit_service import log_action

router = APIRouter(prefix="/users", tags=["Users Admin"])

@router.get("", response_model=List[UserOut])
def list_users(
    role: Optional[str] = None,
    department_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(User)
    if role:
        query = query.filter(User.role == role)
    if department_id:
        query = query.filter(User.department_id == department_id)
        
    users = query.order_by(User.id.asc()).all()
    
    result = []
    for u in users:
        u_dict = UserOut.model_validate(u)
        u_dict.department_name = u.department.name if u.department else None
        result.append(u_dict)
    return result

@router.post("", response_model=UserOut, dependencies=[Depends(require_admin)])
def create_user(req: UserCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    existing = db.query(User).filter(User.email == req.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(
        name=req.name,
        email=req.email,
        hashed_password=get_password_hash(req.password),
        role=req.role,
        department_id=req.department_id,
        is_active=req.is_active
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    log_action(db, current_user, "CREATE_USER", "User", str(user.id), f"Admin created user {user.email}")
    u_dict = UserOut.model_validate(user)
    u_dict.department_name = user.department.name if user.department else None
    return u_dict

@router.put("/{user_id}", response_model=UserOut, dependencies=[Depends(require_admin)])
def update_user(user_id: int, req: UserUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if req.name is not None: user.name = req.name
    if req.email is not None: user.email = req.email
    if req.role is not None: user.role = req.role
    if req.department_id is not None: user.department_id = req.department_id
    if req.is_active is not None: user.is_active = req.is_active
    if req.password: user.hashed_password = get_password_hash(req.password)

    db.commit()
    db.refresh(user)
    log_action(db, current_user, "UPDATE_USER", "User", str(user.id), f"Admin updated user {user.email}")
    
    u_dict = UserOut.model_validate(user)
    u_dict.department_name = user.department.name if user.department else None
    return u_dict

@router.delete("/{user_id}", dependencies=[Depends(require_admin)])
def delete_user(user_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    db.delete(user)
    db.commit()
    log_action(db, current_user, "DELETE_USER", "User", str(user_id), f"Admin deleted user {user.email}")
    return {"message": "User deleted successfully"}
