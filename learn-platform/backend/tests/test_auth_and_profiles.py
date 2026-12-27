from tests.conftest import auth_header


def test_health_endpoint(client):
    r = client.get("/api/v1/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"
    assert r.json()["existing_site_url"] == "https://silogenix.github.io"


def test_register_login_and_profile_update(client):
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "new.learner@example.com",
            "password": "StrongPassword!1",
            "display_name": "New Engineer",
            "role": "student",
            "experience_level": "beginner",
            "specialization": "RTL Design",
        },
    )
    assert reg.status_code == 201, reg.text
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    me = client.get("/api/v1/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["email"] == "new.learner@example.com"
    assert me.json()["role"] == "student"

    # Duplicate email rejected
    dup = client.post(
        "/api/v1/auth/register",
        json={"email": "new.learner@example.com", "password": "StrongPassword!1", "display_name": "Dup"},
    )
    assert dup.status_code == 409

    # Profile update persists
    upd = client.put(
        "/api/v1/profiles/me",
        headers=headers,
        json={"bio": "Learning Verilog and STA", "portfolio_public": True},
    )
    assert upd.status_code == 200
    assert upd.json()["bio"] == "Learning Verilog and STA"
    assert upd.json()["portfolio_public"] is True


def test_password_recovery_flow(client):
    forgot = client.post("/api/v1/auth/forgot-password", json={"email": "student@silogenix.local"})
    assert forgot.status_code == 200
    token = forgot.json()["reset_token_preview"]
    assert token

    reset = client.post("/api/v1/auth/reset-password", json={"token": token, "new_password": "NewPassword!99"})
    assert reset.status_code == 200

    # Token cannot be reused
    reused = client.post("/api/v1/auth/reset-password", json={"token": token, "new_password": "AnotherPassword!1"})
    assert reused.status_code == 400

    # New password works
    headers = auth_header(client, "student@silogenix.local", "NewPassword!99")
    assert "Authorization" in headers
