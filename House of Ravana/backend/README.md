# House of Ravana — Backend

Django 5.2 + PostgreSQL + Supabase Auth/REST + Cassie AI (OpenAI)

## Quick Start

```bash
python -m pip install -r requirements.txt
cp .env.example .env
# Configure DJANGO_SECRET_KEY, PostgreSQL, Supabase, and OpenAI values
python manage.py check
python manage.py migrate
python manage.py runserver 127.0.0.1:8000
```

## Supabase Database Setup

1. Run SQL migrations in `supabase/migrations/` in the exact order listed in [`supabase/migrations/00_run_order.md`](supabase/migrations/00_run_order.md) (`01_profiles.sql` through `26_logic_corrections.sql`, plus `fix_trigger_like_xp.sql`).
2. Enable Realtime in Supabase Dashboard -> Database -> Replication for `notifications`, `follows`, `messages`, `conversations`, `posts`, `likes`, `friend_requests`, and `profiles`.
3. Verify storage buckets from `07_storage.sql`: `avatars`, `post-images`, and `album-images`.

## Checks & Tests

```bash
python manage.py check
python manage.py migrate --check
python manage.py test cassie --verbosity=2
```

See [../../docs/deployment/DEPLOYMENT.md](../../docs/deployment/DEPLOYMENT.md) and [../../docs/security/SECURITY.md](../../docs/security/SECURITY.md) for production configuration and security guidelines.
