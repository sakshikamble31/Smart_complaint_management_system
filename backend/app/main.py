from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os
import asyncio

from app.core.config import settings
from app.core.database import engine, Base
import app.models  # load all models

from app.api import auth, users, departments, complaints, ai, knowledge, sla, analytics, audit, notifications

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url=f"{settings.API_V1_STR}/docs",
    redoc_url=f"{settings.API_V1_STR}/redoc"
)

# CORS
origins = ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount Uploads directory
if os.path.exists(settings.UPLOAD_DIR):
    app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# Routers
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(users.router, prefix=settings.API_V1_STR)
app.include_router(departments.router, prefix=settings.API_V1_STR)
app.include_router(departments.cat_router, prefix=settings.API_V1_STR)
app.include_router(complaints.router, prefix=settings.API_V1_STR)
app.include_router(ai.router, prefix=settings.API_V1_STR)
app.include_router(knowledge.router, prefix=settings.API_V1_STR)
app.include_router(knowledge.rag_router, prefix=settings.API_V1_STR)
app.include_router(sla.router, prefix=settings.API_V1_STR)
app.include_router(analytics.router, prefix=settings.API_V1_STR)
app.include_router(audit.router, prefix=settings.API_V1_STR)
app.include_router(notifications.router, prefix=settings.API_V1_STR)
app.include_router(notifications.ws_router)

@app.get("/")
def root():
    return {
        "message": "Smart AI Complaint Management API is operational.",
        "docs": f"{settings.API_V1_STR}/docs",
        "version": "1.0.0"
    }

# Background SLA Check Task
@app.on_event("startup")
async def startup_event():
    async def periodic_sla_check():
        from app.core.database import SessionLocal
        from app.services.sla_service import update_all_complaint_slas
        while True:
            try:
                db = SessionLocal()
                update_all_complaint_slas(db)
                db.close()
            except Exception:
                pass
            await asyncio.sleep(300) # Every 5 minutes

    asyncio.create_task(periodic_sla_check())
