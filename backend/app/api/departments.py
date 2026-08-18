from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.core.security import get_current_user, require_admin
from app.models.department import Department, Category
from app.models.user import User
from app.schemas.department import DepartmentOut, DepartmentCreate, CategoryOut, CategoryCreate
from app.services.audit_service import log_action

router = APIRouter(prefix="/departments", tags=["Departments"])

@router.get("", response_model=List[DepartmentOut])
def list_departments(db: Session = Depends(get_db)):
    depts = db.query(Department).all()
    res = []
    for d in depts:
        d_out = DepartmentOut.model_validate(d)
        if d.manager_id:
            m = db.query(User).filter(User.id == d.manager_id).first()
            d_out.manager_name = m.name if m else None
        res.append(d_out)
    return res

@router.post("", response_model=DepartmentOut, dependencies=[Depends(require_admin)])
def create_department(req: DepartmentCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    existing = db.query(Department).filter(Department.code == req.code).first()
    if existing:
        raise HTTPException(status_code=400, detail="Department code already exists")

    dept = Department(
        name=req.name,
        code=req.code.upper(),
        description=req.description,
        manager_id=req.manager_id
    )
    db.add(dept)
    db.commit()
    db.refresh(dept)
    log_action(db, current_user, "CREATE_DEPARTMENT", "Department", str(dept.id), f"Created department {dept.name}")
    return DepartmentOut.model_validate(dept)

# Category Endpoints
cat_router = APIRouter(prefix="/categories", tags=["Categories"])

@cat_router.get("", response_model=List[CategoryOut])
def list_categories(department_id: int = None, db: Session = Depends(get_db)):
    query = db.query(Category)
    if department_id:
        query = query.filter(Category.department_id == department_id)
    return query.all()

@cat_router.post("", response_model=CategoryOut, dependencies=[Depends(require_admin)])
def create_category(req: CategoryCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    cat = Category(
        name=req.name,
        description=req.description,
        department_id=req.department_id,
        default_sla_hours=req.default_sla_hours
    )
    db.add(cat)
    db.commit()
    db.refresh(cat)
    log_action(db, current_user, "CREATE_CATEGORY", "Category", str(cat.id), f"Created category {cat.name}")
    return cat
