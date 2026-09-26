"""Reproduce the 7 reported 500s and print real tracebacks (bypasses middleware)."""
import os
import sys
import traceback

import django

try:
    from dotenv import load_dotenv
    load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))
except ImportError:
    pass

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
django.setup()

from django.test import RequestFactory  # noqa: E402

from cassie.user_bridge import resolve_user_identifier  # noqa: E402

rf = RequestFactory()

UAT_UUID = os.environ.get("UAT_UUID", "dad7b386-69d3-48bc-b6db-db7486d9630b")

user = resolve_user_identifier(UAT_UUID)
print(f"UAT user resolved: {user!r} (id={getattr(user, 'id', None)})")
if user is None:
    print("UAT USER NOT FOUND - cannot reproduce")

from cassie.memory_views import contribution_metrics  # noqa: E402
from cassie.legacy_views import member_legacy  # noqa: E402
from cassie.kingdom_engine_views import personal_legend  # noqa: E402
from cassie.unified_living_experience_views import (  # noqa: E402
    kingdom_home_unified,
    cassie_moment_unified,
    kingdom_culture_unified,
    legacy_report_unified,
)


def call(name, view, *args, **kwargs):
    req = rf.get(f"/api/cassie/{name}")
    try:
        resp = view(req, *args, **kwargs)
        body = resp.content
        print(f"[OK] {name}: status={resp.status_code} body={body[:200]!r}")
    except Exception:
        print(f"[EXC] {name}:", file=sys.stderr)
        traceback.print_exc()


call("home", kingdom_home_unified, UAT_UUID)
call("contributions/metrics", contribution_metrics, UAT_UUID)
call("member-legacy", member_legacy, UAT_UUID)
call("personal-legend", personal_legend, UAT_UUID)
call("cassie-moment", cassie_moment_unified, UAT_UUID, "surprise")
call("culture", kingdom_culture_unified, UAT_UUID)
call("legacy-report", legacy_report_unified, UAT_UUID)