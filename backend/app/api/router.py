from fastapi import APIRouter
from app.api.endpoints import auth, cities, common

api_router = APIRouter()

# Auth routes
api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])

# City routes
api_router.include_router(cities.router, prefix="/cities", tags=["Cities"])

# Common routes
api_router.include_router(common.router, prefix="/common", tags=["Common"])
