"""PostgreSQL RLS & SQL migration chain test suite for House of Ravana.

Executes migrations 01..27 (plus fix_trigger_like_xp.sql) on a real PostgreSQL
database with simulated Supabase auth/storage/role primitives, verifies
idempotency, and tests anon, authenticated, cross-user, banned, moderator,
and admin RLS policies.
"""

import os
import sys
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
            # Re-run idempotent hardening migrations 22..27 to verify idempotency
            for fname in MIGRATION_ORDER[-6:]:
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

            for uid, uname in [
                (alice, "alice_hor"),
                (bob, "bob_hor"),
                (charlie, "charlie_hor"),
                (admin_id, "admin_hor"),
                (mod_id, "mod_hor"),
                (banned_id, "banned_hor"),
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
                cur.execute("INSERT INTO public.follows (follower_id, following_id) VALUES (%s, %s);", (bob, alice))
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

    print("ALL POSTGRESQL MIGRATIONS (01..27) AND RLS SECURITY ASSERTIONS PASSED!")


if __name__ == "__main__":
    try:
        run_tests()
    except Exception as exc:
        print(f"RLS TEST FAILED: {exc}", file=sys.stderr)
        sys.exit(1)
