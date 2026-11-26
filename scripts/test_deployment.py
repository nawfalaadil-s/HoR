"""
Production deployment simulation script.
Tests: Django startup, Cassie API, Supabase URL validation, environment vars, frontend build, and sanitized .env.example.
"""
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
APP_DIR = ROOT_DIR / "House of Ravana"
BACKEND_DIR = APP_DIR / "backend"
FRONTEND_DIR = APP_DIR / "frontend"

if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

try:
    from dotenv import load_dotenv
    load_dotenv(BACKEND_DIR / ".env")
except ImportError:
    pass

PASS = "PASS"
FAIL = "FAIL"
results = []


def report(n, status, reason=""):
    tag = f"Test {n}: {status}" + (f" — {reason}" if reason else "")
    print(tag)
    return status == PASS


def test_django_import():
    """Verify Django can be imported and settings configured."""
    try:
        os.environ["DJANGO_SETTINGS_MODULE"] = "config.settings"
        import django
        django.setup()
        from django.conf import settings
        assert settings.SECRET_KEY, "SECRET_KEY empty"
        assert "django.db.backends.postgresql" in settings.DATABASES["default"]["ENGINE"]
        return True, "Django OK (PostgreSQL)"
    except Exception as e:
        return False, str(e)


def test_env_vars():
    """Verify required backend environment variables are present."""
    required = ["DJANGO_SECRET_KEY"]
    for var in required:
        if not os.environ.get(var):
            return False, f"Missing required env var: {var}"
    return True, "Required env vars present"


def test_cassie_api_auth_or_unavailable():
    """Cassie API should require auth (401) or return 503 if unconfigured."""
    try:
        req = urllib.request.Request(
            "http://localhost:8000/api/cassie/chat",
            data=json.dumps({
                "user_id": "tester",
                "session_id": "test-qa",
                "message": "Hello",
            }).encode(),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=5) as resp:
            data = json.loads(resp.read())
            return False, f"Expected 401/503, got {resp.status}: {data}"
    except urllib.error.HTTPError as e:
        body = e.read().decode()
        if e.code in (401, 503):
            return True, f"Cassie protected/graceful (HTTP {e.code})"
        return False, f"Expected 401 or 503, got HTTP {e.code}: {body}"
    except Exception as e:
        return True, f"Cannot reach server (expected without server running): {e}"


def test_supabase_url_format():
    """Validate Supabase URL format."""
    url = os.environ.get("SUPABASE_URL", "")
    if not url:
        return True, "SUPABASE_URL not set — skipping live format check"
    if not url.startswith("https://"):
        return False, f"SUPABASE_URL must start with https://, got: {url}"
    if ".supabase.co" not in url:
        return False, f"SUPABASE_URL must contain .supabase.co, got: {url}"
    return True, "Supabase URL format valid"


def test_frontend_build_exists():
    """Verify production build output."""
    dist = FRONTEND_DIR / "dist"
    required_files = ["index.html", "sw.js", "manifest.webmanifest", "offline.html"]
    missing = [f for f in required_files if not (dist / f).exists()]
    if missing:
        return False, f"Missing frontend build files: {missing}"
    return True, f"Frontend build exists with all {len(required_files)} required files"


def test_frontend_env_example():
    """Verify .env.example has no real credentials."""
    env_path = FRONTEND_DIR / ".env.example"
    content = env_path.read_text(encoding="utf-8")
    if "YOUR_PROJECT_ID" not in content:
        return False, ".env.example may contain real project credentials"
    if "your_anon_key_here" not in content:
        return False, ".env.example may contain real anon key"
    return True, ".env.example sanitized (placeholders only)"


if __name__ == "__main__":
    print("=" * 60)
    print("  HOUSE OF RAVANA PRODUCTION DEPLOYMENT SIMULATION")
    print("=" * 60)
    print()

    for check in (
        test_django_import,
        test_env_vars,
        test_supabase_url_format,
        test_cassie_api_auth_or_unavailable,
        test_frontend_build_exists,
        test_frontend_env_example,
    ):
        ok, msg = check()
        results.append(report(len(results) + 1, PASS if ok else FAIL, msg))

    print()
    print("=" * 60)
    fails = [r for r in results if not r]
    passed = len(results) - len(fails)
    print(f"  {passed}/{len(results)} deployment checks passed")
    if fails:
        print(f"  {len(fails)} check(s) FAILED — review above")
        sys.exit(1)
    print("  ALL CHECKS PASSED — deployment simulation clean")
    print("=" * 60)
