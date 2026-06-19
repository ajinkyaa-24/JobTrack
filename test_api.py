from fastapi.testclient import TestClient
from app.main import app
import os

client = TestClient(app)

def test_flow():
    # Clean database file if it exists, or let SQLAlchemy overwrite it.
    # Note: SQLite in-memory is also an option, but testing the real file database is safe.
    
    # 1. Register a test user
    payload = {
        "username": "testuser",
        "email": "test@example.com",
        "password": "testpassword123"
    }
    response = client.post("/api/auth/register", json=payload)
    # Status code 201 if created, 400 if user already exists from previous runs
    assert response.status_code in (201, 400), f"Registration failed: {response.text}"
    print("✓ User registration tested successfully")
    
    # 2. Login
    login_data = {
        "username": "testuser",
        "password": "testpassword123"
    }
    response = client.post("/api/auth/login", data=login_data)
    assert response.status_code == 200, f"Login failed: {response.text}"
    token = response.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    print("✓ User login tested successfully (JWT obtained)")
    
    # 3. Get Current User Details
    response = client.get("/api/users/me", headers=headers)
    assert response.status_code == 200, f"Get current user failed: {response.text}"
    assert response.json()["username"] == "testuser"
    print("✓ Route authorization and profile check tested successfully")
    
    # 4. Create Job Application
    app_payload = {
        "company": "Google",
        "role": "Software Engineer",
        "status": "Applied",
        "applied_date": "2026-06-19"
    }
    response = client.post("/api/applications", json=app_payload, headers=headers)
    assert response.status_code == 201, f"Create application failed: {response.text}"
    app_id = response.json()["id"]
    assert response.json()["company"] == "Google"
    print("✓ Create job application tested successfully")
    
    # 5. Fetch Applications List
    response = client.get("/api/applications", headers=headers)
    assert response.status_code == 200, f"Fetch applications list failed: {response.text}"
    assert len(response.json()) >= 1
    print("✓ Read job applications list tested successfully")
    
    # 6. Add Note to Job Application
    note_payload = {
        "content": "Passed recruiter screen!"
    }
    response = client.post(f"/api/applications/{app_id}/notes", json=note_payload, headers=headers)
    assert response.status_code == 201, f"Add note failed: {response.text}"
    note_id = response.json()["id"]
    print("✓ Add note to job application tested successfully")
    
    # 7. Update Job Application Status & Interview Date
    update_payload = {
        "status": "Interview Scheduled",
        "interview_date": "2026-06-25T10:00:00"
    }
    response = client.put(f"/api/applications/{app_id}", json=update_payload, headers=headers)
    assert response.status_code == 200, f"Update application failed: {response.text}"
    assert response.json()["status"] == "Interview Scheduled"
    print("✓ Update job application status tested successfully")
    
    # 8. Delete Note
    response = client.delete(f"/api/notes/{note_id}", headers=headers)
    assert response.status_code == 200, f"Delete note failed: {response.text}"
    print("✓ Delete note tested successfully")
    
    # 9. Delete Job Application
    response = client.delete(f"/api/applications/{app_id}", headers=headers)
    assert response.status_code == 200, f"Delete application failed: {response.text}"
    print("✓ Delete job application tested successfully")
    
    print("\n🎉 ALL API ENDPOINT FLOW TESTS PASSED SUCCESSFULLY! 🎉")

if __name__ == "__main__":
    test_flow()
