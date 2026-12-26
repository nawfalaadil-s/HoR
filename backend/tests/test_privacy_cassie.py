# Developer: Nawfal Aadil S (Co-Founder)
"""Privacy preferences, GDPR export, fail-closed account deletion, and Cassie chat tests."""

from __future__ import annotations

import uuid

from app.core.config import settings
from app.models.personalization import AnonymousIdentity, UserPersonalization
from app.models.user import SupabaseIdentity, User, UserPrivacyPreference
from app.models.wellbeing import MoodCheck
from app.services.supabase_service import is_real_config_value


def test_cassie_requires_authentication(client):
    resp = client.post("/api/cassie/chat", json={"message": "Hi", "session_id": "s1"})
    assert resp.status_code == 401


def test_cassie_chat_respects_memory_consent_and_deletes_history(
    client, make_user, auth_headers, db_session, monkeypatch
):
    user = make_user("cassie_user", "cu@example.com")
    sb_uid = uuid.uuid4()
    db_session.add(SupabaseIdentity(user_id=user.id, supabase_user_id=sb_uid))
    db_session.commit()

    headers = auth_headers(user)
    stored_turns: list[dict[str, str]] = []

    monkeypatch.setattr(settings, "OPENAI_API_KEY", "sk-test-key")
    monkeypatch.setattr("app.api.v1.endpoints.chat.openai_chat", lambda messages: "Greetings from Cassie!")
    monkeypatch.setattr(
        "app.api.v1.endpoints.chat.save_message",
        lambda uid, sid, role, content: stored_turns.append({"uid": uid, "sid": sid, "role": role, "content": content})
        or True,
    )
    monkeypatch.setattr(
        "app.api.v1.endpoints.chat.load_history",
        lambda uid, sid, retention_days=30: [
            {"role": t["role"], "content": t["content"]}
            for t in stored_turns
            if t["uid"] == uid and t["sid"] == sid
        ],
    )

    def _fake_delete(uid, sid=None):
        stored_turns[:] = [t for t in stored_turns if not (t["uid"] == uid and (sid is None or t["sid"] == sid))]
        return True

    monkeypatch.setattr("app.api.v1.endpoints.chat.delete_history", _fake_delete)

    # Without consent: reply returned, nothing saved
    r1 = client.post(
        "/api/cassie/chat",
        headers=headers,
        json={"message": "Hello Cassie", "session_id": "sess-1"},
    )
    assert r1.status_code == 200
    assert r1.json()["reply"] == "Greetings from Cassie!"
    assert r1.json()["stored"] is False
    assert len(stored_turns) == 0

    # Enable memory consent & disclosure
    patch_resp = client.patch(
        "/api/cassie/privacy/preferences",
        headers=headers,
        json={"cassie_memory_consent": True, "ai_provider_disclosure_accepted": True},
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["preferences"]["cassie_memory_consent"] is True

    # With consent: turns stored
    r2 = client.post(
        "/api/cassie/chat",
        headers=headers,
        json={"message": "Remember this moment", "session_id": "sess-1"},
    )
    assert r2.status_code == 200
    assert r2.json()["stored"] is True
    assert len(stored_turns) == 2

    # History read & delete
    hist = client.get(f"/api/cassie/chat?user_id={user.id}&session_id=sess-1", headers=headers)
    assert hist.status_code == 200
    assert len(hist.json()["history"]) == 2

    deleted = client.delete("/api/cassie/chat?session_id=sess-1", headers=headers)
    assert deleted.status_code == 200
    assert len(stored_turns) == 0


def test_privacy_export_contains_user_data(client, make_user, auth_headers, db_session):
    user = make_user("exporter", "exp@example.com")
    db_session.add(UserPrivacyPreference(user_id=user.id, cassie_memory_consent=True))
    db_session.commit()

    resp = client.get("/api/cassie/account/export", headers=auth_headers(user))
    assert resp.status_code == 200
    assert "attachment;" in resp.headers.get("Content-Disposition", "")
    data = resp.json()
    assert data["account"]["username"] == "exporter"
    assert "privacy_preferences" in data["backend_data"]


def test_delete_account_requires_confirmation_and_fail_closes_supabase(
    client, make_user, auth_headers, db_session, monkeypatch
):
    user = make_user("deluser", "del@example.com", password="DeletePass!2026")
    headers = auth_headers(user)

    bad_confirm = client.request(
        "DELETE",
        "/api/cassie/account",
        headers=headers,
        json={"confirm_text": "WRONG", "password": "DeletePass!2026"},
    )
    assert bad_confirm.status_code == 400

    # Link Supabase identity and simulate Supabase admin configured + failing -> must fail closed!
    sb_uid = uuid.uuid4()
    db_session.add(SupabaseIdentity(user_id=user.id, supabase_user_id=sb_uid))
    db_session.commit()

    monkeypatch.setattr("app.services.privacy_service.is_supabase_admin_configured", lambda: True)
    monkeypatch.setattr(
        "app.services.privacy_service.supabase_rest",
        lambda *args, **kwargs: (200, []),
    )
    monkeypatch.setattr(
        "app.services.privacy_service.supabase_auth_admin",
        lambda *args, **kwargs: (502, {"error": "upstream unavailable"}),
    )

    fail_closed = client.request(
        "DELETE",
        "/api/cassie/account",
        headers=headers,
        json={"confirm_text": "DELETE", "password": "DeletePass!2026"},
    )
    assert fail_closed.status_code == 502
    assert db_session.query(User).filter(User.id == user.id).first() is not None

    # When Supabase succeeds, local + Supabase deletion succeeds
    monkeypatch.setattr(
        "app.services.privacy_service.supabase_auth_admin",
        lambda *args, **kwargs: (200, {}),
    )
    ok = client.request(
        "DELETE",
        "/api/cassie/account",
        headers=headers,
        json={"confirm_text": "DELETE", "password": "DeletePass!2026"},
    )
    assert ok.status_code == 200
    assert ok.json()["deleted"] is True
    assert ok.json()["supabase_deleted"] is True
    assert db_session.query(User).filter(User.id == user.id).first() is None


def test_delete_account_cascades_personalization_and_anonymous_identity(
    client, make_user, auth_headers, db_session
):
    user = make_user("cascade_del", "cascadel@example.com", password="DeletePass!2026")
    db_session.add(
        AnonymousIdentity(
            user_id=user.id,
            avatar_style="cosmic",
        )
    )
    db_session.add(UserPersonalization(user_id=user.id, active_theme_id="cosmic"))
    db_session.add(MoodCheck(user_id=user.id, mood_level="good", mood_score=8))
    db_session.commit()

    resp = client.request(
        "DELETE",
        "/api/cassie/account",
        headers=auth_headers(user),
        json={"confirm_text": "DELETE", "password": "DeletePass!2026"},
    )
    assert resp.status_code == 200
    assert resp.json()["deleted"] is True
    assert db_session.query(User).filter(User.id == user.id).first() is None
    assert db_session.query(AnonymousIdentity).filter(AnonymousIdentity.user_id == user.id).first() is None
    assert db_session.query(UserPersonalization).filter(UserPersonalization.user_id == user.id).first() is None


def test_placeholder_detection_rejects_template_values(client, make_user, auth_headers, monkeypatch):
    assert is_real_config_value("") is False
    assert is_real_config_value("replace-with-your-openai-api-key") is False
    assert is_real_config_value("your-real-service-role-key") is False
    assert is_real_config_value("sk-your-openai-key") is False
    assert is_real_config_value("changeme_in_env") is False
    assert is_real_config_value("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.real") is True

    user = make_user("chat_cfg", "chatcfg@example.com")
    monkeypatch.setattr(settings, "OPENAI_API_KEY", "your-openai-key-placeholder")
    resp = client.post(
        "/api/cassie/chat",
        headers=auth_headers(user),
        json={"message": "Hello Cassie", "session_id": "cfg-1"},
    )
    assert resp.status_code == 503
