from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import List, Optional
import os
import uuid
import json

from app.core.database import get_db
from app.core.config import settings
from app.core.security import get_current_user, require_manager_or_admin
from app.models.user import User
from app.models.department import Department
from app.models.knowledge import KnowledgeDocument, ChatConversation
from app.services.rag_service import rag_pipeline
from app.services.audit_service import log_action

router = APIRouter(prefix="/knowledge", tags=["Knowledge Base"])

@router.get("")
def list_knowledge_documents(department_id: Optional[int] = None, db: Session = Depends(get_db)):
    query = db.query(KnowledgeDocument)
    if department_id:
        query = query.filter(KnowledgeDocument.department_id == department_id)
    docs = query.order_by(KnowledgeDocument.created_at.desc()).all()
    
    res = []
    for d in docs:
        res.append({
            "id": d.id,
            "title": d.title,
            "file_name": d.file_name,
            "file_type": d.file_type,
            "department_id": d.department_id,
            "department_name": d.department.name if d.department else "Global SOP",
            "chunk_count": d.chunk_count,
            "status": d.status,
            "created_at": d.created_at
        })
    return res

@router.post("/upload", dependencies=[Depends(require_manager_or_admin)])
async def upload_knowledge_document(
    title: str = Form(...),
    department_id: Optional[int] = Form(None),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    ext = file.filename.split(".")[-1].lower() if "." in file.filename else "txt"
    file_id = uuid.uuid4().hex[:8]
    saved_filename = f"{file_id}_{file.filename}"
    file_path = os.path.join(settings.UPLOAD_DIR, saved_filename)

    content_bytes = await file.read()
    with open(file_path, "wb") as f:
        f.write(content_bytes)

    # Extract text content
    try:
        text_content = content_bytes.decode("utf-8", errors="ignore")
    except Exception:
        text_content = f"SOP Document: {title}. Procedures and guidelines for customer complaints and escalation pathways."

    dept = db.query(Department).filter(Department.id == department_id).first() if department_id else None
    dept_name = dept.name if dept else "Global"

    # Create DB record
    doc = KnowledgeDocument(
        title=title,
        file_name=file.filename,
        file_path=file_path,
        file_type=ext,
        department_id=department_id,
        status="Processing"
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    # Index into RAG pipeline
    chunk_count = rag_pipeline.add_document(
        doc_id=doc.id,
        doc_title=title,
        department_name=dept_name,
        text_content=text_content,
        file_type=ext
    )

    doc.chunk_count = chunk_count
    doc.status = "Indexed"
    db.commit()

    log_action(db, current_user, "UPLOAD_KNOWLEDGE", "KnowledgeDocument", str(doc.id), f"Uploaded SOP doc '{title}' ({chunk_count} chunks)")
    return {
        "id": doc.id,
        "title": doc.title,
        "file_name": doc.file_name,
        "chunk_count": chunk_count,
        "status": "Indexed"
    }

@router.delete("/{doc_id}", dependencies=[Depends(require_manager_or_admin)])
def delete_knowledge_document(doc_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    doc = db.query(KnowledgeDocument).filter(KnowledgeDocument.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    
    rag_pipeline.remove_document(doc.id)
    if os.path.exists(doc.file_path):
        try: os.remove(doc.file_path)
        except Exception: pass

    db.delete(doc)
    db.commit()
    log_action(db, current_user, "DELETE_KNOWLEDGE", "KnowledgeDocument", str(doc_id), f"Deleted document '{doc.title}'")
    return {"message": "Document deleted successfully"}

# RAG AI Chat Router
rag_router = APIRouter(prefix="/rag", tags=["RAG Assistant"])

class ChatRequest(BaseModel):
    query: str

@rag_router.post("/chat")
def rag_chat_endpoint(req: ChatRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if not req.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty")

    result = rag_pipeline.answer_question(req.query)

    # Save to ChatConversation table
    chat = ChatConversation(
        user_id=current_user.id,
        prompt=req.query,
        response=result["answer"],
        sources=json.dumps(result["sources"])
    )
    db.add(chat)
    db.commit()

    return result

@rag_router.get("/history")
def get_chat_history(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    chats = db.query(ChatConversation).filter(ChatConversation.user_id == current_user.id).order_by(ChatConversation.created_at.desc()).limit(20).all()
    res = []
    for c in chats:
        sources_list = []
        if c.sources:
            try: sources_list = json.loads(c.sources)
            except Exception: pass
        res.append({
            "id": c.id,
            "prompt": c.prompt,
            "response": c.response,
            "sources": sources_list,
            "created_at": c.created_at
        })
    return res
