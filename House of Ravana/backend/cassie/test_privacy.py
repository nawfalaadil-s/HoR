"""Automated tests for Phase 2 privacy, data export, verified deletion, and Cassie AI boundaries."""

import json
import uuid
from unittest.mock import patch

from django.contrib.auth.models import User
from django.test import TestCase, override_settings
from django.utils import timezone

from cassie.auth import JWTManager
from cassie.models import (
    Guild,
    GuildMembership,
    HiddenDiscovery,
    LivingMemory,
    Relationship,
    Skill,
    SupabaseIdentity,
    UserPrivacyPreference,
    WisdomTeaching,
)
from cassie.views import SYSTEM_PROMPT


@override_settings(DEBUG=False, ALLOW_LOCAL_DJANGO_AUTH=True)
class PrivacyExportDeletionTests(TestCase):
    def setUp(self):
        self.user_a = User.objects.create_user(
            username="alice_priv",
            email="alice@example.com",
            password="Str0ng!Password#1",
        )
        self.user_b = User.objects.create_user(
            username="bob_priv",
            email="bob@example.com",
            password="Str0ng!Password#2",
        )
        self.other = User.objects.create_user(
            username="charlie_priv",
            email="charlie@example.com",
            password="Str0ng!Password#3",
        )
        self.token_a = JWTManager.create_access_token(self.user_a.id, self.user_a.username, ["user"])
        self.token_b = JWTManager.create_access_token(self.user_b.id, self.user_b.username, ["user"])

    def _auth_headers(self, token: str) -> dict[str, str]:
        return {"HTTP_AUTHORIZATION": f"Bearer {token}"}

    def test_privacy_preferences_get_and_patch_validation(self):
        resp = self.client.get("/api/cassie/privacy/preferences", **self._auth_headers(self.token_a))
        self.assertEqual(resp.status_code, 200)
        prefs = resp.json()["preferences"]
        self.assertFalse(prefs["is_private"])
        self.assertEqual(prefs["allow_messages_from"], "everyone")
        self.assertFalse(prefs["cassie_memory_consent"])
        self.assertEqual(prefs["cassie_retention_days"], 30)

        bad_policy = self.client.patch(
            "/api/cassie/privacy/preferences",
            data=json.dumps({"allow_messages_from": "strangers"}),
            content_type="application/json",
            **self._auth_headers(self.token_a),
        )
        self.assertEqual(bad_policy.status_code, 400)

        bad_retention = self.client.patch(
            "/api/cassie/privacy/preferences",
            data=json.dumps({"cassie_retention_days": 999}),
            content_type="application/json",
            **self._auth_headers(self.token_a),
        )
        self.assertEqual(bad_retention.status_code, 400)

        good = self.client.patch(
            "/api/cassie/privacy/preferences",
            data=json.dumps({
                "is_private": True,
                "allow_messages_from": "friends",
                "cassie_memory_consent": True,
                "cassie_retention_days": 90,
                "ai_provider_disclosure_accepted": True,
            }),
            content_type="application/json",
            **self._auth_headers(self.token_a),
        )
        self.assertEqual(good.status_code, 200)
        updated = good.json()["preferences"]
        self.assertTrue(updated["is_private"])
        self.assertEqual(updated["allow_messages_from"], "friends")
        self.assertTrue(updated["cassie_memory_consent"])
        self.assertEqual(updated["cassie_retention_days"], 90)
        self.assertTrue(updated["ai_provider_disclosure_accepted"])

    def test_data_export_isolated_to_authenticated_user(self):
        LivingMemory.objects.create(
            user=self.user_a,
            memory_type="milestone_celebration",
            title="Alice Private Memory",
            description="Alice only",
            occurred_at=timezone.now(),
        )
        LivingMemory.objects.create(
            user=self.user_b,
            memory_type="milestone_celebration",
            title="Bob Secret Memory",
            description="Never leak to Alice",
            occurred_at=timezone.now(),
        )
        Relationship.objects.create(
            user_a=self.user_b,
            user_b=self.other,
            relationship_type="close_friend",
        )

        resp = self.client.get("/api/cassie/account/export", **self._auth_headers(self.token_a))
        self.assertEqual(resp.status_code, 200)
        self.assertIn("attachment; filename=", resp["Content-Disposition"])
        payload = resp.json()
        self.assertEqual(payload["account"]["username"], "alice_priv")
        titles = [m["title"] for m in payload["django_data"]["memories"]]
        self.assertEqual(titles, ["Alice Private Memory"])
        self.assertEqual(payload["django_data"]["relationships"], [])

    def test_account_deletion_requires_confirmation_and_password(self):
        no_confirm = self.client.post(
            "/api/cassie/account/delete",
            data=json.dumps({"confirm_text": "NO", "password": "Str0ng!Password#1"}),
            content_type="application/json",
            **self._auth_headers(self.token_a),
        )
        self.assertEqual(no_confirm.status_code, 400)

        wrong_pw = self.client.post(
            "/api/cassie/account/delete",
            data=json.dumps({"confirm_text": "DELETE", "password": "wrong-password"}),
            content_type="application/json",
            **self._auth_headers(self.token_a),
        )
        self.assertEqual(wrong_pw.status_code, 403)
        self.assertTrue(User.objects.filter(pk=self.user_a.pk).exists())

    def test_account_deletion_fails_closed_if_supabase_auth_delete_fails(self):
        sb_uid = uuid.uuid4()
        SupabaseIdentity.objects.create(
            user=self.user_a,
            supabase_user_id=sb_uid,
            email=self.user_a.email,
        )
        with (
            patch("cassie.privacy_views.is_supabase_admin_configured", return_value=True),
            patch("cassie.privacy_views.supabase_rest", return_value=(200, [])),
            patch("cassie.privacy_views.supabase_auth_admin", return_value=(500, {"error": "down"})),
        ):
            resp = self.client.post(
                "/api/cassie/account/delete",
                data=json.dumps({"confirm_text": "DELETE", "password": "Str0ng!Password#1"}),
                content_type="application/json",
                **self._auth_headers(self.token_a),
            )

        self.assertEqual(resp.status_code, 502)
        self.assertTrue(User.objects.filter(pk=self.user_a.pk).exists())

    def test_account_deletion_cleans_both_stores_revokes_tokens_and_transfers_guild(self):
        sb_uid = uuid.uuid4()
        SupabaseIdentity.objects.create(
            user=self.user_a,
            supabase_user_id=sb_uid,
            email=self.user_a.email,
        )
        guild = Guild.objects.create(
            name="Writers Guild",
            slug="writers-guild",
            guild_type="creators",
            description="Guild desc",
            purpose="Write together",
            founder=self.user_a,
        )
        GuildMembership.objects.create(guild=guild, user=self.user_a, role="leader")
        GuildMembership.objects.create(guild=guild, user=self.user_b, role="member")
        refresh_token = JWTManager.create_refresh_token(self.user_a.id)

        with (
            patch("cassie.privacy_views.is_supabase_admin_configured", return_value=True),
            patch("cassie.privacy_views.supabase_rest", return_value=(204, [])) as mock_rest,
            patch("cassie.privacy_views.supabase_auth_admin", return_value=(200, {})) as mock_auth,
        ):
            resp = self.client.post(
                "/api/cassie/account/delete",
                data=json.dumps({"confirm_text": "DELETE", "password": "Str0ng!Password#1"}),
                content_type="application/json",
                **self._auth_headers(self.token_a),
            )

        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertTrue(body["deleted"])
        self.assertTrue(body["django_deleted"])
        self.assertTrue(body["supabase_deleted"])
        self.assertFalse(User.objects.filter(pk=self.user_a.pk).exists())
        mock_auth.assert_called_once_with("DELETE", f"users/{sb_uid}")
        self.assertGreater(mock_rest.call_count, 10)
        self.assertIsNone(JWTManager.refresh_access_token(refresh_token))

        guild.refresh_from_db()
        self.assertEqual(guild.founder_id, self.user_b.pk)

    def test_cassie_memory_consent_and_delete_history(self):
        sb_uid = uuid.uuid4()
        SupabaseIdentity.objects.create(
            user=self.user_a,
            supabase_user_id=sb_uid,
            email=self.user_a.email,
        )
        UserPrivacyPreference.objects.create(
            user=self.user_a,
            cassie_memory_consent=False,
            cassie_retention_days=14,
        )

        with (
            patch("cassie.views.OPENAI_API_KEY", "test-key"),
            patch("cassie.views._openai_chat", return_value="Hello citizen!"),
            patch("cassie.views._save_message") as mock_save,
        ):
            res = self.client.post(
                "/api/cassie/chat",
                data=json.dumps({"message": "Hi Cassie", "session_id": "sess-1"}),
                content_type="application/json",
                **self._auth_headers(self.token_a),
            )
        self.assertEqual(res.status_code, 200)
        self.assertFalse(res.json()["stored"])
        mock_save.assert_not_called()

        with patch("cassie.views.supabase_rest", return_value=(204, [])) as mock_rest:
            del_res = self.client.delete(
                "/api/cassie/chat?session_id=sess-1",
                **self._auth_headers(self.token_a),
            )
        self.assertEqual(del_res.status_code, 200)
        self.assertTrue(del_res.json()["deleted"])
        mock_rest.assert_called_once()
        self.assertIn("cassie_chats", mock_rest.call_args[0][1])

    def test_cassie_system_prompt_has_non_clinical_and_crisis_boundaries(self):
        self.assertIn("NOT a licensed doctor", SYSTEM_PROMPT)
        self.assertIn("therapist", SYSTEM_PROMPT)
        self.assertIn("OpenAI", SYSTEM_PROMPT)
        self.assertIn("Tele-MANAS", SYSTEM_PROMPT)

    def test_health_check_and_paginated_catalog_endpoints(self):
        HiddenDiscovery.objects.create(
            name="D1", discovery_type="secret_place", rarity="common", description="Desc 1", lore="Lore 1"
        )
        HiddenDiscovery.objects.create(
            name="D2", discovery_type="secret_place", rarity="rare", description="Desc 2", lore="Lore 2"
        )
        WisdomTeaching.objects.create(
            teacher=self.user_a, title="W1", description="D1", teaching_type="life_lesson", content="C1"
        )
        WisdomTeaching.objects.create(
            teacher=self.user_a, title="W2", description="D2", teaching_type="life_lesson", content="C2"
        )
        Skill.objects.create(name="Python", description="Code", category="technical", difficulty="beginner")
        Skill.objects.create(name="Design", description="Art", category="creative", difficulty="beginner")

        live = self.client.get("/api/cassie/health/alive")
        self.assertEqual(live.status_code, 200)

        for url, key in (
            ("/api/cassie/discoveries?limit=1&offset=0", "discoveries"),
            ("/api/cassie/wisdom-teachings?limit=1&offset=0", "wisdom_teachings"),
            ("/api/cassie/skills?limit=1&offset=0", "skills"),
        ):
            res = self.client.get(url, **self._auth_headers(self.token_a))
            self.assertEqual(res.status_code, 200)
            body = res.json()
            self.assertEqual(body["count"], 1)
            self.assertEqual(body["limit"], 1)
            self.assertGreaterEqual(body["total"], 2)
            self.assertEqual(len(body[key]), 1)
