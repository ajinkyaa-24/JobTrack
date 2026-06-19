# Job Application Tracker

A modern, self-contained **Job Application Tracker** web application built using **FastAPI**, **SQLite**, and **JWT Authentication**. It features a premium, responsive glassmorphic dark-theme Single Page Application (SPA) dashboard.

---

## ✨ Features

- **🔒 Secure Authentication**:
  - Sign up and Login pages with Bcrypt password hashing.
  - JWT token exchange stored in browser `localStorage`.
- **📊 Interactive Dashboard metrics**:
  - Live metric counters for *Total*, *Applied*, *Interview Scheduled*, *Selected*, and *Rejected* applications.
  - Click on any metric card to filter applications by that status.
- **🔍 Quick Controls**:
  - Live filter search input (filters dynamically by company name or role).
  - Status dropdown selector.
- **📅 Interview Tracking**:
  - Select status and schedule detailed interview dates and times.
- **📝 Timeline Updates (Notes)**:
  - Add timeline notes to track communications, phone screenings, and technical assessments.

---

## 🛠️ Project Structure

```text
Job Application Tracker/
├── requirements.txt      # Python dependencies
├── pyrightconfig.json    # IDE type-resolution config
├── test_api.py           # API integration testing suite
├── app/                  # FastAPI Backend Source
│   ├── database.py       # SQLite connection session dependency
│   ├── models.py         # SQLAlchemy Database models
│   ├── schemas.py        # Pydantic data schemas
│   ├── auth.py           # Bcrypt password hashing & JWT tokens
│   └── crud.py           # DB query helper actions
└── static/               # Frontend SPA Web Assets
    ├── index.html        # HTML structure
    ├── style.css         # Glassmorphism design and custom variables
    └── app.js            # Fetch calls and DOM router
```

---

## 🚀 How to Run the Project

1. **Activate the Virtual Environment**:
   ```bash
   source .venv/bin/activate
   ```

2. **Start the FastAPI Dev Server**:
   ```bash
   uvicorn app.main:app --reload
   ```

3. **Access the App**:
   Open your browser and navigate to:
   ```text
   http://127.0.0.1:8000
   ```

---

## 🧪 Running Integration Tests

To run the automated backend test suite, run:
```bash
python test_api.py
```
