from fastapi import APIRouter, Depends
from typing import List
from app.core.supabase import get_supabase
from app.schemas.common import PositionResponse, RolePrivilegeResponse
from app.api.deps import get_current_active_user
from app.schemas.auth import TokenData

router = APIRouter()


@router.get("/positions", response_model=List[PositionResponse])
async def list_positions():
    """List all positions (public endpoint for login form)"""
    supabase = get_supabase()

    result = supabase.table("positions").select("*").order("name").execute()

    return [PositionResponse(**pos) for pos in result.data]


@router.get("/privileges", response_model=List[RolePrivilegeResponse])
async def get_my_privileges(
    current_user: TokenData = Depends(get_current_active_user)
):
    """Get privileges for current user's role level"""
    supabase = get_supabase()

    result = supabase.table("role_privileges").select("*").eq(
        "role_level", current_user.role_level
    ).execute()

    return [RolePrivilegeResponse(**priv) for priv in result.data]


@router.get("/privileges/{role_level}", response_model=List[RolePrivilegeResponse])
async def get_role_privileges(
    role_level: str,
    current_user: TokenData = Depends(get_current_active_user)
):
    """Get privileges for a specific role level"""
    supabase = get_supabase()

    result = supabase.table("role_privileges").select("*").eq(
        "role_level", role_level
    ).execute()

    return [RolePrivilegeResponse(**priv) for priv in result.data]
