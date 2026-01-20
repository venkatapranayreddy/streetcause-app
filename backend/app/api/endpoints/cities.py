from fastapi import APIRouter, HTTPException, status, Depends
from typing import List
from app.core.supabase import get_supabase, get_supabase_admin
from app.schemas.city import CityCreate, CityUpdate, CityResponse
from app.schemas.common import MessageResponse
from app.api.deps import get_current_active_user, require_privilege
from app.schemas.auth import TokenData

router = APIRouter()


@router.get("/", response_model=List[CityResponse])
async def list_cities(
    current_user: TokenData = Depends(get_current_active_user)
):
    """List all cities"""
    supabase = get_supabase_admin()

    result = supabase.table("cities").select("*").order("name").execute()

    return [CityResponse(**city) for city in result.data or []]


@router.get("/{city_id}", response_model=CityResponse)
async def get_city(
    city_id: str,
    current_user: TokenData = Depends(get_current_active_user)
):
    """Get a specific city by ID"""
    supabase = get_supabase_admin()

    result = supabase.table("cities").select("*").eq("id", city_id).single().execute()

    if not result.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="City not found"
        )

    return CityResponse(**result.data)


@router.post("/", response_model=CityResponse)
async def create_city(
    city: CityCreate,
    current_user: TokenData = Depends(require_privilege("cities", "create"))
):
    """Create a new city"""
    supabase = get_supabase_admin()

    # Check if city name already exists
    existing = supabase.table("cities").select("id").eq("name", city.name).execute()

    if existing.data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="City with this name already exists"
        )

    result = supabase.table("cities").insert({
        "name": city.name,
        "display_name": city.display_name,
        "initial_funds": float(city.initial_funds) if city.initial_funds else 0,
        "initial_spent": float(city.initial_spent) if city.initial_spent else 0,
    })

    if result.error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to create city: {result.error}"
        )

    if not result.data or len(result.data) == 0:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create city - no data returned. Ensure SUPABASE_SERVICE_KEY is set in .env"
        )

    return CityResponse(**result.data[0])


@router.put("/{city_id}", response_model=CityResponse)
async def update_city(
    city_id: str,
    city: CityUpdate,
    current_user: TokenData = Depends(require_privilege("cities", "edit"))
):
    """Update a city"""
    supabase = get_supabase_admin()

    # Check if city exists
    existing = supabase.table("cities").select("id").eq("id", city_id).single().execute()

    if not existing.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="City not found"
        )

    # Build update data
    update_data = {}
    if city.name is not None:
        update_data["name"] = city.name
    if city.display_name is not None:
        update_data["display_name"] = city.display_name
    if city.initial_funds is not None:
        update_data["initial_funds"] = float(city.initial_funds)
    if city.initial_spent is not None:
        update_data["initial_spent"] = float(city.initial_spent)

    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No fields to update"
        )

    result = supabase.table("cities").eq("id", city_id).update(update_data)

    if result.error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to update city: {result.error}"
        )

    if not result.data or len(result.data) == 0:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update city - no data returned. Ensure SUPABASE_SERVICE_KEY is set."
        )

    return CityResponse(**result.data[0])


@router.delete("/{city_id}", response_model=MessageResponse)
async def delete_city(
    city_id: str,
    current_user: TokenData = Depends(require_privilege("cities", "delete"))
):
    """Delete a city"""
    supabase = get_supabase_admin()

    # Check if city exists
    existing = supabase.table("cities").select("id").eq("id", city_id).single().execute()

    if not existing.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="City not found"
        )

    # Check if city has affiliations
    affiliations = supabase.table("affiliations").select("id").eq("city_id", city_id).execute()

    if affiliations.data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete city with existing affiliations"
        )

    result = supabase.table("cities").eq("id", city_id).delete()

    if result.error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to delete city: {result.error}"
        )

    return MessageResponse(message="City deleted successfully")
