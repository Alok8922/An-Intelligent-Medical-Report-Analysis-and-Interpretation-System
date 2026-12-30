from pydantic import BaseModel, EmailStr, Field
from typing import Any

class RegisterIn(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=160)
    password: str = Field(min_length=10, max_length=128)

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: str
    email: EmailStr
    full_name: str
    model_config = {"from_attributes": True}

class ReportOut(BaseModel):
    id: str
    original_name: str
    category: str
    status: str
    findings: dict[str, Any]
    created_at: Any
    model_config = {"from_attributes": True}
