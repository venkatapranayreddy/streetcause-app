from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional
from app.core.security import decode_token
from app.core.supabase import get_supabase
from app.schemas.auth import TokenData

security = HTTPBearer()


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
) -> TokenData:
    """Get current authenticated admin user from JWT token"""
    token = credentials.credentials
    payload = decode_token(token)

    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return TokenData(
        user_id=payload.get("sub"),
        username=payload.get("username"),
        role_level=payload.get("role_level"),
        city_id=payload.get("city_id"),
        is_national=payload.get("is_national", False),
    )


async def get_current_active_user(
    current_user: TokenData = Depends(get_current_user)
) -> TokenData:
    """Verify user is active"""
    supabase = get_supabase()

    result = supabase.table("admin_users").select("is_active").eq("id", current_user.user_id).single().execute()

    if not result.data or not result.data.get("is_active"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is disabled"
        )

    return current_user


def require_privilege(module: str, action: str = "view"):
    """Dependency to check if user has required privilege"""
    async def check_privilege(current_user: TokenData = Depends(get_current_active_user)):
        supabase = get_supabase()

        # Get user's privileges
        result = supabase.table("role_privileges").select("*").eq(
            "role_level", current_user.role_level
        ).eq("module", module).single().execute()

        if not result.data:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"No access to {module}"
            )

        privilege = result.data
        action_map = {
            "view": "can_view",
            "create": "can_create",
            "edit": "can_edit",
            "delete": "can_delete",
        }

        if not privilege.get(action_map.get(action, "can_view")):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"No {action} access to {module}"
            )

        return current_user

    return check_privilege
