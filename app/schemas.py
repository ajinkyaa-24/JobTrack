from pydantic import BaseModel
from typing import Optional, List
from datetime import date, datetime

# Token schemas
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None

# User schemas
class UserBase(BaseModel):
    username: str
    email: str

class UserCreate(UserBase):
    password: str

class User(UserBase):
    id: int

    class Config:
        from_attributes = True

# Note schemas
class NoteBase(BaseModel):
    content: str

class NoteCreate(NoteBase):
    pass

class Note(NoteBase):
    id: int
    application_id: int
    created_at: datetime

    class Config:
        from_attributes = True

# Application schemas
class ApplicationBase(BaseModel):
    company: str
    role: str
    status: str = "Applied"  # Applied, Interview Scheduled, Rejected, Selected
    applied_date: date
    interview_date: Optional[datetime] = None

class ApplicationCreate(ApplicationBase):
    pass

class ApplicationUpdate(BaseModel):
    company: Optional[str] = None
    role: Optional[str] = None
    status: Optional[str] = None
    applied_date: Optional[date] = None
    interview_date: Optional[datetime] = None

class Application(ApplicationBase):
    id: int
    user_id: int
    notes: List[Note] = []

    class Config:
        from_attributes = True
