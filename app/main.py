from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
# pyrefly: ignore [missing-import]
from sqlalchemy.orm import Session
import os

from app.database import engine, get_db
from app import models, schemas, crud, auth

# Create database tables (if they don't exist)
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Job Application Tracker API")

# Setup CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Authentication endpoints
@app.post("/api/auth/register", response_model=schemas.User, status_code=status.HTTP_201_CREATED)
def register_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    db_user_username = crud.get_user_by_username(db, username=user.username)
    if db_user_username:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already registered"
        )
    db_user_email = crud.get_user_by_email(db, email=user.email)
    if db_user_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    return crud.create_user(db=db, user=user)

@app.post("/api/auth/login", response_model=schemas.Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = crud.get_user_by_username(db, username=form_data.username)
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = auth.create_access_token(data={"sub": user.username})
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/api/users/me", response_model=schemas.User)
def get_me(current_user: models.User = Depends(auth.get_current_user)):
    return current_user

# Job Applications endpoints
@app.get("/api/applications", response_model=list[schemas.Application])
def read_applications(db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    return crud.get_applications(db, user_id=current_user.id)

@app.post("/api/applications", response_model=schemas.Application, status_code=status.HTTP_201_CREATED)
def create_application(app_data: schemas.ApplicationCreate, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    return crud.create_application(db=db, app_data=app_data, user_id=current_user.id)

@app.get("/api/applications/{application_id}", response_model=schemas.Application)
def read_application(application_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    db_app = crud.get_application(db, application_id=application_id, user_id=current_user.id)
    if db_app is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")
    return db_app

@app.put("/api/applications/{application_id}", response_model=schemas.Application)
def update_application(application_id: int, app_data: schemas.ApplicationUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    db_app = crud.update_application(db=db, application_id=application_id, app_data=app_data, user_id=current_user.id)
    if db_app is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")
    return db_app

@app.delete("/api/applications/{application_id}", status_code=status.HTTP_200_OK)
def delete_application(application_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    success = crud.delete_application(db=db, application_id=application_id, user_id=current_user.id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")
    return {"detail": "Application successfully deleted"}

# Application Notes endpoints
@app.post("/api/applications/{application_id}/notes", response_model=schemas.Note, status_code=status.HTTP_201_CREATED)
def add_note_to_application(application_id: int, note_data: schemas.NoteCreate, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    db_app = crud.get_application(db, application_id=application_id, user_id=current_user.id)
    if db_app is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")
    return crud.create_note(db=db, application_id=application_id, note_data=note_data)

@app.delete("/api/notes/{note_id}", status_code=status.HTTP_200_OK)
def delete_note(note_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    success = crud.delete_note(db=db, note_id=note_id, user_id=current_user.id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Note not found or unauthorized")
    return {"detail": "Note successfully deleted"}

# Serve Single Page Application frontend
static_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "static")

# Mount directories for styles and js
if os.path.exists(static_dir):
    app.mount("/static", StaticFiles(directory=static_dir), name="static")

@app.get("/")
def read_root():
    index_file = os.path.join(static_dir, "index.html")
    if os.path.exists(index_file):
        return FileResponse(index_file)
    return {"message": "Welcome to Job Application Tracker! Please construct the static/index.html file."}
