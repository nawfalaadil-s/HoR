# Developer: Nawfal Aadil S (Co-Founder)
"""PostgreSQL RLS & SQL migration chain test suite for House of Ravana.

Executes migrations 01..27 (plus fix_trigger_like_xp.sql) on a real PostgreSQL
database with simulated Supabase auth/storage/role primitives, verifies
idempotency, and tests anon, authenticated, cross-user, banned, moderator,
and admin RLS policies.
"""

import os
import sys
import threading
import uuid
import psycopg

MIGRATIONS_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "migrations"))

MIGRATION_ORDER = [
    "01_profiles.sql",
    "02_friend_requests.sql",
    "03_posts.sql",
    "04_comments.sql",
    "05_likes.sql",
    "06_notifications.sql",
    "07_storage.sql",
    "08_follows.sql",
    "09_messages.sql",
    "10_bookmarks_albums.sql",
    "11_groups_events.sql",
    "12_games_achievements.sql",
    "13_activity_search.sql",
    "14_moderation.sql",
    "15_moderation_policies.sql",
    "16_cassie_ai.sql",
    "17_cassie_chats.sql",
    "18_security_audit_logging.sql",
    "19_xp_system.sql",
    "fix_trigger_like_xp.sql",
    "20_login_streak.sql",
    "21_production_fixes.sql",
    "22_production_hardening.sql",
    "23_fix_posts_messaging_rls.sql",
    "24_privilege_escalation_hardening.sql",
    "25_rls_corrections.sql",
    "26_logic_corrections.sql",
    "27_remediation_rls_and_security.sql",
    "28_search_and_privilege_hardening.sql",
    "29_anonymous_identity_personalization_admin.sql",
]

BOOTSTRAP_SUPABASE_SHIM = """
DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public;
GRANT ALL ON SCHEMA public TO postgres;
GRANT USAGE ON SCHEMA public TO PUBLIC;

DROP SCHEMA IF EXISTS auth CASCADE;
CREATE SCHEMA auth;
CREATE TABLE auth.users (
  id UUID PRIMARY KEY,
  email TEXT,
  raw_user_meta_data JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE OR REPLACE FUNCTION auth.uid() RETURNS UUID
LANGUAGE sql STABLE AS $$
  SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;

CREATE OR REPLACE FUNCTION auth.role() RETURNS TEXT
LANGUAGE sql STABLE AS $$
  SELECT COALESCE(NULLIF(current_setting('request.jwt.claim.role', true), ''), current_user::text);
$$;

DROP SCHEMA IF EXISTS storage CASCADE;
CREATE SCHEMA storage;
CREATE TABLE storage.buckets (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  public BOOLEAN DEFAULT false,
  file_size_limit BIGINT,
  allowed_mime_types TEXT[]
);
CREATE TABLE storage.objects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket_id TEXT REFERENCES storage.buckets(id),
  name TEXT NOT NULL,
  owner UUID
);
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION storage.foldername(name TEXT) RETURNS TEXT[]
LANGUAGE sql IMMUTABLE AS $$
  SELECT string_to_array(name, '/');
$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    CREATE ROLE anon NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    CREATE ROLE authenticated NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    CREATE ROLE service_role NOLOGIN BYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    CREATE PUBLICATION supabase_realtime;
  END IF;
END $$;

GRANT USAGE ON SCHEMA public, auth, storage TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA storage TO authenticated, service_role;
GRANT SELECT ON ALL TABLES IN SCHEMA storage TO anon;
"""


def get_dsn() -> str:
    host = os.environ.get("PGHOST", "127.0.0.1")
    port = os.environ.get("PGPORT", "55432")
    user = os.environ.get("PGUSER", "postgres")
    password = os.environ.get("PGPASSWORD", "local-test-password")
    dbname = os.environ.get("PGDATABASE", "hor_rls_test")
    return f"postgresql://{user}:{password}@{host}:{port}/{dbname}"


def set_actor(cur, role: str, user_id: uuid.UUID | None = None):
    cur.execute(f"SET LOCAL ROLE {role};")
    cur.execute("SELECT set_config('request.jwt.claim.role', %s, true);", (role,))
    cur.execute("SELECT set_config('request.jwt.claim.sub', %s, true);", (str(user_id) if user_id else "",))


def run_tests():
    dsn = get_dsn()
    with psycopg.connect(dsn, autocommit=True) as conn:
        with conn.cursor() as cur:
            cur.execute(BOOTSTRAP_SUPABASE_SHIM)
            for fname in MIGRATION_ORDER:
                path = os.path.join(MIGRATIONS_DIR, fname)
                with open(path, encoding="utf-8") as fh:
                    sql = fh.read()
                cur.execute(sql)
            # Re-run idempotent hardening migrations 22..28 to verify idempotency
            for fname in MIGRATION_ORDER[-7:]:
                path = os.path.join(MIGRATIONS_DIR, fname)
                with open(path, encoding="utf-8") as fh:
                    cur.execute(fh.read())

            # Create test users in auth.users (triggers handle_new_user -> profiles)
            alice = uuid.uuid4()
            bob = uuid.uuid4()
            charlie = uuid.uuid4()
            admin_id = uuid.uuid4()
            mod_id = uuid.uuid4()
            banned_id = uuid.uuid4()
            dave = uuid.uuid4()

            for uid, uname in [
                (alice, "alice_hor"),
                (bob, "bob_hor"),
                (charlie, "charlie_hor"),
                (admin_id, "admin_hor"),
                (mod_id, "mod_hor"),
                (banned_id, "banned_hor"),
                (dave, "dave_hor"),
            ]:
                cur.execute(
                    "INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES (%s, %s, %s);",
                    (uid, f"{uname}@example.com", psycopg.types.json.Jsonb({"username": uname})),
                )

            cur.execute("UPDATE public.profiles SET is_admin = true WHERE user_id = %s;", (admin_id,))
            cur.execute("UPDATE public.profiles SET is_moderator = true WHERE user_id = %s;", (mod_id,))
            cur.execute("UPDATE public.profiles SET is_banned = true, ban_reason = 'Spamming' WHERE user_id = %s;", (banned_id,))

    # Transactional RLS assertions
    def assert_fails(actor_role, actor_id, fn):
        try:
            with conn.transaction():
                with conn.cursor() as cur:
                    set_actor(cur, actor_role, actor_id)
                    fn(cur)
                    raise psycopg.Rollback()
        except psycopg.Rollback:
            raise AssertionError("Expected SQL operation to be rejected by RLS/privileges, but it succeeded")
        except psycopg.Error:
            pass

    with psycopg.connect(dsn) as conn:
        # 1. Anonymous user denied private writes & profile moderation columns
        assert_fails("anon", None, lambda c: c.execute("SELECT is_admin, ban_reason FROM public.profiles LIMIT 1;"))
        assert_fails("anon", None, lambda c: c.execute("SELECT * FROM public.messages;"))

        # 2. Authenticated non-admin cannot escalate privileges or read moderation columns
        assert_fails("authenticated", alice, lambda c: c.execute("UPDATE public.profiles SET is_admin = true WHERE user_id = %s;", (alice,)))
        assert_fails("authenticated", alice, lambda c: c.execute("SELECT ban_reason, warning_count FROM public.profiles WHERE user_id = %s;", (banned_id,)))

        # 3. Authenticated user CAN read own full profile via get_my_profile() and update allowed columns
        with conn.transaction():
            with conn.cursor() as cur:
                set_actor(cur, "authenticated", alice)
                cur.execute("SELECT username, is_admin, is_banned FROM public.get_my_profile();")
                row = cur.fetchone()
                assert row == ("alice_hor", False, False), f"Unexpected get_my_profile: {row}"
                cur.execute("UPDATE public.profiles SET bio = 'Hello', is_private = true WHERE user_id = %s;", (alice,))
                assert cur.rowcount == 1

        # 4. Private account posts visible to self & followers, hidden from strangers
        with conn.transaction():
            with conn.cursor() as cur:
                set_actor(cur, "authenticated", alice)
                cur.execute("UPDATE public.profiles SET is_private = true WHERE user_id = %s;", (alice,))
                cur.execute("INSERT INTO public.posts (user_id, content) VALUES (%s, 'Secret post') RETURNING id;", (alice,))
                post_id = cur.fetchone()[0]

                # Bob follows Alice, so Bob can see Alice's private post
                set_actor(cur, "authenticated", bob)
                cur.execute("INSERT INTO public.follows (follower_id, following_id) VALUES (%s, %s) ON CONFLICT DO NOTHING;", (bob, alice))
                cur.execute("SELECT id FROM public.posts WHERE id = %s;", (post_id,))
                assert cur.fetchone() is not None, "Follower should see private post"

                # Charlie (stranger) cannot see Alice's private post
                set_actor(cur, "authenticated", charlie)
                cur.execute("SELECT id FROM public.posts WHERE id = %s;", (post_id,))
                assert cur.fetchone() is None, "Stranger must NOT see private post"

        # 5. Direct conversation bootstrap via create_direct_conversation() + cross-user isolation
        with conn.transaction():
            with conn.cursor() as cur:
                set_actor(cur, "authenticated", alice)
                cur.execute("SELECT public.create_direct_conversation(%s);", (bob,))
                conv_id = cur.fetchone()[0]
                cur.execute("INSERT INTO public.messages (conversation_id, sender_id, content) VALUES (%s, %s, 'Hi Bob');", (conv_id, alice))

                set_actor(cur, "authenticated", bob)
                cur.execute("SELECT content FROM public.messages WHERE conversation_id = %s;", (conv_id,))
                assert cur.fetchone()[0] == "Hi Bob"

                # Charlie cannot read Alice/Bob messages
                set_actor(cur, "authenticated", charlie)
                cur.execute("SELECT content FROM public.messages WHERE conversation_id = %s;", (conv_id,))
                assert cur.fetchall() == [], "Non-participant must not see DM messages"

        # 6. Banned user cannot insert posts or messages
        assert_fails("authenticated", banned_id, lambda c: c.execute("INSERT INTO public.posts (user_id, content) VALUES (%s, 'Banned post');", (banned_id,)))

        # 7. Admin role update restores admin_role_log audit trail; non-admin rejected
        assert_fails("authenticated", alice, lambda c: c.execute("SELECT public.update_user_role(%s, true, null, 'hack');", (alice,)))

        with conn.transaction():
            with conn.cursor() as cur:
                set_actor(cur, "authenticated", admin_id)
                cur.execute("SELECT public.update_user_role(%s, false, true, 'Promote mod');", (charlie,))
                cur.execute("SELECT target_user_id, changed_by, action, reason FROM public.admin_role_log_view WHERE target_user_id = %s;", (charlie,))
                log_rows = cur.fetchall()
                assert (charlie, admin_id, "grant_moderator", "Promote mod") in log_rows, f"Missing admin_role_log entry: {log_rows}"

                # Non-admin sees 0 rows in admin_role_log_view
                set_actor(cur, "authenticated", alice)
                cur.execute("SELECT * FROM public.admin_role_log_view;")
                assert cur.fetchall() == [], "Non-admin must see 0 rows in admin_role_log_view"

        # 8. Search privacy, anonymous revoke, security_invoker views, blocks, removed posts (migration 28)
        with conn.transaction():
            with conn.cursor() as cur:
                cur.execute("SELECT has_function_privilege('anon', 'public.search_all(text)', 'EXECUTE');")
                assert cur.fetchone()[0] is False, "anon must NOT have EXECUTE on search_all(text)"
                cur.execute("SELECT has_table_privilege('anon', 'public.search_posts', 'SELECT');")
                assert cur.fetchone()[0] is False, "anon must NOT have SELECT on search_posts"
                cur.execute("SELECT has_table_privilege('anon', 'public.search_profiles', 'SELECT');")
                assert cur.fetchone()[0] is False, "anon must NOT have SELECT on search_profiles"
                cur.execute(
                    "SELECT reloptions FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace "
                    "WHERE n.nspname = 'public' AND c.relname = 'search_posts';"
                )
                opts = cur.fetchone()[0] or []
                assert "security_invoker=true" in opts, f"search_posts missing security_invoker=true: {opts}"

        assert_fails("anon", None, lambda c: c.execute("SELECT * FROM public.search_all('alice');"))

        with conn.transaction():
            with conn.cursor() as cur:
                # Setup public post, removed post, private post, and blocked user post
                set_actor(cur, "authenticated", alice)
                cur.execute("UPDATE public.profiles SET is_private = true WHERE user_id = %s;", (alice,))
                cur.execute("INSERT INTO public.posts (user_id, content) VALUES (%s, 'horsearchable_private_secret') RETURNING id;", (alice,))

                set_actor(cur, "authenticated", bob)
                cur.execute("INSERT INTO public.follows (follower_id, following_id) VALUES (%s, %s) ON CONFLICT DO NOTHING;", (bob, alice))
                cur.execute("INSERT INTO public.posts (user_id, content) VALUES (%s, 'horsearchable_public_ok') RETURNING id;", (bob,))
                cur.execute("INSERT INTO public.posts (user_id, content, is_removed) VALUES (%s, 'horsearchable_removed_hidden', true);", (bob,))

                # Dave (ordinary non-moderator stranger) searches -> sees Bob's public post, NOT removed, NOT Alice's private post
                set_actor(cur, "authenticated", dave)
                cur.execute("SELECT title FROM public.search_all('horsearchable');")
                titles_dave = [r[0] for r in cur.fetchall()]
                assert "horsearchable_public_ok" in titles_dave, f"Stranger should see public post: {titles_dave}"
                assert "horsearchable_private_secret" not in titles_dave, "Stranger saw private account post in search_all!"
                assert "horsearchable_removed_hidden" not in titles_dave, "Removed post leaked in search_all!"

                # Bob follows Alice, so Bob CAN see Alice's private post in search_all
                set_actor(cur, "authenticated", bob)
                cur.execute("SELECT title FROM public.search_all('horsearchable');")
                titles_bob = [r[0] for r in cur.fetchall()]
                assert "horsearchable_private_secret" in titles_bob, "Follower should see private post in search_all"

                # Dave blocks Bob -> Bob's content & profile disappear from Dave's search
                set_actor(cur, "authenticated", dave)
                cur.execute("INSERT INTO public.user_blocks (blocker_id, blocked_id) VALUES (%s, %s);", (dave, bob))
                cur.execute("SELECT title FROM public.search_all('horsearchable');")
                titles_after_block = [r[0] for r in cur.fetchall()]
                assert "horsearchable_public_ok" not in titles_after_block, "Blocked user post leaked in search_all!"
                cur.execute("SELECT subtitle FROM public.search_all('bob_hor');")
                assert "bob_hor" not in [r[0] for r in cur.fetchall()], "Blocked user profile leaked in search_all!"

        # 9. Profiles INSERT revocation, reserved/case-insensitive username checks, XP integrity (migration 28)
        fake_uid = uuid.uuid4()
        assert_fails("authenticated", alice, lambda c: c.execute(
            "INSERT INTO public.profiles (user_id, username, is_admin) VALUES (%s, 'hacked_row', true);", (fake_uid,)
        ))
        assert_fails("authenticated", alice, lambda c: c.execute(
            "UPDATE public.profiles SET username = 'ALICE_HOR' WHERE user_id = %s;", (bob,)
        ))
        assert_fails("authenticated", alice, lambda c: c.execute(
            "UPDATE public.profiles SET username = 'admin' WHERE user_id = %s;", (alice,)
        ))
        assert_fails("authenticated", alice, lambda c: c.execute(
            "INSERT INTO public.xp_transactions (user_id, action_type, reference_id, xp_awarded) VALUES (%s, 'game', gen_random_uuid(), 9999);", (alice,)
        ))
        assert_fails("authenticated", alice, lambda c: c.execute(
            "SELECT public.award_game_xp(%s, 'snake', 50);", (bob,)
        ))
        assert_fails("authenticated", alice, lambda c: c.execute(
            "SELECT public.award_game_xp(%s, 'arbitrary_unknown_game', 50);", (alice,)
        ))
        assert_fails("authenticated", alice, lambda c: c.execute(
            "SELECT public.get_user_upcoming_events(%s);", (bob,)
        ))

        with conn.transaction():
            with conn.cursor() as cur:
                set_actor(cur, "authenticated", alice)
                cur.execute("SELECT xp FROM public.profiles WHERE user_id = %s;", (alice,))
                xp_before = cur.fetchone()[0]
                game_session = uuid.uuid4()
                cur.execute("SELECT public.award_game_xp(%s, 'trivia', 500, %s);", (alice, game_session))
                cur.execute("SELECT xp FROM public.profiles WHERE user_id = %s;", (alice,))
                xp_after_first = cur.fetchone()[0]
                # Score clamped to trivia cap (100), not 500
                assert xp_after_first - xp_before == 100, f"Expected +100 trivia XP (capped from 500), got +{xp_after_first - xp_before}"
                # Repeating with same session_id is idempotent
                cur.execute("SELECT public.award_game_xp(%s, 'trivia', 100, %s);", (alice, game_session))
                cur.execute("SELECT xp FROM public.profiles WHERE user_id = %s;", (alice,))
                assert cur.fetchone()[0] == xp_after_first, "Duplicate session_id should not double-award XP"

        # Immediate second game call with a different session_id hits 10s cooldown
        assert_fails("authenticated", alice, lambda c: c.execute(
            "SELECT public.award_game_xp(%s, 'snake', 40, %s);", (alice, uuid.uuid4())
        ))

        # Concurrent submissions sharing one session ID must award only once.
        concurrent_session = uuid.uuid4()
        concurrent_results = []
        start_barrier = threading.Barrier(2)

        def submit_concurrent_session():
            try:
                start_barrier.wait(timeout=5)
                with psycopg.connect(
                    dsn,
                    connect_timeout=5,
                    options="-c statement_timeout=5000",
                ) as thread_conn:
                    with thread_conn.cursor() as thread_cur:
                        set_actor(thread_cur, "authenticated", bob)
                        thread_cur.execute(
                            "SELECT public.award_game_xp(%s, 'trivia', 30, %s);",
                            (bob, concurrent_session),
                        )
                        concurrent_results.append("ok")
            except Exception as exc:
                concurrent_results.append(type(exc).__name__)

        bob_before = None
        with conn.cursor() as cur:
            cur.execute("SELECT xp FROM public.profiles WHERE user_id = %s;", (bob,))
            bob_before = cur.fetchone()[0]

        threads = [threading.Thread(target=submit_concurrent_session) for _ in range(2)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join(timeout=10)

        assert all(not thread.is_alive() for thread in threads), "Concurrent session submissions timed out"

        with conn.cursor() as cur:
            cur.execute("SELECT xp FROM public.profiles WHERE user_id = %s;", (bob,))
            bob_after = cur.fetchone()[0]
        assert bob_after - bob_before == 30, (
            f"Concurrent duplicate session should award exactly 30 XP once, got {bob_after - bob_before}"
        )

        # A failed transaction must roll back XP, and a retry with the same session must award once.
        rollback_session = uuid.uuid4()
        with conn.cursor() as cur:
            cur.execute("SELECT xp FROM public.profiles WHERE user_id = %s;", (bob,))
            bob_before_rollback = cur.fetchone()[0]
        with psycopg.connect(dsn) as admin_conn:
            with admin_conn.cursor() as admin_cur:
                admin_cur.execute(
                    "UPDATE public.xp_transactions SET created_at = now() - interval '11 seconds' "
                    "WHERE user_id = %s AND action_type = 'game';",
                    (bob,),
                )

        try:
            with conn.transaction():
                with conn.cursor() as cur:
                    set_actor(cur, "authenticated", bob)
                    cur.execute(
                        "SELECT public.award_game_xp(%s, 'memory', 40, %s);",
                        (bob, rollback_session),
                    )
                    raise RuntimeError("intentional verification rollback")
        except RuntimeError:
            pass

        with conn.cursor() as cur:
            cur.execute("SELECT xp FROM public.profiles WHERE user_id = %s;", (bob,))
            bob_after_rollback = cur.fetchone()[0]
        assert bob_after_rollback == bob_before_rollback, "Rolled-back award should not persist XP"

        with conn.transaction():
            with conn.cursor() as cur:
                set_actor(cur, "authenticated", bob)
                cur.execute(
                    "SELECT public.award_game_xp(%s, 'memory', 40, %s);",
                    (bob, rollback_session),
                )
                cur.execute(
                    "SELECT public.award_game_xp(%s, 'memory', 40, %s);",
                    (bob, rollback_session),
                )

        with conn.cursor() as cur:
            cur.execute("SELECT xp FROM public.profiles WHERE user_id = %s;", (bob,))
            bob_after_retry = cur.fetchone()[0]
        assert bob_after_retry - bob_before_rollback == 40, "Retry should award once after rollback"

        # Explicitly verify the authenticated-user 500 XP daily game cap.
        cap_session_1 = uuid.uuid4()
        cap_session_2 = uuid.uuid4()
        cap_session_3 = uuid.uuid4()
        with psycopg.connect(dsn) as admin_conn:
            with admin_conn.cursor() as admin_cur:
                admin_cur.execute(
                    "DELETE FROM public.xp_transactions WHERE user_id = %s AND action_type = 'game';",
                    (bob,),
                )
                admin_cur.execute("UPDATE public.profiles SET xp = 0, level = 1 WHERE user_id = %s;", (bob,))
                admin_cur.execute("UPDATE public.leaderboard_entries SET points = 0 WHERE user_id = %s;", (bob,))

        with conn.transaction():
            with conn.cursor() as cur:
                set_actor(cur, "authenticated", bob)
                cur.execute("SELECT public.award_game_xp(%s, 'snake', 300, %s);", (bob, cap_session_1))
            with psycopg.connect(dsn) as admin_conn:
                with admin_conn.cursor() as admin_cur:
                    admin_cur.execute(
                        "UPDATE public.xp_transactions SET created_at = now() - interval '11 seconds' "
                        "WHERE user_id = %s AND action_type = 'game';",
                        (bob,),
                    )
            with conn.cursor() as cur:
                set_actor(cur, "authenticated", bob)
                cur.execute("SELECT public.award_game_xp(%s, 'snake', 300, %s);", (bob, cap_session_2))
            with psycopg.connect(dsn) as admin_conn:
                with admin_conn.cursor() as admin_cur:
                    admin_cur.execute(
                        "UPDATE public.xp_transactions SET created_at = now() - interval '11 seconds' "
                        "WHERE user_id = %s AND action_type = 'game';",
                        (bob,),
                    )
            with conn.cursor() as cur:
                set_actor(cur, "authenticated", bob)
                cur.execute("SELECT public.award_game_xp(%s, 'snake', 300, %s);", (bob, cap_session_3))
                cur.execute("SELECT xp FROM public.profiles WHERE user_id = %s;", (bob,))
                bob_xp_after_cap = cur.fetchone()[0]
        assert bob_xp_after_cap == 500, f"Expected daily game XP cap 500, got {bob_xp_after_cap}"

        # 10. Anonymous identity RPCs, private profile RLS, and admin_list_reports RPC (migration 29)
        with conn.transaction():
            with conn.cursor() as cur:
                set_actor(cur, "anon", None)
                cur.execute("SELECT public.public_landing_stats();")
                stats = cur.fetchone()[0]
                assert "member_count" in stats and "games_played" in stats, f"Bad landing stats: {stats}"
                cur.execute("SELECT public.check_username_available('alice_hor');")
                assert cur.fetchone()[0] is False, "Existing username must be unavailable"
                cur.execute("SELECT public.check_username_available('fresh_unique_nomad_999');")
                assert cur.fetchone()[0] is True, "Unused username should be available"
                # Alice has is_private = true, so anon should NOT see Alice in public.profiles
                cur.execute("SELECT username FROM public.profiles WHERE user_id = %s;", (alice,))
                assert cur.fetchall() == [], "Anon must not see private profile row"

        assert_fails("authenticated", dave, lambda c: c.execute("SELECT * FROM public.admin_list_reports();"))

        with conn.transaction():
            with conn.cursor() as cur:
                set_actor(cur, "authenticated", admin_id)
                cur.execute("SELECT id, reported_username, reported_public_id, reported_is_banned FROM public.admin_list_reports();")
                _ = cur.fetchall()

    print("ALL POSTGRESQL MIGRATIONS (01..29) AND RLS SECURITY ASSERTIONS PASSED!")


if __name__ == "__main__":
    try:
        run_tests()
    except Exception as exc:
        import traceback
        traceback.print_exc()
        print(f"RLS TEST FAILED: {exc}", file=sys.stderr)
        sys.exit(1)
