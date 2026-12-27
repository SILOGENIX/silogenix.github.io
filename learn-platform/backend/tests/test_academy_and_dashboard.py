from tests.conftest import auth_header


def test_academy_catalog_has_all_9_categories(client):
    cats = client.get("/api/v1/academy/categories")
    assert cats.status_code == 200
    assert len(cats.json()) == 9

    courses = client.get("/api/v1/academy/courses")
    assert courses.status_code == 200
    assert len(courses.json()) == 9


def test_enrollment_lesson_completion_and_dashboard(client):
    headers = auth_header(client, "student@silogenix.local", "Learn@12345")
    courses = client.get("/api/v1/academy/courses", headers=headers).json()
    target = courses[0]

    # Enroll
    enr = client.post(f"/api/v1/academy/courses/{target['id']}/enroll", headers=headers)
    assert enr.status_code == 201

    # Complete first lesson
    detail = client.get(f"/api/v1/academy/courses/{target['slug']}", headers=headers).json()
    first_lesson = detail["modules"][0]["lessons"][0]
    prog = client.put(
        f"/api/v1/academy/lessons/{first_lesson['id']}/progress",
        headers=headers,
        json={"status": "completed"},
    )
    assert prog.status_code == 200
    assert prog.json()["status"] == "completed"

    # Dashboard reflects persistent DB progress
    dash = client.get("/api/v1/dashboard", headers=headers)
    assert dash.status_code == 200
    data = dash.json()
    assert data["enrolled_courses_count"] >= 1
    assert data["completed_lessons_count"] >= 1
    assert "First Lesson Completed" in data["achievements"]
