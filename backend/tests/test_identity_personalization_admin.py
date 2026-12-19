# Developer: Nawfal Aadil S (Co-Founder)
"""Tests for anonymous identity, personalization, personal legacy, admin/moderation, and crash/IDOR fixes."""

from __future__ import annotations

import uuid

from app.models.legacy import CommunityRitual, LegacyProject
from app.models.user import UserPrivacyPreference


def test_anonymous_identity_generation_check_and_isolation(client, make_user, auth_headers):
    gen = client.get("/api/cassie/identity/generate-username?count=5")
    assert gen.status_code == 200
    suggestions = gen.json()["suggestions"]
    assert len(suggestions) == 5
    assert len(set(s.lower() for s in suggestions)) == 5

    alice = make_user("CosmicPhoenix", "alice_secret@example.com")
    taken = client.get("/api/cassie/identity/check-username?username=cosmicphoenix")
    assert taken.status_code == 200
    assert taken.json()["available"] is False

    free = client.get("/api/cassie/identity/check-username?username=AstralVoyager77")
    assert free.status_code == 200
    assert free.json()["valid"] is True
    assert free.json()["available"] is True

    me_resp = client.get("/api/cassie/identity/me", headers=auth_headers(alice))
    assert me_resp.status_code == 200
    ident = me_resp.json()["identity"]
    assert ident["public_id"].startswith("hor_")
    assert ident["username"] == "CosmicPhoenix"
    assert "email" not in ident
    assert "user_id" not in ident
    assert "anonymity_notice" in ident

    patch = client.patch(
        "/api/cassie/identity/me",
        headers=auth_headers(alice),
        json={
            "username": "SilentRaven99",
            "avatar_style": "symbolic",
            "regenerate_avatar": True,
            "avatar_config": {"palette": "royal_amethyst", "frame": "crest", "emblem": "crown"},
            "legacy_title": "Keeper of Sparks",
        },
    )
    assert patch.status_code == 200
    updated = patch.json()["identity"]
    assert updated["username"] == "SilentRaven99"
    assert updated["avatar_style"] == "symbolic"
    assert updated["avatar_config"]["palette"] == "royal_amethyst"
    assert updated["legacy_title"] == "Keeper of Sparks"

    # Username cooldown blocks immediate second rename
    cooldown = client.patch(
        "/api/cassie/identity/me",
        headers=auth_headers(alice),
        json={"username": "AnotherName99"},
    )
    assert cooldown.status_code == 429

    # Public endpoint never exposes internal ID or email
    pub = client.get(f"/api/cassie/identity/public/{updated['public_id']}")
    assert pub.status_code == 200
    assert pub.json()["identity"]["username"] == "SilentRaven99"
    assert "email" not in pub.json()["identity"]
    assert "user_id" not in pub.json()["identity"]


def test_personalization_themes_colors_and_widget_layout_persistence(client, make_user, auth_headers):
    user = make_user("theme_tester", "tt@example.com")
    headers = auth_headers(user)

    init = client.get("/api/cassie/personalization/me", headers=headers)
    assert init.status_code == 200
    p = init.json()["personalization"]
    assert p["active_theme_id"] == "cosmic"
    assert len(p["dashboard_layout"]["widgets"]) == 10

    bad_hex = client.put(
        "/api/cassie/personalization/me",
        headers=headers,
        json={"custom_colors": {"primary": "not-a-hex"}},
    )
    assert bad_hex.status_code == 400

    save = client.put(
        "/api/cassie/personalization/me",
        headers=headers,
        json={
            "active_theme_id": "royal",
            "custom_colors": {
                "primary": "#D4AF37",
                "background": "#0B0C10",
                "card": "#141824",
                "text": "#F7F4EF",
            },
            "saved_themes": [
                {
                    "id": "my_gold",
                    "name": "Royal Gold",
                    "colors": {"primary": "#D4AF37", "background": "#0B0C10", "text": "#F7F4EF"},
                }
            ],
            "dashboard_layout": {
                "density": "compact",
                "navLayout": "top",
                "sidebarCollapsed": True,
                "widgets": [
                    {"id": "kingdom_progress", "visible": True, "size": "wide"},
                    {"id": "personal_legacy", "visible": False, "size": "compact"},
                ],
            },
        },
    )
    assert save.status_code == 200
    saved = save.json()["personalization"]
    assert saved["active_theme_id"] == "royal"
    assert saved["custom_colors"]["primary"] == "#D4AF37"
    assert saved["contrast"]["wcag_aa_ok"] is True
    assert saved["dashboard_layout"]["density"] == "compact"
    assert saved["dashboard_layout"]["widgets"][0]["id"] == "kingdom_progress"

    # Reset restores defaults
    rst = client.post("/api/cassie/personalization/reset", headers=headers, json={"scope": "all"})
    assert rst.status_code == 200
    assert rst.json()["personalization"]["active_theme_id"] == "cosmic"
    assert rst.json()["personalization"]["dashboard_layout"]["density"] == "comfortable"


def test_personal_legacy_overview_and_idor_privacy_fixes(client, make_user, auth_headers, db_session):
    alice = make_user("legacy_alice", "la@example.com")
    bob = make_user("legacy_bob", "lb@example.com")

    db_session.add(UserPrivacyPreference(user_id=alice.id, is_private=True))
    priv_proj = LegacyProject(
        creator_id=alice.id,
        title="Secret Archive",
        description="Private project",
        project_type="knowledge",
        is_public=False,
    )
    ritual = CommunityRitual(
        title="Evening Lantern Circle",
        description="Quiet reflection",
        ritual_type="reflection",
        frequency="weekly",
        purpose="Connection",
        meaning="Shared quiet reflection",
        organizer_id=alice.id,
        is_tradition=True,
    )
    db_session.add_all([priv_proj, ritual])
    db_session.commit()

    ov = client.get("/api/cassie/legacy/overview", headers=auth_headers(alice))
    assert ov.status_code == 200
    ov_data = ov.json()
    assert ov_data["metrics"]["legacy_projects_count"] == 1
    assert ov_data["progression"]["current_tier"]["title"]

    # Bob cannot read Alice's private LegacyProject (IDOR fix)
    idor = client.get(f"/api/cassie/legacy-projects/{priv_proj.id}", headers=auth_headers(bob))
    assert idor.status_code == 403

    # living-places should not crash on CommunityRitual.is_active (regression fix)
    places = client.get(f"/api/cassie/living-places/{alice.id}", headers=auth_headers(alice))
    assert places.status_code == 200
    assert any(p["type"] == "ritual_space" for p in places.json()["places"])

    # evolution-status reports on_demand instead of fabricated future timestamp
    evo = client.get("/api/cassie/evolution-status", headers=auth_headers(alice))
    assert evo.status_code == 200
    assert evo.json()["evolution_frequency"] == "on_demand"


def test_admin_overview_privacy_users_moderation_and_audit(client, make_user, auth_headers):
    member = make_user("regular_member", "secret_member@example.com")
    reporter = make_user("reporter_member", "rep@example.com")
    admin = make_user("super_admin", "sa@example.com", roles=["admin"], is_superuser=True)
    admin_h = auth_headers(admin, roles=["admin"], mfa=True)

    # Regular user blocked from admin overview & moderation queue
    assert client.get("/api/cassie/admin/overview", headers=auth_headers(member)).status_code == 403
    assert client.get("/api/cassie/admin/moderation", headers=auth_headers(member)).status_code == 403

    # Member submits moderation report
    rep = client.post(
        "/api/cassie/admin/moderation",
        headers=auth_headers(reporter),
        json={
            "target_type": "post",
            "target_id": str(uuid.uuid4()),
            "reported_user_identifier": member.username,
            "reason": "Harassment",
            "details": "Hostile language",
        },
    )
    assert rep.status_code == 201
    case_id = rep.json()["case"]["id"]

    # Overview returns real DB counts
    ov = client.get("/api/cassie/admin/overview", headers=admin_h)
    assert ov.status_code == 200
    assert ov.json()["metrics"]["total_accounts"] == 3
    assert ov.json()["metrics"]["pending_moderation_cases"] == 1
    assert len(ov.json()["trends"]) == 7

    # Admin users listing never leaks member email
    users_resp = client.get("/api/cassie/admin/users", headers=admin_h)
    assert users_resp.status_code == 200
    for u in users_resp.json()["users"]:
        assert "email" not in u
        assert u["public_id"].startswith("hor_")

    # Moderator transitions case: pending -> reviewing -> actioned
    rev = client.patch(
        f"/api/cassie/admin/moderation/{case_id}",
        headers=admin_h,
        json={"status": "reviewing", "moderator_notes": "Investigating post."},
    )
    assert rev.status_code == 200
    assert rev.json()["case"]["status"] == "reviewing"

    act = client.patch(
        f"/api/cassie/admin/moderation/{case_id}",
        headers=admin_h,
        json={"status": "actioned", "action_taken": "content_removed", "moderator_notes": "Removed."},
    )
    assert act.status_code == 200
    assert act.json()["case"]["status"] == "actioned"

    # Affected user can submit appeal
    appeal = client.post(
        f"/api/cassie/admin/moderation/{case_id}/appeal",
        headers=auth_headers(member),
        json={"appeal_text": "Context was misunderstood."},
    )
    assert appeal.status_code == 200
    assert appeal.json()["case"]["status"] == "appealed"
    assert appeal.json()["case"]["appeal_status"] == "pending"

    # Suspend & reactivate user by public_id records audit logs
    member_pub = next(u["public_id"] for u in users_resp.json()["users"] if u["username"] == "regular_member")
    susp = client.post(
        f"/api/cassie/admin/users/{member_pub}/suspend",
        headers=admin_h,
        json={"reason": "Policy violation", "permanent": False},
    )
    assert susp.status_code == 200
    assert susp.json()["banned"] is True

    react = client.post(f"/api/cassie/admin/users/{member_pub}/reactivate", headers=admin_h)
    assert react.status_code == 200
    assert react.json()["banned"] is False

    logs = client.get("/api/cassie/admin/audit-logs", headers=admin_h)
    assert logs.status_code == 200
    actions = [entry["action"] for entry in logs.json()["admin_logs"]]
    assert "user_suspended" in actions
    assert "user_reactivated" in actions
    assert "moderation_actioned" in actions
