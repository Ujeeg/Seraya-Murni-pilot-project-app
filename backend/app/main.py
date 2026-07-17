from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import auth, bottles, couriers, customers, dashboard, geo, orders, pricing, reference

app = FastAPI(
    title="Origimilk API",
    description="Backend API untuk aplikasi Origimilk / Seraya Murni",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/v1")
app.include_router(reference.router, prefix="/api/v1")
app.include_router(customers.router, prefix="/api/v1")
app.include_router(couriers.router, prefix="/api/v1")
app.include_router(orders.router, prefix="/api/v1")
app.include_router(dashboard.router, prefix="/api/v1")
app.include_router(pricing.router, prefix="/api/v1")
app.include_router(bottles.router, prefix="/api/v1")
app.include_router(geo.router, prefix="/api/v1")


@app.get("/health")
def health():
    return {"status": "ok", "service": "origimilk-api"}
