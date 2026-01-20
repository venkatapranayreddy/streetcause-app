from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    user_id: Optional[str] = None
    username: Optional[str] = None
    role_level: Optional[str] = None
    city_id: Optional[str] = None
    is_national: bool = False


class LoginRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=100)
    password: str = Field(..., min_length=6)
    city_id: Optional[str] = None


class AdminUserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=100)
    password: str = Field(..., min_length=6)
    email: Optional[str] = None
    full_name: str = Field(..., min_length=2, max_length=200)
    position_id: Optional[str] = None
    role_level: str = Field(..., pattern="^L[1-8]$")
    city_id: Optional[str] = None
    is_national: bool = False


class AdminSetupRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=100)
    password: str = Field(..., min_length=6)
    full_name: str = Field(..., min_length=2, max_length=200)
    role_level: str = Field(default="L8", pattern="^L[1-8]$")
    secret_key: str


class AdminUserResponse(BaseModel):
    id: str
    username: str
    email: Optional[str] = None
    full_name: str
    position_id: Optional[str] = None
    position_name: Optional[str] = None
    role_level: str
    city_id: Optional[str] = None
    city_name: Optional[str] = None
    city_display_name: Optional[str] = None
    is_national: bool = False
    is_active: bool = True
    last_login: Optional[datetime] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True
