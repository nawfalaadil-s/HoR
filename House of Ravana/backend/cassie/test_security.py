import uuid
from datetime import datetime

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.cache import cache
from django.test import TestCase, override_settings

from .auth import JWTManager
from .models import (
    CouncilMember,
    Guild,
    Kingdom,
    QuestTemplate,
    Relationship,
    SupabaseIdentity,
    UserQuest,
)

User = get_user_model()


class AuthorizationAndIDORTests(TestCase):
    def setUp(self):
        cache.clear()
        self.user_a = User.objects.create_user(username="alice_sec", password="StrongPassword123!")
        self.user_b = User.objects.create_user(username="bob_sec", password="StrongPassword123!")
        self.user_c = User.objects.create_user(username="charlie_sec", password="StrongPassword123!")

        self.mod_user = User.objects.create_user(username="mod_sec", password="StrongPassword123!")
        mod_group, _ = Group.objects.get_or_create(name="moderator")
        self.mod_user.groups.add(mod_group)

        self.council_user = User.objects.create_user(username="council_sec", password="StrongPassword123!")
        CouncilMember.objects.create(user=self.council_user, role="steward", is_active=True)

        self.admin_user = User.objects.create_user(username="admin_sec", password="StrongPassword123!", is_staff=True)
        admin_group, _ = Group.objects.get_or_create(name="admin")
        self.admin_user.groups.add(admin_group)

        self.token_a = JWTManager.create_access_token(self.user_a.id, self.user_a.username, ["user"])
        self.token_b = JWTManager.create_access_token(self.user_b.id, self.user_b.username, ["user"])
        self.token_c = JWTManager.create_access_token(self.user_c.id, self.user_c.username, ["user"])
        self.token_mod = JWTManager.create_access_token(self.mod_user.id, self.mod_user.username, ["moderator"])
        self.token_council = JWTManager.create_access_token(self.council_user.id, self.council_user.username, ["council"])
        self.token_admin = JWTManager.create_access_token(self.admin_user.id, self.admin_user.username, ["admin"])

        self.kingdom = Kingdom.objects.create(name="House of Ravana", description="Test")
        self.relationship = Relationship.objects.create(
            user_a=self.user_a,
            user_b=self.user_b,
            relationship_type="friendship",
        )

    def _auth(self, token: str) -> dict:
        return {"HTTP_AUTHORIZATION": f"Bearer {token}"}

    def test_normal_user_blocked_from_global_kingdom_mutations(self):
        # PATCH /kingdom/update -> 403 for user, moderator, and council; 200 for admin
        for token in (self.token_a, self.token_mod, self.token_council):
            resp = self.client.patch(
                "/api/cassie/kingdom/update",
                {"world_mood": "chaotic"},
                content_type="application/json",
                **self._auth(token),
            )
            self.assertEqual(resp.status_code, 403)

        admin_resp = self.client.patch(
            "/api/cassie/kingdom/update",
            {"world_mood": "serene"},
            content_type="application/json",
            **self._auth(self.token_admin),
        )
        self.assertEqual(admin_resp.status_code, 200)

        # POST /evolve-kingdom -> 403 for non-admin, 200 for admin
        for token in (self.token_a, self.token_mod, self.token_council):
            resp = self.client.post("/api/cassie/evolve-kingdom", {}, content_type="application/json", **self._auth(token))
            self.assertEqual(resp.status_code, 403)
        self.assertEqual(
            self.client.post("/api/cassie/evolve-kingdom", {}, content_type="application/json", **self._auth(self.token_admin)).status_code,
            200,
        )

    def test_council_and_moderator_permissions_are_separated(self):
        # Council CAN create seasons/world events; moderator and normal user CANNOT
        season_payload = {
            "season_type": "spring",
            "year": 1,
            "title": "Dawn of Renewal",
            "description": "Spring season",
        }
        self.assertEqual(
            self.client.post("/api/cassie/seasons", season_payload, content_type="application/json", **self._auth(self.token_a)).status_code,
            403,
        )
        self.assertEqual(
            self.client.post("/api/cassie/seasons", season_payload, content_type="application/json", **self._auth(self.token_mod)).status_code,
            403,
        )
        self.assertEqual(
            self.client.post("/api/cassie/seasons", season_payload, content_type="application/json", **self._auth(self.token_council)).status_code,
            201,
        )

        # Council CANNOT access admin/moderation endpoints; moderator CAN access users list, NOT role assignment
        self.assertEqual(
            self.client.get("/api/cassie/admin/users", **self._auth(self.token_council)).status_code,
            403,
        )
        self.assertEqual(
            self.client.get("/api/cassie/admin/users", **self._auth(self.token_mod)).status_code,
            200,
        )
        self.assertEqual(
            self.client.post(
                f"/api/cassie/admin/users/{self.user_a.id}/role",
                {"role": "admin", "action": "grant"},
                content_type="application/json",
                **self._auth(self.token_mod),
            ).status_code,
            403,
        )

    def test_relationship_detail_and_subresource_idor_blocked(self):
        rel_id = str(self.relationship.id)

        # User C (not part of A<->B relationship) gets 403 on relationship_detail and all sub-resources
        self.assertEqual(
            self.client.patch(
                f"/api/cassie/relationships/{rel_id}",
                {"is_mutual": True},
                content_type="application/json",
                **self._auth(self.token_c),
            ).status_code,
            403,
        )
        self.assertEqual(
            self.client.get(f"/api/cassie/trust-levels?relationship_id={rel_id}", **self._auth(self.token_c)).status_code,
            403,
        )
        self.assertEqual(
            self.client.post(
                "/api/cassie/trust-levels",
                {"relationship_id": rel_id, "trust_score": 99},
                content_type="application/json",
                **self._auth(self.token_c),
            ).status_code,
            403,
        )
        self.assertEqual(
            self.client.get(f"/api/cassie/relationship-memories?relationship_id={rel_id}", **self._auth(self.token_c)).status_code,
            403,
        )
        self.assertEqual(
            self.client.get(f"/api/cassie/relationship-milestones?relationship_id={rel_id}", **self._auth(self.token_c)).status_code,
            403,
        )
        self.assertEqual(
            self.client.get(f"/api/cassie/shared-quests?relationship_id={rel_id}", **self._auth(self.token_c)).status_code,
            403,
        )

        # User A (a participant) CAN read/update
        self.assertEqual(
            self.client.get(f"/api/cassie/trust-levels?relationship_id={rel_id}", **self._auth(self.token_a)).status_code,
            200,
        )

    def test_guild_impersonation_and_unauthorized_edit_blocked(self):
        # User A cannot create a guild claiming founder_id = user_b
        spoof = self.client.post(
            "/api/cassie/guilds",
            {
                "name": "Spoof Guild",
                "slug": "spoof-guild",
                "guild_type": "creative",
                "description": "Test",
                "purpose": "Test",
                "founder_id": self.user_b.id,
            },
            content_type="application/json",
            **self._auth(self.token_a),
        )
        self.assertEqual(spoof.status_code, 403)

        # User A creates own guild; lookup works by both slug and UUID
        created = self.client.post(
            "/api/cassie/guilds",
            {
                "name": "Builders Guild",
                "slug": "builders-guild",
                "guild_type": "creative",
                "description": "Build real things",
                "purpose": "Collaboration",
            },
            content_type="application/json",
            **self._auth(self.token_a),
        )
        self.assertEqual(created.status_code, 201)
        guild_id = created.json()["guild"]["id"]

        self.assertEqual(self.client.get("/api/cassie/guilds/builders-guild", **self._auth(self.token_b)).status_code, 200)
        self.assertEqual(self.client.get(f"/api/cassie/guilds/{guild_id}", **self._auth(self.token_b)).status_code, 200)

        # User B cannot PATCH User A's guild
        self.assertEqual(
            self.client.patch(
                f"/api/cassie/guilds/{guild_id}",
                {"description": "Hijacked"},
                content_type="application/json",
                **self._auth(self.token_b),
            ).status_code,
            403,
        )

    def test_banned_user_jwt_rejected_and_tokens_revoked(self):
        refresh_b = JWTManager.create_refresh_token(self.user_b.id)
        ban_resp = self.client.post(
            f"/api/cassie/admin/users/{self.user_b.id}/ban",
            {"reason": "Abuse", "permanent": True},
            content_type="application/json",
            **self._auth(self.token_admin),
        )
        self.assertEqual(ban_resp.status_code, 200)

        # Existing access JWT for user_b is immediately rejected with 403
        blocked = self.client.get("/api/cassie/kingdom", **self._auth(self.token_b))
        self.assertEqual(blocked.status_code, 403)

        # Refresh token was revoked
        refresh_resp = self.client.post(
            "/api/cassie/auth/refresh",
            {"refresh_token": refresh_b},
            content_type="application/json",
        )
        self.assertEqual(refresh_resp.status_code, 401)

    def test_quest_completion_requires_objectives_and_is_atomic(self):
        template = QuestTemplate.objects.create(
            name="Verify Objectives Quest",
            quest_type="daily",
            category="creating",
            difficulty="easy",
            description_template="Test quest",
            objectives=[{"id": "step1", "title": "Complete step 1"}],
            xp_reward=50,
            contribution_points=10,
        )
        uq = UserQuest.objects.create(
            user=self.user_a,
            quest_template=template,
            status="in_progress",
            objectives_progress={},
            started_at=datetime.now(),
        )

        # Cannot complete before objective progress is marked done
        early = self.client.post(
            f"/api/cassie/quests/{uq.id}/complete",
            {},
            content_type="application/json",
            **self._auth(self.token_a),
        )
        self.assertEqual(early.status_code, 400)

        # User B cannot complete User A's quest
        self.assertEqual(
            self.client.post(
                f"/api/cassie/quests/{uq.id}/complete",
                {},
                content_type="application/json",
                **self._auth(self.token_b),
            ).status_code,
            403,
        )

        # Mark objective complete, then complete quest
        prog = self.client.patch(
            f"/api/cassie/quests/{uq.id}/progress",
            {"objectives_progress": {"step1": {"completed": True}}},
            content_type="application/json",
            **self._auth(self.token_a),
        )
        self.assertEqual(prog.status_code, 200)

        done = self.client.post(
            f"/api/cassie/quests/{uq.id}/complete",
            {"reflection": "Finished!"},
            content_type="application/json",
            **self._auth(self.token_a),
        )
        self.assertEqual(done.status_code, 200)
        self.assertEqual(done.json()["completion"]["xp_awarded"], 50)

    def test_weak_password_rejected_and_login_throttled(self):
        weak = self.client.post(
            "/api/cassie/auth/register",
            {"username": "weakuser1", "email": "weak@example.com", "password": "password123"},
            content_type="application/json",
        )
        self.assertEqual(weak.status_code, 400)

        # 5 failed logins trigger 429 on 6th attempt
        for _ in range(5):
            r = self.client.post(
                "/api/cassie/auth/login",
                {"username": "alice_sec", "password": "WrongPassword!"},
                content_type="application/json",
            )
            self.assertEqual(r.status_code, 401)
        throttled = self.client.post(
            "/api/cassie/auth/login",
            {"username": "alice_sec", "password": "WrongPassword!"},
            content_type="application/json",
        )
        self.assertEqual(throttled.status_code, 429)

    @override_settings(REQUIRE_ADMIN_MFA=True)
    def test_admin_supabase_token_without_aal2_rejected(self):
        sb_uid = uuid.uuid4()
        SupabaseIdentity.objects.create(supabase_user_id=sb_uid, user=self.admin_user, email="admin@example.com")
        # Simulate middleware-attached Supabase JWT without aal2
        factory_req = self.client.get(
            "/api/cassie/admin/audit-logs",
            **self._auth(self.token_admin),
        )
        # Local JWT still passes; test Supabase auth_payload without aal2 directly via view/middleware
        from django.test import RequestFactory
        from .admin_views import admin_audit_logs

        rf = RequestFactory()
        req = rf.get("/api/cassie/admin/audit-logs")
        req.user = self.admin_user
        req.auth_payload = {"type": "supabase_access", "aal": "aal1", "supabase_user_id": str(sb_uid)}
        resp = admin_audit_logs(req)
        self.assertEqual(resp.status_code, 403)

        req.auth_payload["aal"] = "aal2"
        resp_ok = admin_audit_logs(req)
        self.assertEqual(resp_ok.status_code, 200)
        self.assertEqual(factory_req.status_code, 200)
