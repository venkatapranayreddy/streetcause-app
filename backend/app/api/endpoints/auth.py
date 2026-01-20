from fastapi import APIRouter, HTTPException, status, Depends
from datetime import timedelta
from app.core.config import settings
from app.core.security import verify_password, get_password_hash, create_access_token
from app.core.supabase import get_supabase
from app.schemas.auth import (
    Token,
    LoginRequest,
    AdminUserCreate,
    AdminUserResponse,
    AdminSetupRequest,
)
from app.schemas.common import MessageResponse
from app.api.deps import get_current_active_user, require_privilege
from app.schemas.auth import TokenData
from typing import List

router = APIRouter()


@router.post("/login", response_model=Token)
async def login(request: LoginRequest):
    """Admin login endpoint"""
    supabase = get_supabase()

    # Get admin user by username
    result = supabase.table("admin_users").select("*").eq(
        "username", request.username
    ).eq("is_active", True).single().execute()

    if not result.data:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password"
        )

    admin_user = result.data

    # Verify password
    if not verify_password(request.password, admin_user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password"
        )

    # Check city access if not national admin
    if not admin_user["is_national"] and request.city_id:
        if admin_user["city_id"] != request.city_id:
            # Check admin_city_access table
            access_result = supabase.table("admin_city_access").select("id").eq(
                "admin_user_id", admin_user["id"]
            ).eq("city_id", request.city_id).single().execute()

            if not access_result.data:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="You do not have access to this city"
                )

    # Update last login
    supabase.table("admin_users").eq("id", admin_user["id"]).update({
        "last_login": "now()"
    })

    # Create access token
    access_token = create_access_token(
        data={
            "sub": admin_user["id"],
            "username": admin_user["username"],
            "role_level": admin_user["role_level"],
            "city_id": request.city_id or admin_user["city_id"],
            "is_national": admin_user["is_national"],
        },
        expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )

    return Token(access_token=access_token)


@router.get("/me", response_model=AdminUserResponse)
async def get_current_user_info(
    current_user: TokenData = Depends(get_current_active_user)
):
    """Get current logged in admin user info"""
    supabase = get_supabase()

    # Query admin_users directly
    result = supabase.table("admin_users").select("*").eq(
        "id", current_user.user_id
    ).single().execute()

    if not result.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    user_data = result.data

    # Get position name if position_id exists
    position_name = None
    if user_data.get("position_id"):
        pos_result = supabase.table("positions").select("name").eq(
            "id", user_data["position_id"]
        ).single().execute()
        if pos_result.data:
            position_name = pos_result.data.get("name")

    # Get city name if city_id exists
    city_name = None
    city_display_name = None
    if user_data.get("city_id"):
        city_result = supabase.table("cities").select("name,display_name").eq(
            "id", user_data["city_id"]
        ).single().execute()
        if city_result.data:
            city_name = city_result.data.get("name")
            city_display_name = city_result.data.get("display_name")

    return AdminUserResponse(
        id=user_data["id"],
        username=user_data["username"],
        email=user_data.get("email"),
        full_name=user_data["full_name"],
        position_id=user_data.get("position_id"),
        position_name=position_name,
        role_level=user_data["role_level"],
        city_id=user_data.get("city_id"),
        city_name=city_name,
        city_display_name=city_display_name,
        is_national=user_data.get("is_national", False),
        is_active=user_data.get("is_active", True),
        last_login=user_data.get("last_login"),
        created_at=user_data.get("created_at"),
    )


@router.post("/setup", response_model=MessageResponse)
async def setup_admin(request: AdminSetupRequest):
    """Create initial admin user (protected by secret key)"""
    if request.secret_key != settings.ADMIN_SETUP_SECRET:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid setup secret key"
        )

    supabase = get_supabase()

    # Check if username exists
    existing = supabase.table("admin_users").select("id").eq(
        "username", request.username
    ).execute()

    if existing.data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already exists"
        )

    # Create admin user
    password_hash = get_password_hash(request.password)

    supabase.table("admin_users").insert({
        "username": request.username,
        "password_hash": password_hash,
        "full_name": request.full_name,
        "role_level": request.role_level,
        "is_national": True,
        "is_active": True,
    })

    return MessageResponse(message="Admin user created successfully")


@router.post("/users", response_model=MessageResponse)
async def create_admin_user(
    request: AdminUserCreate,
    current_user: TokenData = Depends(require_privilege("members", "create"))
):
    """Create a new admin user (requires members create privilege)"""
    supabase = get_supabase()

    # Check if username exists
    existing = supabase.table("admin_users").select("id").eq(
        "username", request.username
    ).execute()

    if existing.data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already exists"
        )

    # Create admin user
    password_hash = get_password_hash(request.password)

    supabase.table("admin_users").insert({
        "username": request.username,
        "email": request.email,
        "password_hash": password_hash,
        "full_name": request.full_name,
        "position_id": request.position_id,
        "role_level": request.role_level,
        "city_id": request.city_id,
        "is_national": request.is_national,
        "is_active": True,
    })

    return MessageResponse(message="Admin user created successfully")


@router.get("/users", response_model=List[AdminUserResponse])
async def list_admin_users(
    current_user: TokenData = Depends(require_privilege("members", "view"))
):
    """List all admin users"""
    supabase = get_supabase()

    result = supabase.table("admin_users_full").select("*").execute()

    return [AdminUserResponse(**user) for user in result.data]
