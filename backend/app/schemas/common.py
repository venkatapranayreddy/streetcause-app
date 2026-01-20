from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class PositionResponse(BaseModel):
    id: str
    name: str
    description: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


class RolePrivilegeResponse(BaseModel):
    id: str
    role_level: str
    module: str
    can_view: bool
    can_create: bool
    can_edit: bool
    can_delete: bool
    created_at: datetime

    class Config:
        from_attributes = True


class MessageResponse(BaseModel):
    message: str
    success: bool = True
