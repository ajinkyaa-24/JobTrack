# pyrefly: ignore [missing-import]
from sqlalchemy.orm import Session
from app import models, schemas, auth
import datetime

# User operations
def get_user_by_username(db: Session, username: str) -> models.User:
    return db.query(models.User).filter(models.User.username == username).first()

def get_user_by_email(db: Session, email: str) -> models.User:
    return db.query(models.User).filter(models.User.email == email).first()

def create_user(db: Session, user: schemas.UserCreate) -> models.User:
    hashed_password = auth.get_password_hash(user.password)
    db_user = models.User(
        username=user.username,
        email=user.email,
        hashed_password=hashed_password
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

# Application operations
def get_applications(db: Session, user_id: int) -> list[models.Application]:
    return db.query(models.Application).filter(models.Application.user_id == user_id).all()

def get_application(db: Session, application_id: int, user_id: int) -> models.Application:
    return db.query(models.Application).filter(
        models.Application.id == application_id,
        models.Application.user_id == user_id
    ).first()

def create_application(db: Session, app_data: schemas.ApplicationCreate, user_id: int) -> models.Application:
    db_app = models.Application(
        user_id=user_id,
        company=app_data.company,
        role=app_data.role,
        status=app_data.status,
        applied_date=app_data.applied_date,
        interview_date=app_data.interview_date
    )
    db.add(db_app)
    db.commit()
    db.refresh(db_app)
    return db_app

def update_application(db: Session, application_id: int, app_data: schemas.ApplicationUpdate, user_id: int) -> models.Application:
    db_app = get_application(db, application_id, user_id)
    if not db_app:
        return None
    
    update_dict = app_data.model_dump(exclude_unset=True)
    for key, value in update_dict.items():
        setattr(db_app, key, value)
        
    db.commit()
    db.refresh(db_app)
    return db_app

def delete_application(db: Session, application_id: int, user_id: int) -> bool:
    db_app = get_application(db, application_id, user_id)
    if not db_app:
        return False
    db.delete(db_app)
    db.commit()
    return True

# Note operations
def create_note(db: Session, application_id: int, note_data: schemas.NoteCreate) -> models.Note:
    db_note = models.Note(
        application_id=application_id,
        content=note_data.content,
        created_at=datetime.datetime.now(datetime.timezone.utc)
    )
    db.add(db_note)
    db.commit()
    db.refresh(db_note)
    return db_note

def get_note(db: Session, note_id: int) -> models.Note:
    return db.query(models.Note).filter(models.Note.id == note_id).first()

def delete_note(db: Session, note_id: int, user_id: int) -> bool:
    db_note = db.query(models.Note).join(models.Application).filter(
        models.Note.id == note_id,
        models.Application.user_id == user_id
    ).first()
    if not db_note:
        return False
    db.delete(db_note)
    db.commit()
    return True
