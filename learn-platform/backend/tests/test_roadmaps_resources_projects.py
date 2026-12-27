from tests.conftest import auth_header


def test_verified_resource_registry(client):
    resp = client.get("/api/v1/resources")
    assert resp.status_code == 200
    items = resp.json()
    assert len(items) == 23
    assert all(i["external_url"].startswith("https://silogenix.github.io/") for i in items)


def test_roadmaps_and_stage_progress(client):
    headers = auth_header(client, "student@silogenix.local", "Learn@12345")
    rms = client.get("/api/v1/roadmaps", headers=headers).json()
    assert len(rms) == 4
    stage_id = rms[0]["stages"][0]["id"]

    upd = client.put(f"/api/v1/roadmaps/stages/{stage_id}/progress", headers=headers, json={"status": "completed"})
    assert upd.status_code == 200
    refreshed = client.get(f"/api/v1/roadmaps/{rms[0]['id']}", headers=headers).json()
    assert refreshed["completed_stages"] == 1
    assert refreshed["progress_percent"] > 0


def test_projects_catalog_and_progress(client):
    headers = auth_header(client, "student@silogenix.local", "Learn@12345")
    projects = client.get("/api/v1/projects", headers=headers).json()
    assert len(projects) == 10
    p = projects[0]
    assert p["related_resource"]["external_url"].startswith("https://silogenix.github.io/")

    upd = client.put(
        f"/api/v1/projects/{p['id']}/progress",
        headers=headers,
        json={"status": "in_progress", "notes": "Drafting RTL block diagram"},
    )
    assert upd.status_code == 200
    assert upd.json()["user_status"] == "in_progress"
    assert upd.json()["user_notes"] == "Drafting RTL block diagram"
