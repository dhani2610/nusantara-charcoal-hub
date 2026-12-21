from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .config import CORS_ORIGINS, UPLOAD_DIR
from .database import Base, SessionLocal, engine
from .routers import (
    analytics,
    artisans,
    auctions,
    audit,
    auth,
    consolidations,
    inventory,
    orders,
    products,
    regions,
    rfq,
    settings,
    suppliers,
)
from .migrations import run_safe_migrations
from .seed import seed_database


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    run_safe_migrations(engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Nusantara Charcoal Hub API",
    description="Backend API untuk Marketplace, Database Supplier, Konsolidasi Pasokan, dan Sistem Perdagangan Arang Batok Kelapa Maluku Utara.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    if request.url.path.startswith("/uploads/"):
        # Prevent uploaded files from executing scripts while allowing normal image/video display
        response.headers["Content-Security-Policy"] = "default-src 'none'; img-src 'self'; media-src 'self'"
    return response


# Serve uploaded media securely
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

# Register all API routers
app.include_router(auth.router)
app.include_router(settings.router)
app.include_router(regions.router)
app.include_router(artisans.router)
app.include_router(suppliers.router)
app.include_router(products.router)
app.include_router(inventory.router)
app.include_router(auctions.router)
app.include_router(rfq.router)
app.include_router(consolidations.router)
app.include_router(orders.router)
app.include_router(analytics.router)
app.include_router(audit.router)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "Nusantara Charcoal Hub API"}
