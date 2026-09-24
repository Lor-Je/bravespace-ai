from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.core.config import settings
from app.database.connection import engine, Base
from app.database.seed_data import seed_database
from app.routers import auth, reports, cases, triage, restorative, compliance, admin, evidence

# Initialize DB tables and seed data
Base.metadata.create_all(bind=engine)
try:
    seed_database()
except Exception as e:
    print(f"Database initialization notice: {e}")

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="BraveSpace AI: An Anonymous Bullying Reporting and Restorative Justice Management System",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS configuration for local React Vite and external clients
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static file serving for sanitized evidence & compliance reports
app.mount("/uploads", StaticFiles(directory=str(settings.UPLOAD_FOLDER)), name="uploads")

# Include Modular Routers
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(reports.router, prefix=settings.API_V1_STR)
app.include_router(cases.router, prefix=settings.API_V1_STR)
app.include_router(triage.router, prefix=settings.API_V1_STR)
app.include_router(restorative.router, prefix=settings.API_V1_STR)
app.include_router(compliance.router, prefix=settings.API_V1_STR)
app.include_router(admin.router, prefix=settings.API_V1_STR)
app.include_router(evidence.router, prefix=settings.API_V1_STR)

@app.get("/")
def root():
    return {
        "system": "BraveSpace AI API",
        "version": settings.VERSION,
        "status": "Operational",
        "compliance": "DepEd RA 10627 & Data Privacy Act RA 10173 Aligned",
        "docs": "/docs"
    }

@app.get("/health")
def health():
    return {"status": "healthy", "service": "BraveSpace AI Core"}
