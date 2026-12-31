# Developer: Nawfal Aadil S (Co-Founder)
"""End-to-end tests for Alembic migrations, Swagger/OpenAPI, quests, kingdom engines, and unified home."""

from __future__ import annotations

import os
import subprocess
import sys
import tempfile
from pathlib import Path

from sqlalchemy import create_engine, inspect

from app.models.quest import QuestTemplate


def test_alembic_upgrade_head_on_fresh_sqlite_db():
    backend_dir = Path(__file__).resolve().parent.parent
    with tempfile.TemporaryDirectory() as tmpdir:
        db_file = Path(tmpdir) / "alembic_test.db"
        env = os.environ.copy()
        env["TESTING"] = "true"
        env["DEBUG"] = "true"
        env["DATABASE_URL"] = f"sqlite+pysqlite:///{db_file.as_posix()}"

        proc = subprocess.run(
            [sys.executable, "-m", "alembic", "-c", "alembic.ini", "upgrade", "head"],
            cwd=str(backend_dir),
            env=env,
            capture_output=True,
            text=True,
            check=False,
        )
        assert proc.returncode == 0, f"Alembic upgrade failed:\n{proc.stdout}\n{proc.stderr}"

        eng = create_engine(f"sqlite+pysqlite:///{db_file.as_posix()}")
        try:
            tables = set(inspect(eng).get_table_names())
        finally:
            eng.dispose()
        assert "users" in tables
        assert "kingdoms" in tables
        assert "quest_templates" in tables
        assert "user_quests" in tables
        assert "living_memories" in tables
        assert "arcade_games" in tables
        assert "arcade_game_sessions" in tables
        assert "arcade_game_scores" in tables
        assert "chat_conversations" in tables
        assert "chat_messages" in tables
        assert "webrtc_call_sessions" in tables
        assert "social_posts" in tables
        assert "social_stories" in tables
        assert "user_privacy_preferences" in tables
        assert len(tables) >= 85


def test_openapi_and_swagger_docs_available(client):
    schema_resp = client.get("/openapi.json")
    assert schema_resp.status_code == 200
    schema = schema_resp.json()
    assert schema["info"]["title"] == "House of Ravana API"
    assert "/api/v1/auth/login" in schema["paths"]
    assert "/api/cassie/chat" in schema["paths"]

    docs_resp = client.get("/docs")
    assert docs_resp.status_code == 200
    assert "Swagger UI" in docs_resp.text


def test_health_endpoints(client):
    for path in ("/health", "/api/v1/health", "/api/cassie/health", "/health/alive", "/health/ready"):
        resp = client.get(path)
        assert resp.status_code == 200
        assert "status" in resp.json()


def test_living_quest_lifecycle_and_atomic_completion(client, make_user, auth_headers, db_session):
    alice = make_user("quest_alice", "qa@example.com")
    bob = make_user("quest_bob", "qb@example.com")
    alice_headers = auth_headers(alice)
    bob_headers = auth_headers(bob)

    tmpl = QuestTemplate(
        name="Help a Neighbor",
        description_template="Assist someone as a {path}, {username}",
        quest_type="daily",
        category="helping",
        difficulty="epic",
        xp_reward=120,
        contribution_points=30,
        objectives=[{"id": "obj1", "title": "Offer support"}],
        personality_fit=[],
        interest_areas=[],
        mood_suitability=[],
        is_active=True,
        is_hidden=False,
    )
    # Give template a seasonal bonus so score > 0
    tmpl.quest_type = "seasonal"
    db_session.add(tmpl)
    db_session.commit()

    gen = client.get(f"/api/cassie/quests/generate/{alice.id}", headers=alice_headers)
    assert gen.status_code == 200
    quest_id = gen.json()["quest"]["id"]

    # Also ensure non-seasonal starter template works when initial score == 0
    daily_tmpl = QuestTemplate(
        name="Starter Daily Quiet Walk",
        description_template="Take a calm breath, {username}",
        quest_type="daily",
        category="reflecting",
        difficulty="easy",
        xp_reward=35,
        contribution_points=10,
        objectives=[{"id": "obj1", "title": "Take 5 slow breaths"}],
        personality_fit=[],
        interest_areas=[],
        mood_suitability=[],
        is_active=True,
        is_hidden=False,
    )
    db_session.add(daily_tmpl)
    db_session.commit()
    bob_gen = client.get(f"/api/cassie/quests/generate/{bob.id}", headers=bob_headers)
    assert bob_gen.status_code == 200

    # Completing before objectives satisfied fails
    premature = client.post(f"/api/cassie/quests/{quest_id}/complete", headers=alice_headers, json={})
    assert premature.status_code == 400

    # Other user cannot update or complete Alice's quest (IDOR check)
    bob_patch = client.patch(
        f"/api/cassie/quests/{quest_id}/progress",
        headers=bob_headers,
        json={"status": "in_progress"},
    )
    assert bob_patch.status_code == 403

    # Other user cannot complete Alice's quest (IDOR check - must return 403, not 500)
    bob_complete = client.post(
        f"/api/cassie/quests/{quest_id}/complete",
        headers=bob_headers,
        json={},
    )
    assert bob_complete.status_code == 403

    # Alice satisfies objectives and completes atomically
    prog = client.patch(
        f"/api/cassie/quests/{quest_id}/progress",
        headers=alice_headers,
        json={"status": "in_progress", "objectives_progress": {"completed": True}},
    )
    assert prog.status_code == 200
    assert prog.json()["quest"]["status"] == "in_progress"

    comp = client.post(
        f"/api/cassie/quests/{quest_id}/complete",
        headers=alice_headers,
        json={"reflection": "Felt great helping!", "rating": 5},
    )
    assert comp.status_code == 200
    assert comp.json()["completion"]["xp_awarded"] == 120
    assert comp.json()["streak"]["current_streak"] == 1

    # Duplicate completion blocked
    dup = client.post(f"/api/cassie/quests/{quest_id}/complete", headers=alice_headers, json={})
    assert dup.status_code == 400


def test_unified_experience_and_engines_smoke(client, make_user, auth_headers):
    user = make_user("explorer1", "exp1@example.com")
    headers = auth_headers(user)

    for path in (
        f"/api/cassie/living-dashboard/{user.id}",
        f"/api/cassie/kingdom-stories/{user.id}",
        f"/api/cassie/kingdom-npcs/{user.id}",
        f"/api/cassie/living-places/{user.id}",
        f"/api/cassie/kingdom-history/{user.id}",
        f"/api/cassie/cassie-connections/{user.id}",
        f"/api/cassie/serendipity-moments/{user.id}",
        f"/api/cassie/kingdom-surprises/{user.id}",
        f"/api/cassie/personal-legend/{user.id}",
        f"/api/cassie/contributions/leaderboard/{user.id}",
        f"/api/cassie/kingdom-status/{user.id}",
        f"/api/cassie/home/{user.id}",
        f"/api/cassie/culture/{user.id}",
        f"/api/cassie/legacy-report/{user.id}",
        "/api/cassie/evolution-status",
    ):
        resp = client.get(path, headers=headers)
        assert resp.status_code == 200, f"GET {path} returned {resp.status_code}: {resp.text}"

    # Record real-world impact through unified endpoint
    imp = client.post(
        f"/api/cassie/real-world-impact/{user.id}",
        headers=headers,
        json={
            "category": "people_helped",
            "title": "Mentored newcomer",
            "description": "Guided them through their first project",
            "impact_score": 25,
        },
    )
    assert imp.status_code == 200
    assert imp.json()["success"] is True

    # Evolution requires Admin + MFA
    admin = make_user("evo_admin", "evo@example.com", roles=["admin"], is_superuser=True)
    evo_no_mfa = client.post("/api/cassie/evolve-kingdom", headers=auth_headers(admin, roles=["admin"], mfa=False))
    assert evo_no_mfa.status_code == 403

    evo_ok = client.post("/api/cassie/evolve-kingdom", headers=auth_headers(admin, roles=["admin"], mfa=True))
    assert evo_ok.status_code == 200
    assert "evolution" in evo_ok.json()


def test_remaining_domain_routers_smoke(client, make_user, auth_headers):
    user = make_user("domain_user", "du@example.com")
    admin = make_user("domain_admin", "da@example.com", roles=["admin"], is_superuser=True)
    headers = auth_headers(user)
    admin_headers = auth_headers(admin, roles=["admin"], mfa=True)

    # Memory, onboarding, kingdom, wellbeing, legacy GET/POST smoke checks
    for path in (
        f"/api/v1/memories?user_id={user.id}",
        f"/api/v1/onboarding-journey?user_id={user.id}",
        "/api/v1/kingdom",
        f"/api/v1/mood-checks?user_id={user.id}",
        f"/api/v1/legacy-projects?user_id={user.id}",
    ):
        r = client.get(path, headers=headers)
        assert r.status_code == 200, f"GET {path} failed ({r.status_code}): {r.text}"

    mem_post = client.post(
        "/api/v1/memories",
        headers=headers,
        json={
            "user_id": str(user.id),
            "memory_type": "milestone",
            "title": "First Awakening",
            "description": "Entered House of Ravana",
        },
    )
    assert mem_post.status_code in (200, 201), mem_post.text

    # Admin ban / unban / role endpoints
    ban = client.post(
        f"/api/v1/admin/users/{user.id}/ban",
        headers=admin_headers,
        json={"reason": "Test ban", "permanent": False},
    )
    assert ban.status_code == 200, ban.text

    # Banned user cannot access /auth/me or protected APIs
    assert client.get("/api/v1/auth/me", headers=headers).status_code == 403

    unban = client.post(f"/api/v1/admin/users/{user.id}/unban", headers=admin_headers)
    assert unban.status_code == 200, unban.text
    assert client.get("/api/v1/auth/me", headers=headers).status_code == 200
