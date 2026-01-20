from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from decimal import Decimal


class CityBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    display_name: Optional[str] = Field(None, max_length=10)
    initial_funds: Decimal = Field(default=Decimal("0"))
    initial_spent: Decimal = Field(default=Decimal("0"))


class CityCreate(CityBase):
    pass


class CityUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=100)
    display_name: Optional[str] = Field(None, max_length=10)
    initial_funds: Optional[Decimal] = None
    initial_spent: Optional[Decimal] = None


class CityResponse(CityBase):
    id: str
    created_at: datetime

    class Config:
        from_attributes = True
