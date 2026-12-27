from tests.conftest import auth_header


def test_assessment_submission_and_scoring(client):
    student_h = auth_header(client, "student@silogenix.local", "Learn@12345")
    admin_h = auth_header(client, "admin@silogenix.local", "Admin@12345")

    assessments = client.get("/api/v1/assessments", headers=student_h).json()
    assert len(assessments) == 8
    a_id = assessments[0]["id"]

    # Public detail must NOT leak correct_answer
    pub_detail = client.get(f"/api/v1/assessments/{a_id}", headers=student_h).json()
    assert "correct_answer" not in pub_detail["questions"][0]

    # Admin question bank provides answers for server verification
    all_q = client.get("/api/v1/admin/questions", headers=admin_h).json()
    ans_map = {q["id"]: q["correct_answer"] for q in all_q if q["assessment_id"] == a_id}

    sub = client.post(
        f"/api/v1/assessments/{a_id}/submit",
        headers=student_h,
        json={"answers": ans_map, "duration_sec": 95},
    )
    assert sub.status_code == 201
    result = sub.json()
    assert result["score"] == 100
    assert result["passed"] is True
    assert result["attempt_number"] == 1

    history = client.get("/api/v1/assessments/history", headers=student_h).json()
    assert len(history) == 1


def test_portfolio_private_items_never_exposed_publicly(client):
    student_h = auth_header(client, "student@silogenix.local", "Learn@12345")
    me = client.get("/api/v1/auth/me", headers=student_h).json()

    priv = client.post(
        "/api/v1/portfolio/me",
        headers=student_h,
        json={
            "title": "Private WIP Async FIFO",
            "description": "Confidential draft notes",
            "item_type": "project",
            "skills": ["CDC", "Verilog"],
            "visibility": "private",
        },
    )
    assert priv.status_code == 201

    pub = client.post(
        "/api/v1/portfolio/me",
        headers=student_h,
        json={
            "title": "Public APB Slave Showcase",
            "description": "Published learning evidence",
            "item_type": "project",
            "skills": ["AMBA APB"],
            "visibility": "public",
        },
    )
    assert pub.status_code == 201

    # While portfolio_public=False, even anonymous request returns 404
    r404 = client.get(f"/api/v1/portfolio/public/{me['id']}")
    assert r404.status_code == 404

    # Enable public profile; private item MUST remain excluded
    client.put("/api/v1/profiles/me", headers=student_h, json={"portfolio_public": True})
    public_view = client.get(f"/api/v1/portfolio/public/{me['id']}")
    assert public_view.status_code == 200
    titles = [i["title"] for i in public_view.json()["items"]]
    assert "Public APB Slave Showcase" in titles
    assert "Private WIP Async FIFO" not in titles
