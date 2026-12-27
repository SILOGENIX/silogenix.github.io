from tests.conftest import auth_header


def test_student_blocked_from_admin_endpoints(client):
    student_h = auth_header(client, "student@silogenix.local", "Learn@12345")
    assert client.get("/api/v1/admin/analytics", headers=student_h).status_code == 403
    assert client.get("/api/v1/admin/users", headers=student_h).status_code == 403


def test_admin_analytics_and_content_creation(client):
    admin_h = auth_header(client, "admin@silogenix.local", "Admin@12345")
    analytics = client.get("/api/v1/admin/analytics", headers=admin_h)
    assert analytics.status_code == 200
    data = analytics.json()
    assert data["total_courses"] == 9
    assert data["total_resource_links"] == 23
    assert data["total_projects"] == 10
    assert data["total_assessments"] == 8

    # Create course via admin
    new_c = client.post(
        "/api/v1/admin/courses",
        headers=admin_h,
        json={
            "title": "Formal Verification Intro",
            "slug": "formal-verification-intro",
            "description": "Introduction to formal property checking for RTL engineers.",
            "category": "Design Verification",
            "difficulty": "advanced",
            "published": False,
        },
    )
    assert new_c.status_code == 201
    assert new_c.json()["published"] is False

    # Instructor can access analytics but NOT user management
    inst_h = auth_header(client, "instructor@silogenix.local", "Teach@12345")
    assert client.get("/api/v1/admin/analytics", headers=inst_h).status_code == 200
    assert client.get("/api/v1/admin/users", headers=inst_h).status_code == 403
