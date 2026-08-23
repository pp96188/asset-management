from fastapi import APIRouter

from .assets import router as assets_router
from .users import router as users_router
from .collect import router as collect_router
from .scan import router as scan_router

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(assets_router)
api_router.include_router(users_router)
api_router.include_router(collect_router)
api_router.include_router(scan_router)
