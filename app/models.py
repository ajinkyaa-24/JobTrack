# pyrefly: ignore [missing-import]
from sqlalchemy import ForeignKey, Text
# pyrefly: ignore [missing-import]
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base
import datetime
from typing import List, Optional

class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    username: Mapped[str] = mapped_column(unique=True, index=True, nullable=False)
    email: Mapped[str] = mapped_column(unique=True, index=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(nullable=False)

    applications: Mapped[List["Application"]] = relationship(back_populates="owner", cascade="all, delete-orphan")


class Note(Base):
    __tablename__ = "notes"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    application_id: Mapped[int] = mapped_column(ForeignKey("applications.id"), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime.datetime] = mapped_column(default=lambda: datetime.datetime.now(datetime.timezone.utc), nullable=False)

    application: Mapped["Application"] = relationship(back_populates="notes")


class Application(Base):
    __tablename__ = "applications"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    company: Mapped[str] = mapped_column(index=True, nullable=False)
    role: Mapped[str] = mapped_column(nullable=False)
    status: Mapped[str] = mapped_column(default="Applied", nullable=False)  # Applied, Interview Scheduled, Rejected, Selected
    applied_date: Mapped[datetime.date] = mapped_column(default=datetime.date.today, nullable=False)
    interview_date: Mapped[Optional[datetime.datetime]] = mapped_column(nullable=True)

    owner: Mapped["User"] = relationship(back_populates="applications")
    notes: Mapped[List["Note"]] = relationship(back_populates="application", cascade="all, delete-orphan", order_by=Note.created_at.desc())
